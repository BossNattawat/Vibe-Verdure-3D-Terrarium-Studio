import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  VESSEL,
  clampToTerrarium,
  groundHeightAt,
  groundNormalAt,
  type AtmosphereState,
  type CameraPresetId,
  type InteractionTool,
  type PlinthFinish,
  type TerrariumItemData,
  type TerrariumItemKind,
} from '../types/terrarium';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  buildTerrariumItem,
  buildTerrariumVessel,
  createMaterialLibrary,
  type BuiltVessel,
  type FernFrondRig,
  type SharedMaterialLibrary,
} from './proceduralModels';
import {
  FireflySystem,
  MistSystem,
  RainSystem,
  SunbeamSystem,
  createEmptySampledAtmosphere,
  createSkyDome,
  sampleTimeOfDay,
} from './atmosphere';

export interface EngineCallbacks {
  onSelect: (id: string | null) => void;
  onItemMoved: (id: string, x: number, z: number) => void;
  onItemPlaced: (item: TerrariumItemData) => void;
  onThemeChange: (isDark: boolean) => void;
  onContextLost: (lost: boolean) => void;
}

interface MountedItem {
  data: TerrariumItemData;
  root: THREE.Group;
  content: THREE.Group;
  hitProxy: THREE.Mesh;
  fronds: FernFrondRig[];
  disposables: THREE.BufferGeometry[];
  popScale: number;
  popVel: number;
}

const CAMERA_PRESETS: Record<CameraPresetId, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: { pos: new THREE.Vector3(5.3, 2.9, 6.85), target: new THREE.Vector3(0, 2.25, 0) },
  closeup: { pos: new THREE.Vector3(2.85, 2.4, 3.4), target: new THREE.Vector3(-0.15, 1.85, -0.1) },
  top: { pos: new THREE.Vector3(0.05, 8.6, 2.35), target: new THREE.Vector3(0, 1.35, 0) },
  side: { pos: new THREE.Vector3(7.6, 2.45, 0.35), target: new THREE.Vector3(0, 2.15, 0) },
};

// Scratch math objects to eliminate per-frame GC allocations
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _sunPos = new THREE.Vector3();
const _fogColor = new THREE.Color();

