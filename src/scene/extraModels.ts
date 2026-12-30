import * as THREE from 'three';
import { createSeededRandom } from '../types/terrarium';
import type { FernFrondRig, SharedMaterialLibrary } from './proceduralModels';

/**
 * Build composite woodland mushroom clusters (3–5 mushrooms per clump):
 *  - variant 0: Golden chanterelle / warm amber woodland caps
 *  - variant 1: Classic red-capped spotted toadstools with creamy gills
 *  - variant 2: Delicate translucent-feeling ivory bonnet Mycena with soft night glow
 */
export function buildMushroom(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const v = variant % 3;

  const capPalettes = [
    { cap: 0xd8953a, gill: 0xe6d2a4, stem: 0xe3d6b8, emissive: 0x000000, eInt: 0, spots: false },
    { cap: 0xb93c2e, gill: 0xf1ead8, stem: 0xece3cf, emissive: 0x000000, eInt: 0, spots: true },
    { cap: 0xdfeae0, gill: 0xc2d8c7, stem: 0xd6e1d7, emissive: 0x6ea88e, eInt: 0.42, spots: false },
  ];
  const pal = capPalettes[v];

  const capMat = new THREE.MeshStandardMaterial({
    color: pal.cap,
    roughness: v === 1 ? 0.34 : 0.48,
    metalness: 0.0,
    emissive: pal.emissive,
    emissiveIntensity: pal.eInt,
  });
  const gillMat = new THREE.MeshStandardMaterial({
    color: pal.gill,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: pal.stem,
    roughness: 0.82,
    metalness: 0.0,
  });
  const spotMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e4,
    roughness: 0.72,
    metalness: 0.0,
  });

  // Base moss/soil tuft anchoring cluster flush at y=0
  const tuftGeo = new THREE.IcosahedronGeometry(0.16, 1);
  tuftGeo.scale(1.3, 0.35, 1.25);
  tuftGeo.translate(0, 0.01, 0);
  const tuft = new THREE.Mesh(tuftGeo, mats.moss);
  tuft.receiveShadow = true;
  group.add(tuft);
  disposables.push(tuftGeo);

  const count = v === 2 ? 6 : 4;
  for (let i = 0; i < count; i++) {
    const isHero = i === 0;
    const height = (isHero ? 0.38 : 0.16 + rand() * 0.2) * (v === 2 ? 1.08 : 1.0);
    const capRad = (isHero ? 0.16 : 0.075 + rand() * 0.07) * (v === 2 ? 0.78 : v === 0 ? 1.08 : 1.0);
    const angle = isHero ? 0 : ((i - 1) / (count - 1)) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const dist = isHero ? 0 : 0.08 + rand() * 0.13;
    const ox = Math.cos(angle) * dist;
    const oz = Math.sin(angle) * dist;
    const leanX = Math.cos(angle) * (0.04 + rand() * 0.06);
    const leanZ = Math.sin(angle) * (0.04 + rand() * 0.06);

    // Slightly curved organic stem
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, -0.02, oz),
      new THREE.Vector3(ox + leanX * 0.4, height * 0.5, oz + leanZ * 0.4),
      new THREE.Vector3(ox + leanX, height, oz + leanZ),
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 10, capRad * 0.19, 7, false);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.castShadow = true;
    stemMesh.receiveShadow = true;
    stemMesh.userData.ownsMaterial = i === 0;
    group.add(stemMesh);
    disposables.push(stemGeo);

    const top = stemCurve.getPoint(1);
    const capGroup = new THREE.Group();
    capGroup.position.copy(top);
    capGroup.rotation.set((rand() - 0.5) * 0.25 + leanZ * 1.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.25 - leanX * 1.4);

    // Sculpted cap profile via LatheGeometry
    const profile: THREE.Vector2[] = [];
    if (v === 0) {
      // Slightly flared trumpet-like golden chanterelle
      profile.push(
        new THREE.Vector2(0.004, capRad * 0.26),
        new THREE.Vector2(capRad * 0.38, capRad * 0.32),
        new THREE.Vector2(capRad * 0.78, capRad * 0.28),
        new THREE.Vector2(capRad * 1.0, capRad * 0.12),
        new THREE.Vector2(capRad * 0.92, -capRad * 0.04),
      );
    } else if (v === 2) {
      // Bell-shaped bonnet Mycena
      profile.push(
        new THREE.Vector2(0.004, capRad * 0.92),
        new THREE.Vector2(capRad * 0.34, capRad * 0.8),
        new THREE.Vector2(capRad * 0.72, capRad * 0.48),
        new THREE.Vector2(capRad * 1.0, capRad * 0.02),
        new THREE.Vector2(capRad * 0.95, -capRad * 0.04),
      );
    } else {
      // Classic rounded toadstool dome
      profile.push(
        new THREE.Vector2(0.004, capRad * 0.62),
        new THREE.Vector2(capRad * 0.38, capRad * 0.56),
        new THREE.Vector2(capRad * 0.74, capRad * 0.38),
        new THREE.Vector2(capRad * 0.98, capRad * 0.1),
        new THREE.Vector2(capRad * 0.96, -capRad * 0.04),
      );
    }
    const capGeo = new THREE.LatheGeometry(profile, 18);
    const capMesh = new THREE.Mesh(capGeo, capMat);
    capMesh.castShadow = true;
    capMesh.receiveShadow = true;
    capMesh.userData.ownsMaterial = i === 0;
    capGroup.add(capMesh);
    disposables.push(capGeo);

    // Underside gill disc
    const gillGeo = new THREE.CircleGeometry(capRad * 0.94, 16);
    gillGeo.rotateX(Math.PI / 2);
    const gillMesh = new THREE.Mesh(gillGeo, gillMat);
    gillMesh.position.y = -capRad * 0.025;
    gillMesh.userData.ownsMaterial = i === 0;
    capGroup.add(gillMesh);
    disposables.push(gillGeo);

    // Pale polka dots on toadstool caps
    if (pal.spots) {
      const spotCount = isHero ? 8 : 5;
      for (let s = 0; s < spotCount; s++) {
        const sa = rand() * Math.PI * 2;
        const sr = 0.25 + rand() * 0.56;
        const spGeo = new THREE.SphereGeometry(capRad * (0.08 + rand() * 0.06), 6, 5);
        spGeo.scale(1, 0.38, 1);
        const sp = new THREE.Mesh(spGeo, spotMat);
        const yOff = capRad * (0.62 - sr * sr * 0.56);
        sp.position.set(Math.cos(sa) * capRad * sr, yOff, Math.sin(sa) * capRad * sr);
        sp.lookAt(sp.position.x * 2, sp.position.y + 0.35, sp.position.z * 2);
        sp.rotateX(Math.PI / 2);
        sp.userData.ownsMaterial = i === 0 && s === 0;
        capGroup.add(sp);
        disposables.push(spGeo);
      }
    }

    group.add(capGroup);
  }

  return { group, disposables };
}

