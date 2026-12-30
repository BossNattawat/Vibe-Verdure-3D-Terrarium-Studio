import * as THREE from 'three';
import {
  VESSEL,
  createSeededRandom,
  groundHeightAt,
  type TerrariumItemKind,
} from '../types/terrarium';
import type { ProceduralTextureSet } from './textures';
import { buildCrystal, buildFlower, buildMushroom, buildSucculent } from './extraModels';

export interface FernFrondRig {
  pivot: THREE.Group;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  swayAmp: number;
}

export interface SharedMaterialLibrary {
  walnut: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  soilSide: THREE.MeshStandardMaterial;
  charcoal: THREE.MeshStandardMaterial;
  gravelSide: THREE.MeshStandardMaterial;
  pebble: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  sporophyteStalk: THREE.MeshStandardMaterial;
  sporophyteCap: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  driftwood: THREE.MeshStandardMaterial;
  fernStem: THREE.MeshStandardMaterial;
  fernLeaf: THREE.MeshStandardMaterial;
  table: THREE.MeshStandardMaterial;
  glassMain: THREE.MeshPhysicalMaterial;
  glassRim: THREE.MeshPhysicalMaterial;
  glassCondensation: THREE.MeshStandardMaterial;
  glassFresnel: THREE.ShaderMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): SharedMaterialLibrary {
  const walnut = new THREE.MeshStandardMaterial({
    map: textures.walnutAlbedo,
    bumpMap: textures.walnutBump,
    bumpScale: 0.018,
    roughness: 0.42,
    metalness: 0.02,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: 0xc9a567,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    anisotropy: isSoftwareGl ? 0 : 0.65,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x222220,
    roughness: 0.88,
    metalness: 0.0,
  });

  const soil = new THREE.MeshStandardMaterial({
    map: textures.soilAlbedo,
    bumpMap: textures.soilBump,
    bumpScale: 0.055,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });

  const soilSide = new THREE.MeshStandardMaterial({
    map: textures.soilAlbedo,
    bumpMap: textures.soilBump,
    bumpScale: 0.045,
    color: 0x9b8e80,
    roughness: 0.92,
    metalness: 0.0,
  });

  const charcoal = new THREE.MeshStandardMaterial({
    color: 0x242624,
    bumpMap: textures.soilBump,
    bumpScale: 0.032,
    roughness: 0.96,
    metalness: 0.04,
  });

  const gravelSide = new THREE.MeshStandardMaterial({
    map: textures.gravelSideAlbedo,
    bumpMap: textures.gravelSideBump,
    bumpScale: 0.05,
    roughness: 0.84,
    metalness: 0.02,
  });

  const pebble = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.02,
    roughness: 0.66,
    metalness: 0.02,
  });

  const moss = new THREE.MeshStandardMaterial({
    map: textures.mossAlbedo,
    bumpMap: textures.mossBump,
    bumpScale: 0.055,
    roughness: 0.95,
    metalness: 0.0,
    color: 0xffffff,
  });

  const sporophyteStalk = new THREE.MeshStandardMaterial({
    color: 0x7a6a38,
    roughness: 0.8,
    metalness: 0.0,
  });

  const sporophyteCap = new THREE.MeshStandardMaterial({
    color: 0xa47d3b,
    roughness: 0.62,
    metalness: 0.0,
  });

  const stone = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.048,
    roughness: 0.78,
    metalness: 0.02,
    vertexColors: true,
  });

  const slate = new THREE.MeshStandardMaterial({
    map: textures.slateAlbedo,
    bumpMap: textures.slateBump,
    bumpScale: 0.055,
    roughness: 0.68,
    metalness: 0.04,
    vertexColors: true,
  });

  const driftwood = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.06,
    roughness: 0.82,
    metalness: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  const fernStem = new THREE.MeshStandardMaterial({
    color: 0x3f542a,
    roughness: 0.72,
    metalness: 0.0,
  });

  const fernLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.54,
    metalness: 0.0,
    side: THREE.DoubleSide,
    vertexColors: true,
  });

  const table = new THREE.MeshStandardMaterial({
    map: textures.tableAlbedo,
    bumpMap: textures.tableBump,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.0,
    color: 0xe6e1d7,
  });

  // Ultra-clear optical glass shell with crisp clearcoat highlights (no transmission pass
  // so internal mist, rain streaks, and foliage remain sharp and luminous inside).
  const glassMain = new THREE.MeshPhysicalMaterial({
    color: 0xeef7f2,
    roughness: 0.04,
    metalness: 0.02,
    ior: 1.52,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.FrontSide,
    envMapIntensity: 1.45,
  });

  const glassRim = new THREE.MeshPhysicalMaterial({
    color: 0xb7d4c6,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    envMapIntensity: 1.35,
  });

  const glassCondensation = new THREE.MeshStandardMaterial({
    color: 0xf4faf7,
    alphaMap: textures.condensationAlpha,
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // Delicate Fresnel edge-catch highlight that gives the curved glass authentic silhouette presence
  const glassFresnel = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#c8e2d8') },
      uIntensity: { value: 0.36 },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 0.0, 1.0);
        float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.8);
        float band = smoothstep(0.0, 0.25, fresnel) * uIntensity;
        gl_FragColor = vec4(uColor, band);
      }
    `,
  });

  const all: THREE.Material[] = [
    walnut,
    brass,
    rubber,
    soil,
    soilSide,
    charcoal,
    gravelSide,
    pebble,
    moss,
    sporophyteStalk,
    sporophyteCap,
    stone,
    slate,
    driftwood,
    fernStem,
    fernLeaf,
    table,
    glassMain,
    glassRim,
    glassCondensation,
    glassFresnel,
  ];

  return {
    walnut,
    brass,
    rubber,
    soil,
    soilSide,
    charcoal,
    gravelSide,
    pebble,
    moss,
    sporophyteStalk,
    sporophyteCap,
    stone,
    slate,
    driftwood,
    fernStem,
    fernLeaf,
    table,
    glassMain,
    glassRim,
    glassCondensation,
    glassFresnel,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

export interface BuiltVessel {
  root: THREE.Group;
  domeGroup: THREE.Group;
  soilMesh: THREE.Mesh;
  tableMesh: THREE.Mesh;
  disposables: THREE.BufferGeometry[];
  extraMaterials: THREE.Material[];
}

/** Build the composite studio tabletop, turned walnut plinth, brass hardware, layered soil bed, and glass cloche. */
export function buildTerrariumVessel(
  mats: SharedMaterialLibrary,
  textures: ProceduralTextureSet,
): BuiltVessel {
  const root = new THREE.Group();
  const domeGroup = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];

  // 1. Sculpted beveled travertine pedestal tabletop (finite radius so the living sky,
  //    clouds, sunrise, and moonrise frame the glass terrarium clearly)
  const tableProfile = [
    new THREE.Vector2(0.01, -0.26),
    new THREE.Vector2(3.65, -0.26),
    new THREE.Vector2(4.15, -0.22),
    new THREE.Vector2(4.42, -0.14),
    new THREE.Vector2(4.48, -0.04),
    new THREE.Vector2(4.42, 0.0),
    new THREE.Vector2(0.01, 0.0),
  ];
  const tableGeo = new THREE.LatheGeometry(tableProfile, 72);
  const tableMesh = new THREE.Mesh(tableGeo, mats.table);
  tableMesh.position.y = VESSEL.tableY;
  tableMesh.receiveShadow = true;
  tableMesh.castShadow = true;
  root.add(tableMesh);
  disposables.push(tableGeo);

  // Subtle recessed brushed brass trim band around the stone table edge
  const tableTrimGeo = new THREE.TorusGeometry(4.46, 0.022, 8, 72);
  tableTrimGeo.rotateX(Math.PI / 2);
  const tableTrim = new THREE.Mesh(tableTrimGeo, mats.brass);
  tableTrim.position.y = -0.085;
  root.add(tableTrim);
  disposables.push(tableTrimGeo);

  // Tapered support column beneath pedestal table so low angles look grounded
  const colProfile = [
    new THREE.Vector2(0.01, -8.0),
    new THREE.Vector2(1.4, -8.0),
    new THREE.Vector2(0.95, -0.55),
    new THREE.Vector2(1.75, -0.26),
    new THREE.Vector2(0.01, -0.26),
  ];
  const colGeo = new THREE.LatheGeometry(colProfile, 36);
  const colMesh = new THREE.Mesh(colGeo, mats.walnut);
  colMesh.receiveShadow = true;
  root.add(colMesh);
  disposables.push(colGeo);

  // 2. Soft radial contact shadow directly beneath the plinth
  const shadowGeo = new THREE.PlaneGeometry(6.6, 6.6);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = VESSEL.tableY + 0.008;
  root.add(shadowPlane);
  disposables.push(shadowGeo);
  extraMaterials.push(shadowMat);

  // 3. Three brushed-brass leveling feet
  const footProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.21, 0.02),
    new THREE.Vector2(0.17, 0.065),
    new THREE.Vector2(0.15, 0.11),
    new THREE.Vector2(0.01, 0.11),
  ];
  const footGeo = new THREE.LatheGeometry(footProfile, 18);
  disposables.push(footGeo);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const foot = new THREE.Mesh(footGeo, mats.brass);
    foot.position.set(Math.cos(a) * 1.98, 0, Math.sin(a) * 1.98);
    foot.castShadow = true;
    foot.receiveShadow = true;
    root.add(foot);
  }

  // 4. Turned Walnut Plinth Base (with recessed glass seat groove)
  const plinthProfile = [
    new THREE.Vector2(0.01, 0.08),
    new THREE.Vector2(2.38, 0.08),
    new THREE.Vector2(2.48, 0.12),
    new THREE.Vector2(2.58, 0.2),
    new THREE.Vector2(2.55, 0.28),
    new THREE.Vector2(2.61, 0.34),
    new THREE.Vector2(2.61, 0.42),
    new THREE.Vector2(2.52, 0.45),
    new THREE.Vector2(2.41, 0.45),
    new THREE.Vector2(2.38, 0.34),
    new THREE.Vector2(0.01, 0.34),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthProfile, 72);
  const plinth = new THREE.Mesh(plinthGeo, mats.walnut);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);
  disposables.push(plinthGeo);

  // 5. Brushed brass retaining collar ring + rubber gasket seam + brass rivets
  const collarProfile = [
    new THREE.Vector2(2.37, 0.38),
    new THREE.Vector2(2.44, 0.38),
    new THREE.Vector2(2.46, 0.42),
    new THREE.Vector2(2.46, 0.56),
    new THREE.Vector2(2.42, 0.59),
    new THREE.Vector2(2.37, 0.57),
    new THREE.Vector2(2.37, 0.38),
  ];
  const collarGeo = new THREE.LatheGeometry(collarProfile, 72);
  const collar = new THREE.Mesh(collarGeo, mats.brass);
  collar.castShadow = true;
  collar.receiveShadow = true;
  root.add(collar);
  disposables.push(collarGeo);

  const gasketGeo = new THREE.TorusGeometry(2.375, 0.022, 8, 72);
  gasketGeo.rotateX(Math.PI / 2);
  const gasket = new THREE.Mesh(gasketGeo, mats.rubber);
  gasket.position.y = 0.585;
  root.add(gasket);
  disposables.push(gasketGeo);

  // Small brass dome rivets around the collar
  const rivetGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const rivetMesh = new THREE.InstancedMesh(rivetGeo, mats.brass, 12);
  const tmpM = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    tmpM.makeTranslation(Math.cos(a) * 2.46, 0.49, Math.sin(a) * 2.46);
    rivetMesh.setMatrixAt(i, tmpM);
  }
  rivetMesh.instanceMatrix.needsUpdate = true;
  rivetMesh.computeBoundingSphere();
  root.add(rivetMesh);
  disposables.push(rivetGeo);

  // 6. Layered Cross-Section Substrate Bed (Drainage Gravel -> Charcoal -> Humus Soil)
  const rInner = VESSEL.innerRadius;
  const gravelHeight = VESSEL.gravelTopY - VESSEL.gravelBottomY;
  const gravelGeo = new THREE.CylinderGeometry(rInner, rInner, gravelHeight, 64, 1, false);
  const gravelMesh = new THREE.Mesh(gravelGeo, mats.gravelSide);
  gravelMesh.position.y = VESSEL.gravelBottomY + gravelHeight / 2;
  gravelMesh.receiveShadow = true;
  root.add(gravelMesh);
  disposables.push(gravelGeo);

  // Perimeter 3D pebbles ringing the lower glass edge for genuine tactile depth
  const pebbleBaseGeo = new THREE.DodecahedronGeometry(0.068, 1);
  const pebbleRand = createSeededRandom(303);
  const pebbleCount = 72;
  const pebbleInst = new THREE.InstancedMesh(pebbleBaseGeo, mats.pebble, pebbleCount);
  const pebbleMat4 = new THREE.Matrix4();
  const pebbleQuat = new THREE.Quaternion();
  const pebbleEuler = new THREE.Euler();
  const pebblePos = new THREE.Vector3();
  const pebbleScale = new THREE.Vector3();
  const pebbleColor = new THREE.Color();
  const pebblePalette = [0x8b8274, 0x6f685c, 0x9b9282, 0x5d564c, 0x7a6c5a];
  for (let i = 0; i < pebbleCount; i++) {
    const ang = (i / pebbleCount) * Math.PI * 2 + (pebbleRand() - 0.5) * 0.08;
    const rad = rInner - 0.025 - pebbleRand() * 0.04;
    const py = VESSEL.gravelBottomY + 0.16 + pebbleRand() * (gravelHeight - 0.19);
    pebblePos.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
    pebbleEuler.set(pebbleRand() * 3, pebbleRand() * 3, pebbleRand() * 3);
    pebbleQuat.setFromEuler(pebbleEuler);
    const s = 0.72 + pebbleRand() * 0.65;
    pebbleScale.set(s * 1.15, s * 0.74, s);
    pebbleMat4.compose(pebblePos, pebbleQuat, pebbleScale);
    pebbleInst.setMatrixAt(i, pebbleMat4);
    pebbleColor.setHex(pebblePalette[Math.floor(pebbleRand() * pebblePalette.length)]);
    pebbleInst.setColorAt(i, pebbleColor);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.computeBoundingSphere();
  root.add(pebbleInst);
  disposables.push(pebbleBaseGeo);

  // Charcoal filtration band
  const charcoalH = VESSEL.charcoalTopY - VESSEL.gravelTopY;
  const charcoalGeo = new THREE.CylinderGeometry(rInner + 0.002, rInner + 0.002, charcoalH, 64, 1, true);
  const charcoalMesh = new THREE.Mesh(charcoalGeo, mats.charcoal);
  charcoalMesh.position.y = VESSEL.gravelTopY + charcoalH / 2;
  root.add(charcoalMesh);
  disposables.push(charcoalGeo);

  // Sculpted humus soil cap + conforming side wall skirt
  const soilMesh = buildSculptedSoilMesh(mats.soil, mats.soilSide, disposables);
  root.add(soilMesh);

  // 7. Optical Glass Cloche Dome (straight cylinder rising into graceful rounded shoulder)
  const domePoints: THREE.Vector2[] = [];
  const rOut = VESSEL.outerRadius;
  const baseLipY = 0.56;
  const cylTop = VESSEL.cylinderTopY;
  const peakY = VESSEL.domeTopY;
  const domeRise = peakY - cylTop;

  domePoints.push(new THREE.Vector2(rOut, baseLipY));
  domePoints.push(new THREE.Vector2(rOut, cylTop));
  const arcSteps = 22;
  for (let i = 1; i <= arcSteps; i++) {
    const t = i / arcSteps;
    const phi = t * (Math.PI / 2);
    const rx = Math.max(0.015, Math.cos(phi) * rOut);
    const ry = cylTop + Math.sin(phi) * domeRise;
    domePoints.push(new THREE.Vector2(rx, ry));
  }

  const glassGeo = new THREE.LatheGeometry(domePoints, 72);
  const glassMesh = new THREE.Mesh(glassGeo, mats.glassMain);
  glassMesh.renderOrder = 10;
  domeGroup.add(glassMesh);
  disposables.push(glassGeo);

  // Delicate Fresnel edge catch layer
  const fresnelMesh = new THREE.Mesh(glassGeo, mats.glassFresnel);
  fresnelMesh.renderOrder = 12;
  domeGroup.add(fresnelMesh);

  // Inner condensation haze layer (intensity driven by mist & rain)
  const condPoints = domePoints.map((p) => new THREE.Vector2(Math.max(0.012, p.x - 0.018), p.y));
  const condGeo = new THREE.LatheGeometry(condPoints, 56);
  const condMesh = new THREE.Mesh(condGeo, mats.glassCondensation);
  condMesh.renderOrder = 9;
  domeGroup.add(condMesh);
  disposables.push(condGeo);

  // Thick optical green-tinted glass lower meniscus rim
  const lowerLipGeo = new THREE.TorusGeometry(rOut - 0.02, 0.036, 12, 72);
  lowerLipGeo.rotateX(Math.PI / 2);
  const lowerLip = new THREE.Mesh(lowerLipGeo, mats.glassRim);
  lowerLip.position.y = 0.59;
  lowerLip.renderOrder = 11;
  root.add(lowerLip);
  disposables.push(lowerLipGeo);

  // Delicate upper glass cloche brass collar + turned finial handle
  const finialCollarGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.08, 24);
  const finialCollar = new THREE.Mesh(finialCollarGeo, mats.brass);
  finialCollar.position.y = peakY + 0.01;
  finialCollar.castShadow = true;
  domeGroup.add(finialCollar);
  disposables.push(finialCollarGeo);

  const finialProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.075, 0.09),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.17, 0.28),
    new THREE.Vector2(0.11, 0.36),
    new THREE.Vector2(0.01, 0.39),
  ];
  const finialGeo = new THREE.LatheGeometry(finialProfile, 24);
  const finial = new THREE.Mesh(finialGeo, mats.brass);
  finial.position.y = peakY + 0.04;
  finial.castShadow = true;
  domeGroup.add(finial);
  disposables.push(finialGeo);

  root.add(domeGroup);

  return { root, domeGroup, soilMesh, tableMesh, disposables, extraMaterials };
}

function buildSculptedSoilMesh(
  soilMat: THREE.MeshStandardMaterial,
  soilSideMat: THREE.MeshStandardMaterial,
  disposables: THREE.BufferGeometry[],
): THREE.Mesh {
  const rInner = VESSEL.innerRadius;
  const radialSegs = 28;
  const angularSegs = 64;

  // Build top heightfield disk using polar grid so the circular boundary is razor clean
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cCenter = new THREE.Color('#8c7f70');
  const cHollow = new THREE.Color('#665c4e');
  const cMossHint = new THREE.Color('#7a875e');
  const cTmp = new THREE.Color();

  // Center vertex
  const y0 = groundHeightAt(0, 0);
  positions.push(0, y0, 0);
  uvs.push(0.5, 0.5);
  colors.push(cCenter.r, cCenter.g, cCenter.b);

  for (let rIdx = 1; rIdx <= radialSegs; rIdx++) {
    const r = (rIdx / radialSegs) * rInner;
    for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
      const a = (aIdx / angularSegs) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = groundHeightAt(x, z);
      positions.push(x, y, z);
      uvs.push(0.5 + x / (rInner * 2), 0.5 + z / (rInner * 2));

      const relH = y - VESSEL.soilBaseY;
      cTmp.copy(cCenter);
      if (relH < -0.02) cTmp.lerp(cHollow, Math.min(1, -relH * 4.2));
      else if (relH > 0.06) cTmp.lerp(cMossHint, Math.min(0.45, (relH - 0.06) * 2.2));
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  const ringStride = angularSegs + 1;
  // Center fan
  for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
    indices.push(0, 1 + aIdx + 1, 1 + aIdx);
  }
  // Rings
  for (let rIdx = 1; rIdx < radialSegs; rIdx++) {
    const startA = 1 + (rIdx - 1) * ringStride;
    const startB = 1 + rIdx * ringStride;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const i0 = startA + aIdx;
      const i1 = startA + aIdx + 1;
      const i2 = startB + aIdx;
      const i3 = startB + aIdx + 1;
      indices.push(i0, i1, i3);
      indices.push(i0, i3, i2);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  topGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  topGeo.setIndex(indices);
  topGeo.computeVertexNormals();
  disposables.push(topGeo);

  const soilMesh = new THREE.Mesh(topGeo, soilMat);
  soilMesh.receiveShadow = true;
  soilMesh.name = 'terrarium-soil-top';

  // Conforming side wall connecting charcoalTopY smoothly up to the undulating edge of topGeo
  const sPos: number[] = [];
  const sUvs: number[] = [];
  const sIdx: number[] = [];
  for (let aIdx = 0; aIdx <= angularSegs; aIdx++) {
    const a = (aIdx / angularSegs) * Math.PI * 2;
    const x = Math.cos(a) * rInner;
    const z = Math.sin(a) * rInner;
    const topY = groundHeightAt(x, z);
    const u = (aIdx / angularSegs) * 4;
    // top vertex
    sPos.push(x, topY, z);
    sUvs.push(u, 1);
    // bottom vertex
    sPos.push(x, VESSEL.charcoalTopY, z);
    sUvs.push(u, 0);
  }
  for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
    const t0 = aIdx * 2;
    const b0 = t0 + 1;
    const t1 = t0 + 2;
    const b1 = t0 + 3;
    sIdx.push(t0, t1, b1);
    sIdx.push(t0, b1, b0);
  }
  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
  sideGeo.setIndex(sIdx);
  sideGeo.computeVertexNormals();
  disposables.push(sideGeo);

  const sideMesh = new THREE.Mesh(sideGeo, soilSideMat);
  sideMesh.receiveShadow = true;
  soilMesh.add(sideMesh);

  return soilMesh;
}

/** Merge several indexed BufferGeometries sharing identical attributes (position, normal, color). */
function mergeSimpleGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const col = new Float32Array(totalVerts * 3);
  const idx = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geos) {
    const p = g.attributes.position.array as Float32Array;
    const c = g.attributes.color.array as Float32Array;
    pos.set(p, vOffset * 3);
    col.set(c, vOffset * 3);
    const count = g.attributes.position.count;
    if (g.index) {
      const gi = g.index.array;
      for (let i = 0; i < gi.length; i++) {
        idx[iOffset + i] = gi[i] + vOffset;
      }
      iOffset += gi.length;
    } else {
      for (let i = 0; i < count; i++) {
        idx[iOffset + i] = i + vOffset;
      }
      iOffset += count;
    }
    vOffset += count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeVertexNormals();
  return out;
}

/** Build a composite procedural fern with crown, arching rachis stems, sculpted leaflets, and fiddleheads. */
export function buildFern(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; fronds: FernFrondRig[]; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const fronds: FernFrondRig[] = [];
  const disposables: THREE.BufferGeometry[] = [];

  // 1. Dark fibrous central crown cluster
  const crownGeo = new THREE.DodecahedronGeometry(0.11, 1);
  crownGeo.scale(1.1, 0.72, 1.1);
  crownGeo.translate(0, 0.04, 0);
  const crown = new THREE.Mesh(crownGeo, mats.fernStem);
  crown.castShadow = true;
  crown.receiveShadow = true;
  group.add(crown);
  disposables.push(crownGeo);

  // Botanical palettes across the 3 varieties
  const palettes = [
    // 0: Boston Sword Fern — classic vibrant woodland emerald
    { base: new THREE.Color('#274720'), mid: new THREE.Color('#3f7831'), tip: new THREE.Color('#77aa45'), fronds: 11, len: [0.95, 1.48], arch: [0.45, 0.85], pairCount: 14, bladeW: 0.056, bladeL: 0.21 },
    // 1: Delicate Maidenhair / Arching Lady Fern — airy chartreuse-sage
    { base: new THREE.Color('#2b4f2d'), mid: new THREE.Color('#4c843c'), tip: new THREE.Color('#8ec05a'), fronds: 13, len: [0.85, 1.32], arch: [0.65, 1.05], pairCount: 15, bladeW: 0.048, bladeL: 0.16 },
    // 2: Bird's-Nest Rosette Fern — lush broad glossy strap fronds
    { base: new THREE.Color('#254a22'), mid: new THREE.Color('#457a2e'), tip: new THREE.Color('#86b843'), fronds: 9, len: [0.65, 0.98], arch: [0.22, 0.48], pairCount: 1, bladeW: 0.17, bladeL: 0.65 },
  ];
  const cfg = palettes[variant % palettes.length];
  const leafColor = new THREE.Color();

  // Build individual fronds in layered rings (inner young upright, outer mature arching)
  for (let i = 0; i < cfg.fronds; i++) {
    const isInner = i < Math.floor(cfg.fronds * 0.35);
    const angle = (i / cfg.fronds) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const len = THREE.MathUtils.lerp(cfg.len[0], cfg.len[1], isInner ? 0.15 + rand() * 0.35 : 0.45 + rand() * 0.55);
    const archFactor = isInner ? cfg.arch[0] * 0.65 : cfg.arch[0] + rand() * (cfg.arch[1] - cfg.arch[0]);

    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    pivot.position.set(0, 0.04, 0);

    // Frond spine curve in local +Z / +Y plane
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((rand() - 0.5) * 0.04, len * 0.46, len * 0.18 * archFactor),
      new THREE.Vector3((rand() - 0.5) * 0.06, len * 0.84, len * 0.52 * archFactor),
      new THREE.Vector3((rand() - 0.5) * 0.08, len * (0.98 - archFactor * 0.28), len * 0.86 * archFactor),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);

    // Rachis stem
    const stemGeo = new THREE.TubeGeometry(curve, 10, 0.011 + (isInner ? -0.002 : 0.002), 5, false);
    const stem = new THREE.Mesh(stemGeo, mats.fernStem);
    stem.castShadow = true;
    pivot.add(stem);
    disposables.push(stemGeo);

    const bladeGeos: THREE.BufferGeometry[] = [];

    if (variant % 3 === 2) {
      // Broad undulating strap frond (Bird's-nest fern)
      const segs = 12;
      const bp: number[] = [];
      const bc: number[] = [];
      const bi: number[] = [];
      const up = new THREE.Vector3(0, 1, 0);
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const p = curve.getPoint(t);
        const tang = curve.getTangent(t);
        const side = new THREE.Vector3().crossVectors(up, tang).normalize();
        const widthProfile = Math.sin(Math.pow(t, 0.7) * Math.PI) * cfg.bladeW * (0.88 + rand() * 0.2);
        const ruffle = Math.sin(t * 16 + i * 2) * 0.016 * widthProfile * 6;
        // Left, center spine (slight V-crease), right
        bp.push(
          p.x - side.x * widthProfile, p.y + 0.02 + ruffle, p.z - side.z * widthProfile,
          p.x, p.y - 0.008, p.z,
          p.x + side.x * widthProfile, p.y + 0.02 - ruffle, p.z + side.z * widthProfile,
        );
        leafColor.copy(cfg.base).lerp(cfg.mid, Math.min(1, t * 1.4)).lerp(cfg.tip, Math.pow(t, 1.8) * 0.85);
        for (let k = 0; k < 3; k++) {
          const edgeBright = k === 1 ? 0.88 : 1.06;
          bc.push(
            Math.min(1, leafColor.r * edgeBright),
            Math.min(1, leafColor.g * edgeBright),
            Math.min(1, leafColor.b * edgeBright),
          );
        }
        if (s < segs) {
          const row = s * 3;
          const next = (s + 1) * 3;
          bi.push(row, row + 1, next + 1, row, next + 1, next);
          bi.push(row + 1, row + 2, next + 2, row + 1, next + 2, next + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
      g.setIndex(bi);
      bladeGeos.push(g);
    } else {
      // Paired sculpted pinnae leaflets along the arching stem
      const pairs = cfg.pairCount;
      const up = new THREE.Vector3(0, 1, 0);
      for (let pIdx = 1; pIdx <= pairs; pIdx++) {
        const t = 0.14 + (pIdx / pairs) * 0.84;
        const point = curve.getPoint(t);
        const tangent = curve.getTangent(t).normalize();
        const sideDir = new THREE.Vector3().crossVectors(up, tangent);
        if (sideDir.lengthSq() < 0.001) sideDir.set(1, 0, 0);
        sideDir.normalize();

        // Tapered silhouette profile across frond length
        const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
        const leafletLen = cfg.bladeL * (0.42 + env * 0.92) * (len / 1.2);
        const leafletW = cfg.bladeW * (0.46 + env * 0.76);

        leafColor
          .copy(cfg.base)
          .lerp(cfg.mid, Math.min(1, t * 1.15))
          .lerp(cfg.tip, Math.pow(t, 1.55) * 0.9);
        if (isInner) leafColor.lerp(cfg.tip, 0.25);

        for (const lr of [-1, 1]) {
          const dir = sideDir.clone().multiplyScalar(lr).addScaledVector(tangent, 0.22).normalize();
          const upLeaf = new THREE.Vector3(0, 1, 0).multiplyScalar(0.18).addScaledVector(tangent, -0.04);

          const p0 = point.clone();
          const pMidL = p0.clone().addScaledVector(dir, leafletLen * 0.44).addScaledVector(tangent, leafletW).addScaledVector(upLeaf, 0.08);
          const pMidR = p0.clone().addScaledVector(dir, leafletLen * 0.44).addScaledVector(tangent, -leafletW * 0.72).addScaledVector(upLeaf, 0.06);
          const pMidC = p0.clone().addScaledVector(dir, leafletLen * 0.46).addScaledVector(upLeaf, 0.02);
          const pTip = p0.clone().addScaledVector(dir, leafletLen).addScaledVector(upLeaf, -0.06);

          const bp = [
            p0.x, p0.y, p0.z,
            pMidL.x, pMidL.y, pMidL.z,
            pMidC.x, pMidC.y, pMidC.z,
            pMidR.x, pMidR.y, pMidR.z,
            pTip.x, pTip.y, pTip.z,
          ];
          const tipC = leafColor.clone().offsetHSL(0.015, 0.03, 0.06);
          const bc = [
            leafColor.r * 0.78, leafColor.g * 0.78, leafColor.b * 0.78,
            leafColor.r * 1.04, leafColor.g * 1.04, leafColor.b * 1.04,
            leafColor.r * 0.94, leafColor.g * 0.94, leafColor.b * 0.94,
            leafColor.r * 0.98, leafColor.g * 0.98, leafColor.b * 0.98,
            tipC.r, tipC.g, tipC.b,
          ];
          const bi = lr > 0
            ? [0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]
            : [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3];

          const lg = new THREE.BufferGeometry();
          lg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
          lg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
          lg.setIndex(bi);
          bladeGeos.push(lg);
        }
      }
    }

    const mergedLeaves = mergeSimpleGeometries(bladeGeos);
    const leafMesh = new THREE.Mesh(mergedLeaves, mats.fernLeaf);
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    pivot.add(leafMesh);
    disposables.push(mergedLeaves);

    const baseRotX = isInner ? 0.06 + rand() * 0.08 : 0.14 + rand() * 0.14;
    const baseRotZ = (rand() - 0.5) * 0.12;
    pivot.rotation.x = baseRotX;
    pivot.rotation.z = baseRotZ;

    group.add(pivot);
    fronds.push({
      pivot,
      baseRotX,
      baseRotZ,
      phase: rand() * Math.PI * 2,
      swayAmp: isInner ? 0.025 : 0.042 + rand() * 0.025,
    });
  }

  // 2. One or two charming curled fiddleheads rising from the crown
  const fiddleCount = 1 + (rand() > 0.4 ? 1 : 0);
  for (let f = 0; f < fiddleCount; f++) {
    const fAngle = rand() * Math.PI * 2;
    const fPts: THREE.Vector3[] = [];
    const height = 0.24 + rand() * 0.14;
    for (let s = 0; s < 10; s++) {
      const t = s / 9;
      if (t < 0.55) {
        fPts.push(new THREE.Vector3(0, t * height * 1.45, t * 0.08));
      } else {
        const spiral = ((t - 0.55) / 0.45) * Math.PI * 2.1;
        const sr = 0.048 * (1 - (t - 0.55) * 0.72);
        fPts.push(new THREE.Vector3(0, height * 0.8 + Math.sin(spiral) * sr, 0.048 + Math.cos(spiral) * sr));
      }
    }
    const fCurve = new THREE.CatmullRomCurve3(fPts);
    const fGeo = new THREE.TubeGeometry(fCurve, 16, 0.011, 5, false);
    const fiddle = new THREE.Mesh(fGeo, mats.fernStem);
    fiddle.rotation.y = fAngle;
    fiddle.castShadow = true;
    group.add(fiddle);
    disposables.push(fGeo);
  }

  return { group, fronds, disposables };
}

/** Build plush multi-lobed pillow moss cushion with optional delicate sporophyte stalks. */
export function buildMoss(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  const mossTints = [0x90b363, 0x769f4c, 0x5c8c3a, 0xa2c16b];
  const baseTint = mossTints[variant % mossTints.length];
  const cushionCount = 6 + (variant % 3);

  for (let i = 0; i < cushionCount; i++) {
    const isHero = i === 0;
    const rad = isHero ? 0.24 + rand() * 0.06 : 0.12 + rand() * 0.1;
    const geo = new THREE.IcosahedronGeometry(rad, 2);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      let x = pos.getX(v);
      let y = pos.getY(v);
      let z = pos.getZ(v);
      const lump =
        1 +
        0.12 * Math.sin(x * 16 + seed + i) * Math.cos(z * 14 - i) +
        0.08 * Math.sin(y * 19 + x * 9);
      x *= lump * (1.05 + (rand() - 0.5) * 0.06);
      z *= lump * (1.0 + (rand() - 0.5) * 0.06);
      // Flatten underside so moss sits naturally flush on undulating humus soil
      y = y < 0 ? y * 0.16 : y * (0.48 + (isHero ? 0.14 : rand() * 0.18)) * lump;
      pos.setXYZ(v, x, y, z);
    }
    geo.computeVertexNormals();
    disposables.push(geo);

    const lobeMat = mats.moss.clone();
    const color = new THREE.Color(baseTint);
    color.offsetHSL((rand() - 0.5) * 0.035, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.08);
    lobeMat.color.copy(color);

    const mesh = new THREE.Mesh(geo, lobeMat);
    if (!isHero) {
      const a = (i / (cushionCount - 1)) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      const dist = 0.16 + rand() * 0.18;
      mesh.position.set(Math.cos(a) * dist, -0.015, Math.sin(a) * dist);
    } else {
      mesh.position.set(0, -0.01, 0);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.ownsMaterial = true;
    group.add(mesh);
  }

  // Tiny delicate moss sporophyte stalks with amber capsules
  const stalkCount = variant === 1 ? 6 : 3;
  for (let s = 0; s < stalkCount; s++) {
    const a = rand() * Math.PI * 2;
    const dist = rand() * 0.22;
    const sx = Math.cos(a) * dist;
    const sz = Math.sin(a) * dist;
    const sh = 0.14 + rand() * 0.11;
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.06, sz),
      new THREE.Vector3(sx + (rand() - 0.5) * 0.04, 0.06 + sh * 0.55, sz + (rand() - 0.5) * 0.04),
      new THREE.Vector3(sx + (rand() - 0.5) * 0.07, 0.06 + sh, sz + (rand() - 0.5) * 0.07),
    ]);
    const sGeo = new THREE.TubeGeometry(sCurve, 6, 0.004, 4, false);
    const stalk = new THREE.Mesh(sGeo, mats.sporophyteStalk);
    group.add(stalk);
    disposables.push(sGeo);

    const tip = sCurve.getPoint(1);
    const capGeo = new THREE.SphereGeometry(0.012, 6, 5);
    capGeo.scale(1, 1.4, 1);
    const cap = new THREE.Mesh(capGeo, mats.sporophyteCap);
    cap.position.copy(tip);
    cap.rotation.z = (rand() - 0.5) * 0.6;
    group.add(cap);
    disposables.push(capGeo);
  }

  return { group, disposables };
}

/** Build composite river stone cluster or layered mossy slate outcrop. */
export function buildStone(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const isSlate = variant % 3 === 1;
  const rockMat = isSlate ? mats.slate : mats.stone;

  const pieceCount = isSlate ? 3 : 4;
  for (let i = 0; i < pieceCount; i++) {
    const isHero = i === 0;
    const baseRad = isHero ? (isSlate ? 0.36 : 0.28) : 0.12 + rand() * 0.1;
    const geo = new THREE.IcosahedronGeometry(baseRad, isSlate ? 2 : 2);
    const pos = geo.attributes.position;

    const stretchX = isSlate ? 1.28 + rand() * 0.32 : 1.05 + rand() * 0.26;
    const stretchY = isSlate ? 0.42 + rand() * 0.16 : 0.68 + rand() * 0.22;
    const stretchZ = isSlate ? 0.92 + rand() * 0.24 : 0.9 + rand() * 0.26;
    const phase = seed * 0.13 + i * 2.1;

    for (let v = 0; v < pos.count; v++) {
      let x = pos.getX(v);
      let y = pos.getY(v);
      let z = pos.getZ(v);

      const n =
        0.16 * Math.sin(x * 7.2 + phase) * Math.cos(z * 6.5 - phase) +
        0.11 * Math.cos(y * 8.4 + x * 4.5 + phase) +
        0.06 * Math.sin((x + y + z) * 14 + phase);

      const stepLedge = isSlate ? Math.sin(y * 28 + phase) * 0.025 : 0;
      x *= stretchX * (1 + n) + stepLedge;
      z *= stretchZ * (1 + n) + stepLedge;
      // Flatten base smoothly so stone embeds naturally in soil
      y *= stretchY * (1 + n * 0.8);
      if (y < -baseRad * stretchY * 0.45) {
        y = -baseRad * stretchY * 0.45;
      }
      pos.setXYZ(v, x, y, z);
    }

    geo.computeVertexNormals();

    // Subtle upward-facing mossy patina tint via vertex colors
    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const cRock = new THREE.Color(isSlate ? '#b6bcb8' : variant === 2 ? '#c4bdb0' : '#b8b8b0');
    const cMoss = new THREE.Color('#667e46');
    const cDark = new THREE.Color('#70726e');
    const cOut = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const ny = norm.getY(v);
      cOut.copy(cRock);
      if (ny > 0.52) {
        cOut.lerp(cMoss, Math.min(0.45, (ny - 0.52) * 0.95));
      } else if (ny < -0.1) {
        cOut.lerp(cDark, 0.45);
      }
      colors[v * 3] = cOut.r;
      colors[v * 3 + 1] = cOut.g;
      colors[v * 3 + 2] = cOut.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Shift bottom to y = -0.04 so it embeds cleanly into soil slopes
    geo.computeBoundingBox();
    const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
    geo.translate(0, -minY - 0.04, 0);
    disposables.push(geo);

    const mesh = new THREE.Mesh(geo, rockMat);
    if (isHero) {
      mesh.rotation.y = rand() * Math.PI;
    } else if (isSlate) {
      // Stacked stepped slate slabs
      mesh.position.set(
        (rand() - 0.5) * 0.34,
        i === 1 ? 0.08 : -0.01,
        (rand() - 0.5) * 0.28,
      );
      mesh.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
    } else {
      const a = (i / (pieceCount - 1)) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      const dist = 0.24 + rand() * 0.16;
      mesh.position.set(Math.cos(a) * dist, -0.02, Math.sin(a) * dist);
      mesh.rotation.y = rand() * Math.PI * 2;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return { group, disposables };
}

/** Build a tapered organic tubular branch geometry with furrowed ridges and damp-to-bleached vertex colors. */
function buildTaperedBranchGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rEnd: number,
  seed: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cBase = new THREE.Color('#6b5a4b');
  const cDry = new THREE.Color('#b6a592');
  const cTmp = new THREE.Color();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      // Furrowed gnarly wood cross-section
      const ridge =
        1 +
        0.16 * Math.sin(theta * 3 + t * 9 + seed) +
        0.09 * Math.cos(theta * 5 - t * 14 + seed * 0.5);
      const rad = Math.max(0.006, baseR * ridge);

      const vx = p.x + rad * (cos * N.x + sin * B.x);
      const vy = p.y + rad * (cos * N.y + sin * B.y);
      const vz = p.z + rad * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(u, t * 2);

      // Darker damp wood near soil, lighter bleached ridges higher up
      const heightTint = THREE.MathUtils.clamp((vy - 0.05) / 1.15, 0, 1);
      cTmp.copy(cBase).lerp(cDry, heightTint * 0.72 + (ridge - 1) * 0.4);
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build sculptural twisted bogwood / spiderwood driftwood with secondary forks and mossy tuck. */
export function buildDriftwood(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  const mainCurves = [
    // 0: Dramatic arching rainforest centerpiece bough
    [
      new THREE.Vector3(-0.62, -0.06, -0.18),
      new THREE.Vector3(-0.34, 0.34, -0.05),
      new THREE.Vector3(-0.02, 0.68, 0.14),
      new THREE.Vector3(0.32, 0.96, 0.08),
      new THREE.Vector3(0.68, 1.32, -0.06),
      new THREE.Vector3(0.86, 1.56, -0.12),
    ],
    // 1: Sweeping gnarled root knuckle
    [
      new THREE.Vector3(-0.48, -0.05, 0.16),
      new THREE.Vector3(-0.18, 0.28, 0.06),
      new THREE.Vector3(0.18, 0.56, -0.08),
      new THREE.Vector3(0.46, 0.88, -0.02),
      new THREE.Vector3(0.72, 1.06, 0.14),
    ],
    // 2: Upright twisted bonsai-like snag
    [
      new THREE.Vector3(-0.22, -0.06, 0.04),
      new THREE.Vector3(-0.06, 0.38, -0.08),
      new THREE.Vector3(0.14, 0.78, 0.05),
      new THREE.Vector3(-0.08, 1.24, 0.12),
      new THREE.Vector3(0.12, 1.58, -0.04),
    ],
  ];

  const mainPts = mainCurves[variant % mainCurves.length].map(
    (p, idx) =>
      new THREE.Vector3(
        p.x + (idx === 0 ? 0 : (rand() - 0.5) * 0.1),
        p.y,
        p.z + (idx === 0 ? 0 : (rand() - 0.5) * 0.1),
      ),
  );
  const mainCurve = new THREE.CatmullRomCurve3(mainPts);
  const mainGeo = buildTaperedBranchGeometry(mainCurve, 22, 10, 0.135, 0.026, seed);
  const mainMesh = new THREE.Mesh(mainGeo, mats.driftwood);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);
  disposables.push(mainGeo);

  // Forked secondary limbs arching outward
  const forkConfigs = [
    { t: 0.32, dir: new THREE.Vector3(0.42, 0.38, 0.44), r0: 0.068, r1: 0.014 },
    { t: 0.58, dir: new THREE.Vector3(-0.34, 0.42, 0.32), r0: 0.054, r1: 0.012 },
    { t: 0.74, dir: new THREE.Vector3(0.28, 0.44, -0.26), r0: 0.042, r1: 0.01 },
    // Anchor root plunging gently downward into soil
    { t: 0.24, dir: new THREE.Vector3(-0.18, -0.34, 0.38), r0: 0.072, r1: 0.024 },
  ];

  for (let i = 0; i < forkConfigs.length; i++) {
    const fc = forkConfigs[i];
    const start = mainCurve.getPointAt(fc.t);
    const mid = start
      .clone()
      .addScaledVector(fc.dir, 0.52)
      .add(new THREE.Vector3((rand() - 0.5) * 0.14, (rand() - 0.3) * 0.1, (rand() - 0.5) * 0.14));
    const end = start
      .clone()
      .add(fc.dir)
      .add(new THREE.Vector3((rand() - 0.5) * 0.18, 0, (rand() - 0.5) * 0.18));
    if (i === 3) end.y = -0.06;

    const fCurve = new THREE.CatmullRomCurve3([start, mid, end]);
    const fGeo = buildTaperedBranchGeometry(fCurve, 12, 7, fc.r0, fc.r1, seed + i * 19);
    const fMesh = new THREE.Mesh(fGeo, mats.driftwood);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    group.add(fMesh);
    disposables.push(fGeo);
  }

  // Charming tiny moss pillow perched on the upper driftwood bend
  const perch = mainCurve.getPointAt(0.46);
  const mossCapGeo = new THREE.IcosahedronGeometry(0.11, 2);
  mossCapGeo.scale(1.25, 0.46, 0.92);
  const mossCap = new THREE.Mesh(mossCapGeo, mats.moss);
  mossCap.position.set(perch.x, perch.y + 0.055, perch.z);
  mossCap.castShadow = true;
  mossCap.receiveShadow = true;
  group.add(mossCap);
  disposables.push(mossCapGeo);

  return { group, disposables };
}

export function buildTerrariumItem(
  kind: TerrariumItemKind,
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; fronds: FernFrondRig[]; disposables: THREE.BufferGeometry[] } {
  if (kind === 'fern') return buildFern(variant, seed, mats);
  if (kind === 'flower') return buildFlower(variant, seed, mats);
  if (kind === 'moss') {
    const r = buildMoss(variant, seed, mats);
    return { ...r, fronds: [] };
  }
  if (kind === 'stone') {
    const r = buildStone(variant, seed, mats);
    return { ...r, fronds: [] };
  }
  if (kind === 'mushroom') {
    const r = buildMushroom(variant, seed, mats);
    return { ...r, fronds: [] };
  }
  if (kind === 'succulent') {
    const r = buildSucculent(variant, seed, mats);
    return { ...r, fronds: [] };
  }
  if (kind === 'crystal') {
    const r = buildCrystal(variant, seed, mats);
    return { ...r, fronds: [] };
  }
  const r = buildDriftwood(variant, seed, mats);
  return { ...r, fronds: [] };
}
