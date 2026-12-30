export type TerrariumItemKind =
  | 'fern'
  | 'moss'
  | 'stone'
  | 'driftwood'
  | 'mushroom'
  | 'succulent'
  | 'flower'
  | 'crystal';

export type InteractionTool = 'select' | TerrariumItemKind;

export type CameraPresetId = 'hero' | 'closeup' | 'top' | 'side';

export type PlinthFinish = 'walnut' | 'oak' | 'slate';

export interface TerrariumItemData {
  id: string;
  kind: TerrariumItemKind;
  x: number;
  z: number;
  rotation: number; // radians around Y
  scale: number;
  variant: number; // 0, 1, 2
  seed: number; // deterministic variation
}

export interface AtmosphereState {
  /** Time of day in hours, 0..24 */
  timeOfDay: number;
  /** Mist intensity, 0..1 */
  mist: number;
  /** Rain intensity, 0..1 */
  rain: number;
  /** Floating golden fireflies / sunlit motes intensity, 0..1 */
  fireflies: number;
}

export interface TerrariumSceneState {
  items: TerrariumItemData[];
  atmosphere: AtmosphereState;
  domeVisible: boolean;
  autoOrbit: boolean;
  plinthFinish: PlinthFinish;
}

/** Shared physical dimensions of the terrarium vessel (world units ≈ decimeters). */
export const VESSEL = {
  /** Outer radius of the glass cylinder */
  outerRadius: 2.35,
  /** Inner usable soil radius for arranging items */
  innerRadius: 2.26,
  /** Safe placement radius so props don't clip the glass wall */
  safeItemRadius: 1.88,
  /** Height where the table surface sits */
  tableY: 0,
  /** Height of the turned walnut plinth top rim */
  plinthHeight: 0.42,
  /** Bottom of the drainage gravel layer (inside plinth recess) */
  gravelBottomY: 0.34,
  /** Height of the drainage gravel band */
  gravelTopY: 0.68,
  /** Height of the thin charcoal band */
  charcoalTopY: 0.78,
  /** Base height of the humus soil before terrain mounding */
  soilBaseY: 1.12,
  /** Height of the straight cylinder section before the dome curves */
  cylinderTopY: 3.35,
  /** Peak Y of the rounded glass cloche dome */
  domeTopY: 5.15,
} as const;