/**
 * Build a sculptural Fibonacci-spiral succulent rosette (Echeveria / Rose-tipped / Aloe).
 * Each leaf is a thick fleshy curved tapered geometry arranged at the golden angle (137.5°).
 */
export function buildSucculent(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const v = variant % 3;

  const palettes = [
    // 0: Dusty Blue-Jade Echeveria
    { core: new THREE.Color('#4d7c73'), mid: new THREE.Color('#6f9f94'), tip: new THREE.Color('#9ec2b2') },
    // 1: Rose-Blushed Sempervivum
    { core: new THREE.Color('#5a7e59'), mid: new THREE.Color('#7f9e73'), tip: new THREE.Color('#b96d72') },
    // 2: Sculptural Mini Agave
    { core: new THREE.Color('#355d47'), mid: new THREE.Color('#538462'), tip: new THREE.Color('#b6b96d') },
  ];
  const pal = palettes[v];

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.0,
    vertexColors: true,
  });

  // Grounding low rosette base
  const baseGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.06, 10);
  baseGeo.translate(0, 0.01, 0);
  const base = new THREE.Mesh(baseGeo, mats.soilSide);
  group.add(base);
  disposables.push(baseGeo);

  const goldenAngle = 2.399963229728653; // 137.508°
  const leafCount = v === 2 ? 18 : 26;

  // Build one fleshy tapered curved petal/leaf shape
  const makePetalGeo = (length: number, width: number, thick: number): THREE.BufferGeometry => {
    const geo = new THREE.BoxGeometry(width, thick, length, 3, 2, 5);
    geo.translate(0, 0, length * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const z = pos.getZ(i);
      const t = THREE.MathUtils.clamp(z / length, 0, 1);

      // Taper & swell profile (plump mid-blade, sharp graceful point at tip)
      const wEnv =
        v === 2
          ? Math.pow(1 - t, 0.78) * (1 + t * 0.12)
          : Math.sin(Math.pow(t, 0.62) * Math.PI * 0.92) + (1 - t) * 0.34;
      const tEnv = Math.sin(Math.pow(t, 0.68) * Math.PI) * 0.85 + 0.25 * (1 - t);

      x *= Math.max(0.04, wEnv);
      y *= Math.max(0.08, tEnv);

      // Slight concave scoop upward + gentle graceful arch
      const cup = (x * x) / Math.max(0.002, width * width) * (v === 2 ? 0.035 : 0.065);
      const arch = v === 2 ? Math.pow(t, 1.8) * -0.05 : Math.sin(t * Math.PI * 0.8) * 0.055;
      y += cup + arch;

      pos.setXYZ(i, x, y, z);

      c.copy(pal.core).lerp(pal.mid, Math.min(1, t * 1.15)).lerp(pal.tip, Math.pow(t, 2.2));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  };

  for (let i = 0; i < leafCount; i++) {
    const t = i / (leafCount - 1);
    const angle = i * goldenAngle + (rand() - 0.5) * 0.06;
    const len = THREE.MathUtils.lerp(0.11, v === 2 ? 0.48 : 0.34, Math.pow(t, 0.78));
    const width = THREE.MathUtils.lerp(0.065, v === 2 ? 0.115 : 0.165, Math.pow(t, 0.72));
    const thick = THREE.MathUtils.lerp(0.042, v === 2 ? 0.056 : 0.068, Math.pow(t, 0.65));

    const lGeo = makePetalGeo(len, width, thick);
    const mesh = new THREE.Mesh(lGeo, leafMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.ownsMaterial = i === 0;

    // Tilt gradually from upright center bud to flat outer whorl
    const pitchUp = THREE.MathUtils.lerp(1.22, v === 2 ? 0.34 : 0.16, Math.pow(t, 0.85));
    const yOff = 0.04 + (1 - t) * 0.085;
    mesh.position.set(Math.cos(angle) * (0.015 + t * 0.045), yOff, Math.sin(angle) * (0.015 + t * 0.045));
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = -angle + Math.PI / 2;
    mesh.rotation.x = -pitchUp;

    group.add(mesh);
    disposables.push(lGeo);
  }

  return { group, disposables };
}

/**
 * Build delicate miniature wildflower / blossom sprigs that gently sway in the humid breeze.
 *  - variant 0: Tiny White Chamomile / Daisy cluster
 *  - variant 1: Soft Lavender Bell blooms
 *  - variant 2: Golden Meadow Buttercup spray
 */
export function buildFlower(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; fronds: FernFrondRig[]; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const fronds: FernFrondRig[] = [];
  const disposables: THREE.BufferGeometry[] = [];
  const v = variant % 3;

  const palettes = [
    { petal: 0xf4f1e6, center: 0xd9a834, count: 6, petals: 8 },
    { petal: 0x9b89c4, center: 0xe6d48e, count: 7, petals: 6 },
    { petal: 0xebb948, center: 0xb67920, count: 6, petals: 5 },
  ];
  const pal = palettes[v];

  const petalMat = new THREE.MeshStandardMaterial({
    color: pal.petal,
    roughness: 0.56,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const centerMat = new THREE.MeshStandardMaterial({
    color: pal.center,
    roughness: 0.72,
    metalness: 0.0,
  });

  // Low tuft of small basal leaves
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const bGeo = new THREE.PlaneGeometry(0.08, 0.22, 1, 3);
    bGeo.translate(0, 0.11, 0);
    const bp = bGeo.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const py = bp.getY(k);
      const t = py / 0.22;
      bp.setX(k, bp.getX(k) * Math.sin(Math.pow(t, 0.65) * Math.PI));
      bp.setZ(k, Math.sin(t * Math.PI * 0.9) * 0.07);
    }
    bGeo.computeVertexNormals();
    const bMesh = new THREE.Mesh(bGeo, mats.fernStem);
    bMesh.rotation.order = 'YXZ';
    bMesh.rotation.y = ba;
    bMesh.rotation.x = 0.75 + rand() * 0.28;
    bMesh.position.y = 0.01;
    bMesh.castShadow = true;
    group.add(bMesh);
    disposables.push(bGeo);
  }

  // Reusable sculpted single petal shape
  const petalShapeGeo = new THREE.PlaneGeometry(0.055, 0.115, 2, 3);
  petalShapeGeo.translate(0, 0.06, 0);
  {
    const pp = petalShapeGeo.attributes.position;
    for (let k = 0; k < pp.count; k++) {
      const py = pp.getY(k);
      const t = THREE.MathUtils.clamp((py - 0.002) / 0.115, 0, 1);
      pp.setX(k, pp.getX(k) * (0.28 + Math.sin(Math.pow(t, 0.65) * Math.PI) * 0.85));
      pp.setZ(k, Math.sin(t * Math.PI) * 0.018);
    }
    petalShapeGeo.computeVertexNormals();
  }
  disposables.push(petalShapeGeo);

  const centerGeo = new THREE.SphereGeometry(0.036, 8, 6);
  centerGeo.scale(1, 0.6, 1);
  disposables.push(centerGeo);

  for (let i = 0; i < pal.count; i++) {
    const pivot = new THREE.Group();
    const angle = (i / pal.count) * Math.PI * 2 + (rand() - 0.5) * 0.65;
    const h = 0.32 + rand() * 0.36;
    const out = 0.08 + rand() * 0.16;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.02, 0),
      new THREE.Vector3(Math.cos(angle) * out * 0.45, h * 0.55, Math.sin(angle) * out * 0.45),
      new THREE.Vector3(Math.cos(angle) * out, h, Math.sin(angle) * out),
    ]);
    const sGeo = new THREE.TubeGeometry(curve, 10, 0.0085, 5, false);
    const stem = new THREE.Mesh(sGeo, mats.fernStem);
    stem.castShadow = true;
    pivot.add(stem);
    disposables.push(sGeo);

    // Flower head perched softly at tip
    const tip = curve.getPoint(1);
    const head = new THREE.Group();
    head.position.copy(tip);
    head.rotation.set(
      v === 1 ? 0.85 + rand() * 0.25 : 0.22 + (rand() - 0.5) * 0.35,
      angle,
      (rand() - 0.5) * 0.3,
    );

    const center = new THREE.Mesh(centerGeo, centerMat);
    center.userData.ownsMaterial = i === 0;
    head.add(center);

    for (let p = 0; p < pal.petals; p++) {
      const pMesh = new THREE.Mesh(petalShapeGeo, petalMat);
      pMesh.rotation.y = (p / pal.petals) * Math.PI * 2;
      pMesh.rotation.x = v === 1 ? -0.58 : -1.28;
      pMesh.position.y = 0.008;
      pMesh.castShadow = true;
      pMesh.userData.ownsMaterial = i === 0 && p === 0;
      head.add(pMesh);
    }

    pivot.add(head);
    group.add(pivot);
    fronds.push({
      pivot,
      baseRotX: 0,
      baseRotZ: 0,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.04 + rand() * 0.03,
    });
  }

  return { group, fronds, disposables };
}