export class TerrariumEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private mats: SharedMaterialLibrary;
  private vessel: BuiltVessel;
  private skyDome: ReturnType<typeof createSkyDome>;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private fog: THREE.FogExp2;
  private envMap: THREE.Texture;
  private mist: MistSystem;
  private rain: RainSystem;
  private fireflies: FireflySystem;
  private sunbeams: SunbeamSystem;
  private resizeObserver: ResizeObserver | null = null;
  private itemGroup = new THREE.Group();
  private mounted = new Map<string, MountedItem>();
  private proxyGeo: THREE.CylinderGeometry;
  private proxyMat: THREE.MeshBasicMaterial;
  private selectionRing: THREE.Mesh;
  private selectionRingMat: THREE.MeshBasicMaterial;
  private ghostGroup: THREE.Group | null = null;
  private ghostKind: TerrariumItemKind | null = null;
  private ghostMat: THREE.MeshBasicMaterial;
  private ghostValid = false;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private soilPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -VESSEL.soilBaseY);

  private tool: InteractionTool = 'select';
  private selectedId: string | null = null;
  private draggingId: string | null = null;
  private pointerDownPos = { x: 0, y: 0 };
  private pointerMoved = false;
  private lastHoverRaycast = 0;

  private atmosphere: AtmosphereState = { timeOfDay: 10.2, mist: 0.28, rain: 0.18, fireflies: 0.32 };
  private sampledAtmo = createEmptySampledAtmosphere();
  private lastIsDark: boolean | null = null;
  private domeVisible = true;
  private domeOpacity = 1;
  private autoOrbit = false;

  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;

  private frameId = 0;
  private isDisposed = false;
  private lastTickTime = performance.now();
  private elapsed = 0;
  private idCounter = 100;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2('#ebe4d6', 0.022);
    this.scene.fog = this.fog;

    // Studio environment map on every device via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.88;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 110);
    this.camera.position.copy(CAMERA_PRESETS.hero.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.16;
    this.controls.enablePan = false;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.45;
    this.controls.target.copy(CAMERA_PRESETS.hero.target);
    this.controls.update();

    // Cancel camera preset transitions if user manually takes control
    this.controls.addEventListener('start', () => {
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });

    // Procedural textures & PBR materials
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createMaterialLibrary(this.textures, this.isSoftwareGl);

    // Sky gradient backdrop
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome.mesh);

    // Balanced studio + natural daylight rig (1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0xd8e6ef, 0x696050, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d2, 2.35);
    this.sunLight.position.set(6, 8, 5);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 26;
    const d = 4.6;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 3.5;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle backlighting rim to carve out fern silhouettes & curved glass bevels
    this.rimLight = new THREE.DirectionalLight(0xfff6e2, 0.65);
    this.rimLight.position.set(-6, 5, -5);
    this.scene.add(this.rimLight);

    // Quiet warm cabinet lamp inside upper dome for dusk & night ambiance
    this.lampLight = new THREE.PointLight(0xffcf94, 0, 12, 1.5);
    this.lampLight.position.set(0, VESSEL.domeTopY - 0.55, 0);
    this.scene.add(this.lampLight);

    // Terrarium vessel & layered soil
    this.vessel = buildTerrariumVessel(this.mats, this.textures);
    this.scene.add(this.vessel.root);

    // Arranged items group
    this.scene.add(this.itemGroup);

    // Shared invisible cylinder proxy for reliable raycasting
    this.proxyGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.1, 10);
    this.proxyGeo.translate(0, 0.52, 0);
    this.proxyMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    // Subtle thin brass selection ring on the soil surface
    const ringGeo = new THREE.RingGeometry(0.42, 0.47, 36);
    ringGeo.rotateX(-Math.PI / 2);
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xd9b36c,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.selectionRing = new THREE.Mesh(ringGeo, this.selectionRingMat);
    this.selectionRing.visible = false;
    this.selectionRing.renderOrder = 8;
    this.scene.add(this.selectionRing);

    // Translucent ghost indicator for placement mode
    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x7cb87d,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      wireframe: false,
    });

    // Atmospheric systems
    this.mist = new MistSystem(this.textures);
    this.scene.add(this.mist.group);

    this.rain = new RainSystem(this.isSoftwareGl);
    this.scene.add(this.rain.group);

    this.fireflies = new FireflySystem();
    this.scene.add(this.fireflies.group);

    this.sunbeams = new SunbeamSystem();
    this.scene.add(this.sunbeams.group);

    // Apply initial atmosphere immediately
    this.applyAtmosphereToScene(true);

    // Pre-compile shaders on GPU to prevent first-frame stutter
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();

    // Start animation loop (software-WebGL paced safely via afterDraw)
    this.lastTickTime = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updatePointerNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastSoilPoint(clientX: number, clientY: number): THREE.Vector3 | null {
    this.updatePointerNdc(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.vessel.soilMesh, false);
    if (hits.length > 0) return hits[0].point;
    const fallback = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.soilPlane, fallback)) {
      if (Math.hypot(fallback.x, fallback.z) <= VESSEL.innerRadius) {
        fallback.y = groundHeightAt(fallback.x, fallback.z);
        return fallback;
      }
    }
    return null;
  }

  private raycastItemId(clientX: number, clientY: number): string | null {
    this.updatePointerNdc(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const proxies: THREE.Object3D[] = [];
    this.mounted.forEach((entry) => proxies.push(entry.hitProxy));
    if (proxies.length === 0) return null;
    const hits = this.raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.itemId as string) ?? null;
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.pointerMoved = false;

    if (this.tool === 'select') {
      const hitId = this.raycastItemId(e.clientX, e.clientY);
      if (hitId && hitId === this.selectedId) {
        // Begin dragging currently selected item immediately
        this.draggingId = hitId;
        this.controls.enabled = false;
        this.renderer.domElement.style.cursor = 'grabbing';
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 25) this.pointerMoved = true;

    // Active drag moves the item smoothly along the contoured soil
    if (this.draggingId) {
      const entry = this.mounted.get(this.draggingId);
      const pt = this.raycastSoilPoint(e.clientX, e.clientY);
      if (entry && pt) {
        const [cx, cz] = clampToTerrarium(pt.x, pt.z, entry.data.kind, entry.data.scale);
        entry.data.x = cx;
        entry.data.z = cz;
        this.positionMountedItem(entry);
        this.updateSelectionRing();
      }
      return;
    }

    // Throttled hover raycasts for placement ghost & cursor affordance
    const now = performance.now();
    if (now - this.lastHoverRaycast < 24) return;
    this.lastHoverRaycast = now;

    if (this.tool !== 'select') {
      const pt = this.raycastSoilPoint(e.clientX, e.clientY);
      this.ensureGhost(this.tool);
      if (this.ghostGroup && pt) {
        const [cx, cz] = clampToTerrarium(pt.x, pt.z, this.tool, 1.0);
        const y = groundHeightAt(cx, cz);
        this.ghostGroup.position.set(cx, y, cz);
        this.ghostGroup.visible = true;
        this.ghostValid = true;
        this.renderer.domElement.style.cursor = 'crosshair';
      } else if (this.ghostGroup) {
        this.ghostGroup.visible = false;
        this.ghostValid = false;
        this.renderer.domElement.style.cursor = 'default';
      }
      return;
    }

    if (this.ghostGroup) this.ghostGroup.visible = false;
    const hoverId = this.raycastItemId(e.clientX, e.clientY);
    if (hoverId && hoverId === this.selectedId) {
      this.renderer.domElement.style.cursor = 'grab';
    } else if (hoverId) {
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.renderer.domElement.style.cursor = 'default';
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.draggingId) {
      const entry = this.mounted.get(this.draggingId);
      const id = this.draggingId;
      this.draggingId = null;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = 'grab';
      if (entry) {
        this.callbacks.onItemMoved(id, entry.data.x, entry.data.z);
      }
      return;
    }

    // Only treat as click if pointer didn't drag to orbit
    if (this.pointerMoved) return;
    // Ignore clicks on UI overlays outside the canvas
    if (e.target !== this.renderer.domElement) return;

    if (this.tool !== 'select') {
      const pt = this.raycastSoilPoint(e.clientX, e.clientY);
      if (pt) {
        const kind = this.tool;
        const scale = kind === 'driftwood' ? 0.9 + Math.random() * 0.22 : 0.85 + Math.random() * 0.32;
        const [cx, cz] = clampToTerrarium(pt.x, pt.z, kind, scale);
        const item: TerrariumItemData = {
          id: `${kind}-${Date.now().toString(36)}-${this.idCounter++}`,
          kind,
          x: cx,
          z: cz,
          rotation: Math.random() * Math.PI * 2,
          scale,
          variant: Math.floor(Math.random() * 3),
          seed: Math.floor(Math.random() * 99999),
        };
        this.callbacks.onItemPlaced(item);
      }
      return;
    }

    const hitId = this.raycastItemId(e.clientX, e.clientY);
    this.setSelectedId(hitId);
    this.callbacks.onSelect(hitId);
  };

  private ensureGhost(kind: TerrariumItemKind): void {
    if (this.ghostKind === kind && this.ghostGroup) return;
    if (this.ghostGroup) {
      this.scene.remove(this.ghostGroup);
      this.ghostGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      this.ghostGroup = null;
    }
    this.ghostKind = kind;
    const built = buildTerrariumItem(kind, 0, 1234, this.mats);
    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.material = this.ghostMat;
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    built.group.visible = false;
    this.scene.add(built.group);
    this.ghostGroup = built.group;
  }

  public syncItems(items: TerrariumItemData[], popNew = true): void {
    const incomingIds = new Set(items.map((it) => it.id));

    // Remove deleted items
    for (const [id, entry] of this.mounted.entries()) {
      if (!incomingIds.has(id)) {
        this.disposeMountedItem(entry);
        this.itemGroup.remove(entry.root);
        this.mounted.delete(id);
      }
    }

    // Add or update existing items
    for (const data of items) {
      const existing = this.mounted.get(data.id);
      if (existing) {
        const needsRebuild =
          existing.data.kind !== data.kind ||
          existing.data.variant !== data.variant ||
          existing.data.seed !== data.seed;
        if (needsRebuild) {
          this.disposeMountedItem(existing);
          this.itemGroup.remove(existing.root);
          this.mounted.delete(data.id);
          this.mountItem(data, true);
        } else {
          existing.data = { ...data };
          this.positionMountedItem(existing);
        }
      } else {
        this.mountItem(data, popNew);
      }
    }

    if (this.selectedId && !this.mounted.has(this.selectedId)) {
      this.selectedId = null;
    }
    this.updateSelectionRing();
  }

  private mountItem(data: TerrariumItemData, animatePop: boolean): void {
    const built = buildTerrariumItem(data.kind, data.variant, data.seed, this.mats);
    const root = new THREE.Group();
    root.add(built.group);

    // Invisible simplified proxy sized nicely for effortless picking
    const hitProxy = new THREE.Mesh(this.proxyGeo, this.proxyMat);
    const pRadius =
      data.kind === 'driftwood'
        ? 1.35
        : data.kind === 'fern'
          ? 1.25
          : data.kind === 'stone'
            ? 1.05
            : data.kind === 'moss'
              ? 1.0
              : 0.85;
    const pHeight =
      data.kind === 'driftwood'
        ? 1.35
        : data.kind === 'fern'
          ? 1.25
          : data.kind === 'flower'
            ? 0.75
            : data.kind === 'crystal'
              ? 0.72
              : data.kind === 'stone' || data.kind === 'mushroom'
                ? 0.55
                : 0.35;
    hitProxy.scale.set(pRadius, pHeight, pRadius);
    hitProxy.userData.itemId = data.id;
    root.add(hitProxy);

    const entry: MountedItem = {
      data: { ...data },
      root,
      content: built.group,
      hitProxy,
      fronds: built.fronds,
      disposables: built.disposables,
      popScale: animatePop ? 0.15 : 1,
      popVel: animatePop ? 5.2 : 0,
    };
    this.positionMountedItem(entry);
    this.itemGroup.add(root);
    this.mounted.set(data.id, entry);
  }

  private positionMountedItem(entry: MountedItem): void {
    const { x, z, rotation, scale, kind } = entry.data;
    const y = groundHeightAt(x, z);
    entry.root.position.set(x, y, z);

    // Conform moss, stones, and succulents gently to the undulating soil normal
    if (kind === 'moss' || kind === 'stone' || kind === 'succulent') {
      const [nx, ny, nz] = groundNormalAt(x, z);
      _vec3A.set(nx, ny, nz);
      _quat.setFromUnitVectors(_up, _vec3A);
      entry.root.quaternion.copy(_quat);
      entry.content.rotation.y = rotation;
    } else {
      entry.root.rotation.set(0, rotation, 0);
      entry.content.rotation.y = 0;
    }

    const s = scale * Math.max(0.01, entry.popScale);
    entry.root.scale.setScalar(s);
  }

  private disposeMountedItem(entry: MountedItem): void {
    entry.content.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData.ownsMaterial) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    for (const g of entry.disposables) g.dispose();
  }

  public setTool(tool: InteractionTool): void {
    this.tool = tool;
    if (tool === 'select') {
      if (this.ghostGroup) this.ghostGroup.visible = false;
      this.renderer.domElement.style.cursor = 'default';
    } else {
      this.ensureGhost(tool);
      this.setSelectedId(null);
    }
  }

  public setSelectedId(id: string | null): void {
    this.selectedId = id;
    this.updateSelectionRing();
  }

  private updateSelectionRing(): void {
    if (!this.selectedId) {
      this.selectionRing.visible = false;
      return;
    }
    const entry = this.mounted.get(this.selectedId);
    if (!entry) {
      this.selectionRing.visible = false;
      return;
    }
    const { x, z, kind, scale } = entry.data;
    const [nx, ny, nz] = groundNormalAt(x, z);
    _vec3A.set(nx, ny, nz);
    _quat.setFromUnitVectors(_up, _vec3A);
    this.selectionRing.position.set(x, groundHeightAt(x, z) + 0.032, z);
    this.selectionRing.quaternion.copy(_quat);
    const baseRad = kind === 'driftwood' ? 1.48 : kind === 'fern' ? 1.25 : 0.98;
    this.selectionRing.scale.setScalar(baseRad * (0.72 + scale * 0.35));
    this.selectionRing.visible = true;
  }

  public setAtmosphere(atmo: AtmosphereState): void {
    this.atmosphere = { ...atmo };
    this.applyAtmosphereToScene(false);
  }

  public setDomeVisible(visible: boolean): void {
    this.domeVisible = visible;
  }

  public setAutoOrbit(enabled: boolean): void {
    this.autoOrbit = enabled;
    this.controls.autoRotate = !this.isSoftwareGl && enabled;
  }

  public setCameraPreset(preset: CameraPresetId): void {
    const p = CAMERA_PRESETS[preset];
    if (this.isSoftwareGl) {
      this.camera.position.copy(p.pos);
      this.controls.target.copy(p.target);
      this.controls.update();
      return;
    }
    this.camGoalPos = p.pos.clone();
    this.camGoalTarget = p.target.clone();
  }

  private applyAtmosphereToScene(force: boolean): void {
    const s = sampleTimeOfDay(this.atmosphere.timeOfDay, this.sampledAtmo);
    const h = ((this.atmosphere.timeOfDay % 24) + 24) % 24;

    // Continuous visible arcs for Sun (rises ~06:00 left, arcs overhead, sets ~18:00 right)
    // and Moon (rises ~18:00 left, arcs overhead, sets ~06:00 right) centered symmetrically
    // across the Hero camera backdrop (forward ≈ (-0.612, 0, -0.791), right ≈ (0.791, 0, -0.612)).
    const sunPhase = ((h - 6.0) / 12.0) * Math.PI;
    const moonPhase = sunPhase - Math.PI;
    const sunSweep = -Math.cos(sunPhase) * 0.42;
    const sunSkyX = -0.612 + 0.791 * sunSweep;
    const sunSkyY = Math.sin(sunPhase) * 0.24;
    const sunSkyZ = -0.791 - 0.612 * sunSweep;
    const sunSkyDir = _vec3A.set(sunSkyX, sunSkyY, sunSkyZ).normalize();

    const moonSweep = -Math.cos(moonPhase) * 0.42;
    const moonSkyX = -0.612 + 0.791 * moonSweep;
    const moonSkyY = Math.sin(moonPhase) * 0.24;
    const moonSkyZ = -0.791 - 0.612 * moonSweep;
    const moonSkyDir = _vec3B.set(moonSkyX, moonSkyY, moonSkyZ).normalize();

    // Directional key light illuminates front/side foliage nicely while shifting warm/cool across the day
    const sunUp = sunSkyY > -0.04;
    if (sunUp) {
      const elev = Math.max(0.18, sunSkyY);
      _sunPos.set(sunSweep * 10.5 + 3.8, 3.6 + elev * 10.5, 5.2 - Math.abs(sunSweep) * 1.4);
    } else {
      const elev = Math.max(0.22, moonSkyY);
      _sunPos.set(moonSweep * 9.5 + 3.2, 3.8 + elev * 9.5, 5.0);
    }

    this.sunLight.position.copy(_sunPos);
    this.sunLight.color.copy(s.sunColor);
    const weatherSoften = 1 - this.atmosphere.mist * 0.22 - this.atmosphere.rain * 0.34;
    this.sunLight.intensity = s.sunIntensity * Math.max(0.35, weatherSoften);

    this.hemiLight.color.copy(s.hemiSky);
    this.hemiLight.groundColor.copy(s.hemiGround);
    this.hemiLight.intensity = s.hemiIntensity + this.atmosphere.mist * 0.16;

    this.rimLight.color.copy(s.rimColor);
    this.rimLight.intensity = s.rimIntensity * (1 - this.atmosphere.rain * 0.25);

    this.lampLight.intensity = s.lampIntensity;
    this.renderer.toneMappingExposure = s.exposure;
    this.scene.environmentIntensity = s.envIntensity * (1 - this.atmosphere.rain * 0.16);

    // Smooth atmospheric sky dome factors
    const dayStrength = THREE.MathUtils.smoothstep(sunSkyY, -0.1, 0.28);
    const twilight = Math.exp(-Math.pow(sunSkyY * 4.2, 2)); // peaks near sunrise & sunset
    const starStrength = THREE.MathUtils.smoothstep(-sunSkyY, -0.02, 0.32);
    const moonGlow = THREE.MathUtils.smoothstep(moonSkyY, -0.08, 0.18);
    const cloudCover = THREE.MathUtils.clamp(0.38 + this.atmosphere.rain * 0.44 + this.atmosphere.mist * 0.2, 0.2, 0.96);

    // Sky dome + horizon fog
    this.skyDome.uniforms.uTopColor.value.copy(s.skyTop);
    this.skyDome.uniforms.uHorizonColor.value.copy(s.skyHorizon);
    this.skyDome.uniforms.uSunDir.value.copy(sunSkyDir);
    this.skyDome.uniforms.uSunColor.value.copy(s.sunColor);
    this.skyDome.uniforms.uSunGlow.value = dayStrength * (1 - this.atmosphere.mist * 0.25) + twilight * 0.48;
    this.skyDome.uniforms.uMoonDir.value.copy(moonSkyDir);
    this.skyDome.uniforms.uMoonGlow.value = moonGlow;
    this.skyDome.uniforms.uTwilight.value = twilight;
    this.skyDome.uniforms.uStarStrength.value = starStrength;
    this.skyDome.uniforms.uCloudCover.value = cloudCover;
    this.skyDome.uniforms.uRainDarken.value = this.atmosphere.rain;

    // Gentle soft light shafts inside glass when sunlight + mist align
    this.sunbeams.update(sunSkyDir, s.sunColor, this.atmosphere.mist, this.atmosphere.rain, dayStrength);

    _fogColor.copy(s.skyHorizon);
    if (this.atmosphere.rain > 0.05) {
      _fogColor.lerp(s.skyTop, this.atmosphere.rain * 0.18);
    }
    this.fog.color.copy(_fogColor);
    this.fog.density = s.fogDensity * 0.45 + this.atmosphere.mist * 0.006 + this.atmosphere.rain * 0.004;

    // Tabletop adapts gently to room ambiance
    this.mats.table.color.copy(s.tableTint);

    // Rain wetness makes stone, slate, driftwood, and soil slightly glossier & richer
    const wet = this.atmosphere.rain;
    this.mats.stone.roughness = THREE.MathUtils.lerp(0.8, 0.36, wet);
    this.mats.slate.roughness = THREE.MathUtils.lerp(0.7, 0.28, wet);
    this.mats.driftwood.roughness = THREE.MathUtils.lerp(0.84, 0.44, wet);
    this.mats.soil.roughness = THREE.MathUtils.lerp(0.95, 0.58, wet);
    this.mats.fernLeaf.roughness = THREE.MathUtils.lerp(0.56, 0.26, wet);
    this.mats.pebble.roughness = THREE.MathUtils.lerp(0.68, 0.3, wet);

    // Condensation film intensity grows smoothly with mist & rain
    const condLevel = Math.min(0.62, this.atmosphere.mist * 0.38 + this.atmosphere.rain * 0.42);
    this.mats.glassCondensation.opacity = condLevel * this.domeOpacity;
    this.mats.glassMain.opacity = (s.isDarkUi ? 0.16 : 0.13) * this.domeOpacity;
    this.mats.glassFresnel.uniforms.uIntensity.value = (s.isDarkUi ? 0.46 : 0.34) * this.domeOpacity;
    this.mats.glassFresnel.uniforms.uColor.value.set(s.isDarkUi ? '#8cb6c4' : '#d2e8df');

    // Selection ring adapts contrast slightly
    this.selectionRingMat.color.setHex(s.isDarkUi ? 0xebd08c : 0xc49442);

    if (force || this.lastIsDark !== s.isDarkUi) {
      this.lastIsDark = s.isDarkUi;
      this.callbacks.onThemeChange(s.isDarkUi);
    }
  }

  public setPlinthFinish(finish: PlinthFinish): void {
    if (finish === 'walnut') {
      this.mats.walnut.map = this.textures.walnutAlbedo;
      this.mats.walnut.bumpMap = this.textures.walnutBump;
      this.mats.walnut.color.setHex(0xffffff);
      this.mats.walnut.roughness = 0.42;
      this.mats.walnut.metalness = 0.02;
      this.mats.brass.color.setHex(0xc9a567);
    } else if (finish === 'oak') {
      this.mats.walnut.map = this.textures.walnutAlbedo;
      this.mats.walnut.bumpMap = this.textures.walnutBump;
      this.mats.walnut.color.setHex(0xe8d2ad);
      this.mats.walnut.roughness = 0.56;
      this.mats.walnut.metalness = 0.0;
      this.mats.brass.color.setHex(0xcab486);
    } else {
      this.mats.walnut.map = this.textures.slateAlbedo;
      this.mats.walnut.bumpMap = this.textures.slateBump;
      this.mats.walnut.color.setHex(0x88908e);
      this.mats.walnut.roughness = 0.72;
      this.mats.walnut.metalness = 0.08;
      this.mats.brass.color.setHex(0xb8bdbb);
    }
    this.mats.walnut.needsUpdate = true;
  }

  /** Capture a crisp PNG snapshot of the current rendered frame. */
  public captureSnapshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.isDisposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTickTime) / 1000;
    this.lastTickTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsed += dt;

    // 1. Smoothly fade glass dome when toggled Open / Closed
    const domeTarget = this.domeVisible ? 1 : 0;
    if (Math.abs(this.domeOpacity - domeTarget) > 0.004) {
      this.domeOpacity = THREE.MathUtils.damp(this.domeOpacity, domeTarget, 7.5, dt);
      this.vessel.domeGroup.visible = this.domeOpacity > 0.015;
      this.mats.glassMain.opacity = (this.sampledAtmo.isDarkUi ? 0.16 : 0.13) * this.domeOpacity;
      this.mats.glassFresnel.uniforms.uIntensity.value =
        (this.sampledAtmo.isDarkUi ? 0.46 : 0.34) * this.domeOpacity;
      const condLevel = Math.min(0.62, this.atmosphere.mist * 0.38 + this.atmosphere.rain * 0.42);
      this.mats.glassCondensation.opacity = condLevel * this.domeOpacity;
    } else if (!this.domeVisible) {
      this.vessel.domeGroup.visible = false;
    }

    // 2. Smooth exponential camera preset transitions
    if (this.camGoalPos && this.camGoalTarget) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, 5.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, 5.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, 5.2, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, 5.2, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, 5.2, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, 5.2, dt);

      _vec3B.copy(this.camera.position).sub(this.camGoalPos);
      if (_vec3B.lengthSq() < 0.0008) {
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    this.controls.update();

    // 3. Organic fern sway + raindrop bob + placement spring pop
    const breezeBoost = 1 + this.atmosphere.rain * 1.45 + this.atmosphere.mist * 0.35;
    const rainDroop = this.atmosphere.rain * 0.085;
    this.mounted.forEach((entry) => {
      if (Math.abs(entry.popScale - 1) > 0.002 || Math.abs(entry.popVel) > 0.002) {
        const force = (1 - entry.popScale) * 140;
        entry.popVel = (entry.popVel + force * dt) * Math.exp(-11 * dt);
        entry.popScale += entry.popVel * dt;
        const s = entry.data.scale * Math.max(0.05, entry.popScale);
        entry.root.scale.setScalar(s);
      }

      if (entry.fronds.length > 0) {
        for (let i = 0; i < entry.fronds.length; i++) {
          const f = entry.fronds[i];
          const w1 = Math.sin(this.elapsed * 0.95 + f.phase);
          const w2 = Math.sin(this.elapsed * 2.15 + f.phase * 1.7) * this.atmosphere.rain * 0.65;
          f.pivot.rotation.x = f.baseRotX + rainDroop + (w1 + w2) * f.swayAmp * breezeBoost;
          f.pivot.rotation.z = f.baseRotZ + Math.cos(this.elapsed * 0.7 + f.phase) * f.swayAmp * 0.55;
        }
      }
    });

    // Subtle slow drift on condensation texture
    if (this.atmosphere.mist > 0.05 || this.atmosphere.rain > 0.05) {
      this.textures.condensationAlpha.offset.y =
        (this.textures.condensationAlpha.offset.y + dt * (0.004 + this.atmosphere.rain * 0.025)) % 1;
    }

    // 4. Advance sky cloud drift, stars, mist, rain, and fireflies simulations
    this.skyDome.uniforms.uTime.value = this.elapsed;
    this.mist.update(this.elapsed, this.atmosphere.mist, this.sampledAtmo.sunColor, this.sampledAtmo.skyHorizon);
    this.rain.update(
      dt,
      this.elapsed,
      this.atmosphere.rain,
      this.atmosphere.mist,
      this.sampledAtmo.isDarkUi,
    );
    this.fireflies.update(this.elapsed, this.atmosphere.fireflies, this.sampledAtmo.isDarkUi);

    // Subtle pulse-free selection ring fade
    if (this.selectionRing.visible) {
      this.selectionRingMat.opacity = 0.78;
    }

    // 5. Render frame
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.controls.dispose();

    this.mounted.forEach((entry) => this.disposeMountedItem(entry));
    this.mounted.clear();
    if (this.ghostGroup) {
      this.ghostGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    }
    this.proxyGeo.dispose();
    this.proxyMat.dispose();
    this.ghostMat.dispose();
    this.selectionRing.geometry.dispose();
    this.selectionRingMat.dispose();

    for (const g of this.vessel.disposables) g.dispose();
    for (const m of this.vessel.extraMaterials) m.dispose();
    this.skyDome.mesh.geometry.dispose();
    (this.skyDome.mesh.material as THREE.Material).dispose();
    this.mist.dispose();
    this.rain.dispose();
    this.fireflies.dispose();
    this.sunbeams.dispose();
    this.envMap.dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