/**
 * Deterministic undulating soil heightfield inside the terrarium.
 * Rises gently toward the back-left (-x, -z) to frame the ferns and driftwood
 * like a natural woodland embankment, dipping softly toward the front viewer edge.
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const normR = Math.min(1, r / VESSEL.innerRadius);

  // Main woodland slope rising toward back-left
  const slope = (-z * 0.14 - x * 0.08) * (1 - 0.18 * normR * normR);

  // Central gentle mound + natural secondary ridges
  const mound =
    0.19 * Math.exp(-((x + 0.35) ** 2 + (z + 0.42) ** 2) / 1.85) +
    0.11 * Math.exp(-((x - 0.65) ** 2 + (z + 0.25) ** 2) / 1.15);

  // Shallow damp hollow near front-right for visual depth
  const hollow = -0.1 * Math.exp(-((x - 0.55) ** 2 + (z - 0.85) ** 2) / 0.8);

  // Subtle organic micro-undulation
  const micro =
    0.032 * Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.9 - 0.3) +
    0.018 * Math.sin((x + z) * 3.4);

  // Smoothly dampen variation right near the glass edge so soil layer band reads cleanly
  const edgeBlend = 1 - Math.pow(normR, 4) * 0.45;
  return VESSEL.soilBaseY + (slope + mound + hollow + micro) * edgeBlend;
}

/** Approximate unit surface normal on the soil bed at (x, z). */
export function groundNormalAt(x: number, z: number): [number, number, number] {
  const eps = 0.06;
  const hxL = groundHeightAt(x - eps, z);
  const hxR = groundHeightAt(x + eps, z);
  const hzD = groundHeightAt(x, z - eps);
  const hzU = groundHeightAt(x, z + eps);
  const nx = hxL - hxR;
  const ny = 2 * eps;
  const nz = hzD - hzU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/** Base clearance radius per item kind for clamping inside glass. */
export const ITEM_RADIUS: Record<TerrariumItemKind, number> = {
  fern: 0.46,
  moss: 0.34,
  stone: 0.32,
  driftwood: 0.58,
  mushroom: 0.24,
  succulent: 0.32,
  flower: 0.26,
  crystal: 0.28,
};

/** Clamp an item coordinate inside the curved glass wall. */
export function clampToTerrarium(
  x: number,
  z: number,
  kind: TerrariumItemKind,
  scale: number,
): [number, number] {
  const maxR = Math.max(
    0.35,
    VESSEL.innerRadius - Math.min(0.68, ITEM_RADIUS[kind] * (0.45 + 0.35 * scale)),
  );
  const r = Math.hypot(x, z);
  if (r <= maxR) return [x, z];
  const f = maxR / (r || 1);
  return [x * f, z * f];
}

/** Deterministic PRNG for procedural variation (Mulberry32). */
export function createSeededRandom(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Curated opening botanical arrangement so the first frame reads like a miniature rainforest. */
export function createDefaultItems(): TerrariumItemData[] {
  return [
    // Centerpiece sculptural driftwood arcing from back-left toward front-right
    {
      id: 'drift-1',
      kind: 'driftwood',
      x: -0.22,
      z: -0.28,
      rotation: 0.55,
      scale: 1.08,
      variant: 0,
      seed: 1042,
    },
    // Secondary root accent tucked beside main stone
    {
      id: 'drift-2',
      kind: 'driftwood',
      x: 0.72,
      z: 0.14,
      rotation: 2.65,
      scale: 0.72,
      variant: 1,
      seed: 2088,
    },
    // Layered hero slate outcrop anchoring the embankment
    {
      id: 'stone-1',
      kind: 'stone',
      x: -0.78,
      z: 0.18,
      rotation: 0.4,
      scale: 1.12,
      variant: 1,
      seed: 311,
    },
    // Companion river stones framing the front clearing
    {
      id: 'stone-2',
      kind: 'stone',
      x: 0.48,
      z: 0.88,
      rotation: 1.75,
      scale: 0.78,
      variant: 0,
      seed: 519,
    },
    {
      id: 'stone-3',
      kind: 'stone',
      x: 0.92,
      z: -0.58,
      rotation: 2.2,
      scale: 0.92,
      variant: 2,
      seed: 787,
    },
    {
      id: 'stone-4',
      kind: 'stone',
      x: -0.18,
      z: 1.06,
      rotation: -0.6,
      scale: 0.58,
      variant: 0,
      seed: 913,
    },
    // Tall arching sword fern at rear-left crown
    {
      id: 'fern-1',
      kind: 'fern',
      x: -0.68,
      z: -0.74,
      rotation: 0.25,
      scale: 1.14,
      variant: 0,
      seed: 441,
    },
    // Feathery arching fern leaning over the right ridge
    {
      id: 'fern-2',
      kind: 'fern',
      x: 0.46,
      z: -0.72,
      rotation: -0.85,
      scale: 0.96,
      variant: 1,
      seed: 672,
    },
    // Compact rosette bird's-nest fern tucked in front-left
    {
      id: 'fern-3',
      kind: 'fern',
      x: -0.96,
      z: 0.68,
      rotation: 1.1,
      scale: 0.84,
      variant: 2,
      seed: 825,
    },
    // Delicate young fern sprouting near driftwood bend
    {
      id: 'fern-4',
      kind: 'fern',
      x: 0.16,
      z: 0.28,
      rotation: 2.1,
      scale: 0.72,
      variant: 1,
      seed: 994,
    },
    // Plush pillow moss cushions blanketing the undulating slope
    {
      id: 'moss-1',
      kind: 'moss',
      x: -0.26,
      z: 0.44,
      rotation: 0.3,
      scale: 1.15,
      variant: 0,
      seed: 121,
    },
    {
      id: 'moss-2',
      kind: 'moss',
      x: -1.12,
      z: -0.18,
      rotation: 1.5,
      scale: 1.05,
      variant: 1,
      seed: 237,
    },
    {
      id: 'moss-3',
      kind: 'moss',
      x: 0.82,
      z: 0.56,
      rotation: -0.9,
      scale: 0.94,
      variant: 2,
      seed: 356,
    },
    {
      id: 'moss-4',
      kind: 'moss',
      x: 0.12,
      z: -1.04,
      rotation: 0.8,
      scale: 1.08,
      variant: 0,
      seed: 482,
    },
    {
      id: 'moss-5',
      kind: 'moss',
      x: -0.62,
      z: 1.18,
      rotation: 2.4,
      scale: 0.88,
      variant: 1,
      seed: 615,
    },
    {
      id: 'moss-6',
      kind: 'moss',
      x: 1.12,
      z: -0.14,
      rotation: -0.35,
      scale: 0.92,
      variant: 2,
      seed: 749,
    },
    // Enchanting woodland mushroom cluster tucked beside the driftwood base
    {
      id: 'mushroom-1',
      kind: 'mushroom',
      x: -0.58,
      z: 0.52,
      rotation: 0.7,
      scale: 1.05,
      variant: 1,
      seed: 882,
    },
    // Sculptural rosette succulent catching the sunlight in the front-right clearing
    {
      id: 'succulent-1',
      kind: 'succulent',
      x: 0.88,
      z: 0.92,
      rotation: 0.45,
      scale: 0.96,
      variant: 0,
      seed: 551,
    },
    // Delicate wildflower spray near the mossy stone edge
    {
      id: 'flower-1',
      kind: 'flower',
      x: -0.12,
      z: 0.74,
      rotation: 1.4,
      scale: 0.98,
      variant: 1,
      seed: 667,
    },
    // Translucent quartz crystal cluster anchored near rear slate
    {
      id: 'crystal-1',
      kind: 'crystal',
      x: 0.36,
      z: -0.16,
      rotation: 2.3,
      scale: 0.95,
      variant: 1,
      seed: 904,
    },
  ];
}

export const DEFAULT_ATMOSPHERE: AtmosphereState = {
  timeOfDay: 10.2, // Soft morning-late-morning golden light streaming across the fronds
  mist: 0.28,
  rain: 0.18,
  fireflies: 0.32,
};

/** Generate a balanced procedural terrarium layout. */
export function createRandomItems(seedBase = Math.floor(Math.random() * 10000)): TerrariumItemData[] {
  const rand = createSeededRandom(seedBase);
  const items: TerrariumItemData[] = [];
  let idx = 1;

  // 1 hero driftwood near center-back
  const dAngle = rand() * Math.PI * 2;
  const dR = 0.12 + rand() * 0.35;
  items.push({
    id: `r-drift-${idx++}`,
    kind: 'driftwood',
    x: Math.cos(dAngle) * dR,
    z: Math.sin(dAngle) * dR - 0.18,
    rotation: rand() * Math.PI * 2,
    scale: 0.95 + rand() * 0.25,
    variant: Math.floor(rand() * 3),
    seed: Math.floor(rand() * 99999),
  });

  // 3–4 stone clusters
  const stoneCount = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < stoneCount; i++) {
    const angle = (i / stoneCount) * Math.PI * 2 + (rand() - 0.5) * 0.8;
    const dist = 0.55 + rand() * 0.85;
    const [x, z] = clampToTerrarium(Math.cos(angle) * dist, Math.sin(angle) * dist, 'stone', 0.9);
    items.push({
      id: `r-stone-${idx++}`,
      kind: 'stone',
      x,
      z,
      rotation: rand() * Math.PI * 2,
      scale: 0.65 + rand() * 0.55,
      variant: i % 3,
      seed: Math.floor(rand() * 99999),
    });
  }

  // 4–5 ferns
  const fernCount = 4 + Math.floor(rand() * 2);
  for (let i = 0; i < fernCount; i++) {
    const angle = (i / fernCount) * Math.PI * 2 + 0.35 + (rand() - 0.5) * 0.65;
    const dist = 0.45 + rand() * 0.82;
    const scale = 0.72 + rand() * 0.46;
    const [x, z] = clampToTerrarium(Math.cos(angle) * dist, Math.sin(angle) * dist, 'fern', scale);
    items.push({
      id: `r-fern-${idx++}`,
      kind: 'fern',
      x,
      z,
      rotation: rand() * Math.PI * 2,
      scale,
      variant: i % 3,
      seed: Math.floor(rand() * 99999),
    });
  }

  // 6–7 lush moss cushions
  const mossCount = 6 + Math.floor(rand() * 2);
  for (let i = 0; i < mossCount; i++) {
    const angle = (i / mossCount) * Math.PI * 2 + rand() * 0.5;
    const dist = 0.42 + rand() * 1.05;
    const scale = 0.78 + rand() * 0.44;
    const [x, z] = clampToTerrarium(Math.cos(angle) * dist, Math.sin(angle) * dist, 'moss', scale);
    items.push({
      id: `r-moss-${idx++}`,
      kind: 'moss',
      x,
      z,
      rotation: rand() * Math.PI * 2,
      scale,
      variant: i % 3,
      seed: Math.floor(rand() * 99999),
    });
  }

  // Accent treasures: mushrooms, succulents, wildflowers, and crystals
  const extras: TerrariumItemKind[] = ['mushroom', 'mushroom', 'succulent', 'flower', 'flower', 'crystal'];
  for (let i = 0; i < extras.length; i++) {
    const kind = extras[i];
    const angle = (i / extras.length) * Math.PI * 2 + rand() * 0.7;
    const dist = 0.45 + rand() * 0.95;
    const scale = 0.8 + rand() * 0.36;
    const [x, z] = clampToTerrarium(Math.cos(angle) * dist, Math.sin(angle) * dist, kind, scale);
    items.push({
      id: `r-${kind}-${idx++}`,
      kind,
      x,
      z,
      rotation: rand() * Math.PI * 2,
      scale,
      variant: Math.floor(rand() * 3),
      seed: Math.floor(rand() * 99999),
    });
  }

  return items;
}

export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function describeTimeOfDay(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h < 5.5 || h >= 21.0) return 'Night';
  if (h < 7.5) return 'Dawn';
  if (h < 11.2) return 'Morning';
  if (h < 15.8) return 'Midday';
  if (h < 18.6) return 'Golden Hour';
  return 'Dusk';
}