/** Build a single faceted hexagonal quartz prism crystal with pyramidal bevel termination. */
function makeCrystalPrismGeometry(radius: number, height: number, tipHeight: number): THREE.BufferGeometry {
  const sides = 6;
  const positions: number[] = [];
  const indices: number[] = [];

  // Bottom ring (0..5), Shoulder ring (6..11), Tip apex (12), Bottom center (13)
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    positions.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const rTop = radius * 0.92;
    positions.push(Math.cos(a) * rTop, height, Math.sin(a) * rTop);
  }
  positions.push(0, height + tipHeight, 0); // apex
  positions.push(0, 0, 0); // bottom center

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    // Side quad
    indices.push(i, next, sides + next);
    indices.push(i, sides + next, sides + i);
    // Pyramid tip face
    indices.push(sides + i, sides + next, sides * 2);
    // Bottom cap
    indices.push(next, i, sides * 2 + 1);
  }

  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  base.setIndex(indices);
  // Convert to non-indexed for razor-sharp faceted crystal normals
  const faceted = base.toNonIndexed();
  base.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

/**
 * Build a faceted mineral crystal cluster anchored in a rough matrix stone base.
 *  - variant 0: Clear Optical Quartz
 *  - variant 1: Soft Lavender Amethyst
 *  - variant 2: Honey Smoky Citrine
 */
export function buildCrystal(
  variant: number,
  seed: number,
  mats: SharedMaterialLibrary,
): { group: THREE.Group; disposables: THREE.BufferGeometry[] } {
  const rand = createSeededRandom(seed);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const v = variant % 3;

  const palettes = [
    { color: 0xe7f2ef, emissive: 0x3b524d },
    { color: 0xa480cf, emissive: 0x2e1e48 },
    { color: 0xdca85b, emissive: 0x452d0d },
  ];
  const pal = palettes[v];

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: pal.color,
    emissive: pal.emissive,
    emissiveIntensity: 0.16,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.56,
    reflectivity: 0.95,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 1.65,
  });

  // Rough dark mineral matrix rock base seated flush at y = -0.02
  const baseGeo = new THREE.IcosahedronGeometry(0.24, 1);
  baseGeo.scale(1.18, 0.42, 1.05);
  baseGeo.translate(0, 0.04, 0);
  const basePos = baseGeo.attributes.position;
  for (let i = 0; i < basePos.count; i++) {
    const x = basePos.getX(i);
    const y = basePos.getY(i);
    const z = basePos.getZ(i);
    const n = 1 + 0.12 * Math.sin(x * 16 + seed) * Math.cos(z * 14);
    basePos.setXYZ(i, x * n, Math.max(-0.04, y), z * n);
  }
  baseGeo.computeVertexNormals();
  const baseMesh = new THREE.Mesh(baseGeo, mats.slate);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);
  disposables.push(baseGeo);

  // 7 faceted hexagonal spires radiating naturally from the matrix
  const spires = 7;
  for (let i = 0; i < spires; i++) {
    const isHero = i === 0;
    const rad = isHero ? 0.088 : 0.036 + rand() * 0.048;
    const h = isHero ? 0.48 : 0.18 + rand() * 0.28;
    const tipH = rad * (1.85 + rand() * 0.7);
    const cGeo = makeCrystalPrismGeometry(rad, h, tipH);
    const mesh = new THREE.Mesh(cGeo, crystalMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.ownsMaterial = i === 0;

    if (isHero) {
      mesh.position.set(0, 0.02, 0);
      mesh.rotation.set(0.08, rand() * Math.PI, -0.06);
    } else {
      const a = ((i - 1) / (spires - 1)) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const dist = 0.06 + rand() * 0.095;
      mesh.position.set(Math.cos(a) * dist, 0.02, Math.sin(a) * dist);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = -a + rand() * 0.4;
      mesh.rotation.x = 0.28 + rand() * 0.46;
    }

    group.add(mesh);
    disposables.push(cGeo);
  }

  return { group, disposables };
}
