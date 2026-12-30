import * as THREE from 'three';
import { VESSEL, createSeededRandom, groundHeightAt } from '../types/terrarium';
import type { ProceduralTextureSet } from './textures';

export interface TimeKeyframe {
  hour: number;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  tableTint: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  lampIntensity: number;
  exposure: number;
  fogDensity: number;
  envIntensity: number;
}

const KEYFRAMES: TimeKeyframe[] = [
  {
    hour: 0,
    skyTop: new THREE.Color('#050c18'),
    skyHorizon: new THREE.Color('#142338'),
    tableTint: new THREE.Color('#323a41'),
    sunColor: new THREE.Color('#9ec0e6'),
    sunIntensity: 0.44,
    hemiSky: new THREE.Color('#3a5574'),
    hemiGround: new THREE.Color('#1a211e'),
    hemiIntensity: 0.54,
    rimColor: new THREE.Color('#7aa4cc'),
    rimIntensity: 0.58,
    lampIntensity: 2.15,
    exposure: 1.06,
    fogDensity: 0.024,
    envIntensity: 0.36,
  },
  {
    hour: 5.0,
    skyTop: new THREE.Color('#111f38'),
    skyHorizon: new THREE.Color('#5a4352'),
    tableTint: new THREE.Color('#4a4547'),
    sunColor: new THREE.Color('#e08a6c'),
    sunIntensity: 0.72,
    hemiSky: new THREE.Color('#5a6480'),
    hemiGround: new THREE.Color('#2a2220'),
    hemiIntensity: 0.56,
    rimColor: new THREE.Color('#eda488'),
    rimIntensity: 0.58,
    lampIntensity: 1.45,
    exposure: 1.08,
    fogDensity: 0.023,
    envIntensity: 0.42,
  },
  {
    hour: 6.2, // Sunrise
    skyTop: new THREE.Color('#315078'),
    skyHorizon: new THREE.Color('#f0a272'),
    tableTint: new THREE.Color('#a48d7e'),
    sunColor: new THREE.Color('#ffb578'),
    sunIntensity: 1.65,
    hemiSky: new THREE.Color('#99a8be'),
    hemiGround: new THREE.Color('#4e3c30'),
    hemiIntensity: 0.76,
    rimColor: new THREE.Color('#ffd0a6'),
    rimIntensity: 0.78,
    lampIntensity: 0.45,
    exposure: 1.1,
    fogDensity: 0.021,
    envIntensity: 0.64,
  },
  {
    hour: 8.8, // Crisp morning
    skyTop: new THREE.Color('#4b88bc'),
    skyHorizon: new THREE.Color('#dde4e8'),
    tableTint: new THREE.Color('#ddd6ca'),
    sunColor: new THREE.Color('#ffefd0'),
    sunIntensity: 2.38,
    hemiSky: new THREE.Color('#cfe1ef'),
    hemiGround: new THREE.Color('#6a6050'),
    hemiIntensity: 0.94,
    rimColor: new THREE.Color('#fff4df'),
    rimIntensity: 0.68,
    lampIntensity: 0.0,
    exposure: 1.06,
    fogDensity: 0.017,
    envIntensity: 0.88,
  },
  {
    hour: 12.6, // Midday
    skyTop: new THREE.Color('#3a7eb8'),
    skyHorizon: new THREE.Color('#c8dced'),
    tableTint: new THREE.Color('#e0dcd5'),
    sunColor: new THREE.Color('#fffaf0'),
    sunIntensity: 2.75,
    hemiSky: new THREE.Color('#d2e4f2'),
    hemiGround: new THREE.Color('#6d685c'),
    hemiIntensity: 1.04,
    rimColor: new THREE.Color('#e6f0f7'),
    rimIntensity: 0.58,
    lampIntensity: 0.0,
    exposure: 1.04,
    fogDensity: 0.015,
    envIntensity: 0.96,
  },
  {
    hour: 16.8, // Golden Hour
    skyTop: new THREE.Color('#446d9c'),
    skyHorizon: new THREE.Color('#f0be86'),
    tableTint: new THREE.Color('#d9c4a8'),
    sunColor: new THREE.Color('#ffc47a'),
    sunIntensity: 2.52,
    hemiSky: new THREE.Color('#b6cce0'),
    hemiGround: new THREE.Color('#5d4732'),
    hemiIntensity: 0.84,
    rimColor: new THREE.Color('#ffd8a0'),
    rimIntensity: 0.88,
    lampIntensity: 0.12,
    exposure: 1.08,
    fogDensity: 0.019,
    envIntensity: 0.82,
  },
  {
    hour: 18.6, // Sunset / Moonrise transition
    skyTop: new THREE.Color('#223452'),
    skyHorizon: new THREE.Color('#e27e54'),
    tableTint: new THREE.Color('#7f695e'),
    sunColor: new THREE.Color('#ff945a'),
    sunIntensity: 1.38,
    hemiSky: new THREE.Color('#7483a3'),
    hemiGround: new THREE.Color('#342721'),
    hemiIntensity: 0.64,
    rimColor: new THREE.Color('#ffb58a'),
    rimIntensity: 0.78,
    lampIntensity: 1.25,
    exposure: 1.08,
    fogDensity: 0.022,
    envIntensity: 0.54,
  },
  {
    hour: 19.9, // Moonrise blue hour
    skyTop: new THREE.Color('#0c1b33'),
    skyHorizon: new THREE.Color('#2c415e'),
    tableTint: new THREE.Color('#424a52'),
    sunColor: new THREE.Color('#a4c2e6'),
    sunIntensity: 0.56,
    hemiSky: new THREE.Color('#476282'),
    hemiGround: new THREE.Color('#1f2622'),
    hemiIntensity: 0.58,
    rimColor: new THREE.Color('#8bb2da'),
    rimIntensity: 0.62,
    lampIntensity: 1.95,
    exposure: 1.06,
    fogDensity: 0.024,
    envIntensity: 0.4,
  },
  {
    hour: 24,
    skyTop: new THREE.Color('#050c18'),
    skyHorizon: new THREE.Color('#142338'),
    tableTint: new THREE.Color('#323a41'),
    sunColor: new THREE.Color('#9ec0e6'),
    sunIntensity: 0.44,
    hemiSky: new THREE.Color('#3a5574'),
    hemiGround: new THREE.Color('#1a211e'),
    hemiIntensity: 0.54,
    rimColor: new THREE.Color('#7aa4cc'),
    rimIntensity: 0.58,
    lampIntensity: 2.15,
    exposure: 1.06,
    fogDensity: 0.024,
    envIntensity: 0.36,
  },
];

export interface SampledAtmosphere {
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  tableTint: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  lampIntensity: number;
  exposure: number;
  fogDensity: number;
  envIntensity: number;
  isDarkUi: boolean;
}

export function createEmptySampledAtmosphere(): SampledAtmosphere {
  return {
    skyTop: new THREE.Color(),
    skyHorizon: new THREE.Color(),
    tableTint: new THREE.Color(),
    sunColor: new THREE.Color(),
    sunIntensity: 1,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 1,
    rimColor: new THREE.Color(),
    rimIntensity: 0.5,
    lampIntensity: 0,
    exposure: 1.05,
    fogDensity: 0.02,
    envIntensity: 0.85,
    isDarkUi: false,
  };
}

export function sampleTimeOfDay(hour: number, out: SampledAtmosphere): SampledAtmosphere {
  const h = ((hour % 24) + 24) % 24;
  let a = KEYFRAMES[0];
  let b = KEYFRAMES[1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      a = KEYFRAMES[i];
      b = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.hour - a.hour);
  const rawT = (h - a.hour) / span;
  const t = rawT * rawT * (3 - 2 * rawT);

  out.skyTop.copy(a.skyTop).lerp(b.skyTop, t);
  out.skyHorizon.copy(a.skyHorizon).lerp(b.skyHorizon, t);
  out.tableTint.copy(a.tableTint).lerp(b.tableTint, t);
  out.sunColor.copy(a.sunColor).lerp(b.sunColor, t);
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, t);
  out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.rimColor.copy(a.rimColor).lerp(b.rimColor, t);
  out.rimIntensity = THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, t);
  out.lampIntensity = THREE.MathUtils.lerp(a.lampIntensity, b.lampIntensity, t);
  out.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
  out.fogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
  out.envIntensity = THREE.MathUtils.lerp(a.envIntensity, b.envIntensity, t);

  const lum = out.skyHorizon.r * 0.299 + out.skyHorizon.g * 0.587 + out.skyHorizon.b * 0.114;
  out.isDarkUi = lum < 0.48;
  return out;
}

/**
 * Procedural atmospheric sky dome with:
 *  - Horizon-scattered sunrise & sunset glow
 *  - Visible rising/setting Sun disc + corona halo
 *  - Visible rising/setting Moon disc + subtle craters + silver halo
 *  - Twinkling starfield at twilight/night
 *  - Multi-layered drifting procedural clouds tinted dynamically by time & rain
 */
export function createSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSunGlow: { value: number };
    uMoonDir: { value: THREE.Vector3 };
    uMoonGlow: { value: number };
    uTwilight: { value: number };
    uStarStrength: { value: number };
    uCloudCover: { value: number };
    uRainDarken: { value: number };
    uTime: { value: number };
  };
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#76a4c7') },
    uHorizonColor: { value: new THREE.Color('#ece5d8') },
    uSunDir: { value: new THREE.Vector3(-0.6, 0.28, -0.75).normalize() },
    uSunColor: { value: new THREE.Color('#ffefd0') },
    uSunGlow: { value: 0.9 },
    uMoonDir: { value: new THREE.Vector3(0.6, -0.25, -0.75).normalize() },
    uMoonGlow: { value: 0.0 },
    uTwilight: { value: 0.15 },
    uStarStrength: { value: 0.0 },
    uCloudCover: { value: 0.45 },
    uRainDarken: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const geo = new THREE.SphereGeometry(52, 48, 28);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      uniform vec3 uMoonDir;
      uniform float uMoonGlow;
      uniform float uTwilight;
      uniform float uStarStrength;
      uniform float uCloudCover;
      uniform float uRainDarken;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        vec2 q = fract(p * vec2(123.34, 456.21));
        float dt = dot(q, q + vec2(45.32, 45.32));
        q = q + vec2(dt, dt);
        return fract(q.x * q.y);
      }

      float skyNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (vec2(3.0, 3.0) - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float skyFbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        vec2 q = p;
        for (int i = 0; i < 4; i++) {
          v += amp * skyNoise(q);
          q = (rot * q) * 2.04 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return v;
      }

      vec3 skyToneMapSrgb(vec3 col) {
        vec3 c = max(col, vec3(0.0, 0.0, 0.0)) * 1.06;
        vec3 num = c * (2.51 * c + vec3(0.03, 0.03, 0.03));
        vec3 den = c * (2.43 * c + vec3(0.59, 0.59, 0.59)) + vec3(0.14, 0.14, 0.14);
        c = clamp(num / max(den, vec3(0.0001, 0.0001, 0.0001)), vec3(0.0, 0.0, 0.0), vec3(1.0, 1.0, 1.0));
        return pow(max(c, vec3(0.00001, 0.00001, 0.00001)), vec3(0.4545, 0.4545, 0.4545));
      }

      void main() {
        float dirLen = max(length(vWorldDir), 0.0001);
        vec3 dir = vWorldDir / dirLen;
        float elev = dir.y;

        // Clear horizon-to-zenith gradient positioned so rich sky blue/indigo frames the glass dome
        vec3 sky = mix(uHorizonColor, uTopColor, smoothstep(-0.08, 0.34, elev));

        // Soft warm scattering band hugging horizon during sunrise / sunset
        vec3 sunD = normalize(uSunDir);
        vec3 moonD = normalize(uMoonDir);
        float sunCos = max(dot(dir, sunD), 0.0001);
        float moonCos = max(dot(dir, moonD), 0.0001);
        float horizonBand = exp(-abs(elev - 0.01) * 5.2);
        sky += uSunColor * horizonBand * (0.42 * uTwilight + 0.32 * pow(sunCos, 2.4) * uSunGlow);

        // Subtle cool silver mist along the lower horizon during moonrise/night
        float moonBand = exp(-abs(elev - 0.01) * 5.6);
        sky += vec3(0.32, 0.46, 0.72) * (moonBand * 0.2 * uMoonGlow);

        // Twinkling stars visible above the horizon at dusk/night
        if (uStarStrength > 0.01 && elev > -0.04) {
          float safeX = dir.x >= 0.0 ? max(dir.x, 0.0001) : min(dir.x, -0.0001);
          float az = atan(dir.z, safeX);
          vec2 starUv = vec2(az * 24.0, asin(clamp(elev, -1.0, 1.0)) * 24.0);
          vec2 cell = floor(starUv);
          vec2 f = fract(starUv) - vec2(0.5, 0.5);
          float rnd = hash21(cell);
          if (rnd > 0.87) {
            vec2 offset = (vec2(hash21(cell + vec2(13.7, 13.7)), hash21(cell + vec2(7.3, 7.3))) - vec2(0.5, 0.5)) * 0.56;
            float d = length(f - offset);
            float twinkle = 0.65 + 0.35 * sin(uTime * (1.2 + rnd * 2.4) + rnd * 40.0);
            float star = (1.0 - smoothstep(0.0, 0.16, d)) * twinkle;
            float horizonFade = smoothstep(-0.04, 0.12, elev);
            sky += vec3(0.92, 0.96, 1.0) * (1.15 * star * uStarStrength * horizonFade * (1.0 - uRainDarken * 0.78));
          }
        }

        // Visible rising/setting Sun disc + luminous atmospheric corona
        if (sunD.y > -0.16 && elev > -0.12) {
          float horizonMask = smoothstep(-0.12, 0.01, elev);
          float disc = smoothstep(0.9958, 0.9982, dot(dir, sunD));
          float corona = pow(sunCos, 12.0) * 0.42 + pow(sunCos, 110.0) * 0.95;
          vec3 discCol = mix(uSunColor, vec3(1.0, 0.98, 0.92), 0.72) * 2.2;
          float sunVis = uSunGlow * (1.0 - uRainDarken * 0.55) * horizonMask;
          sky += uSunColor * (corona * sunVis);
          sky = mix(sky, discCol, disc * clamp(sunVis * 1.4, 0.0, 1.0));
        }

        // Visible rising/setting Moon disc + subtle craters + silver halo
        if (moonD.y > -0.14 && elev > -0.10) {
          float horizonMask = smoothstep(-0.10, 0.01, elev);
          float md = dot(dir, moonD);
          float moonDisc = smoothstep(0.9962, 0.9978, md);
          float moonHalo = pow(moonCos, 18.0) * 0.24 + pow(moonCos, 140.0) * 0.55;
          float crater = skyNoise(dir.xy * 78.0 + vec2(dir.z * 28.0, dir.z * 28.0));
          vec3 moonCol = mix(vec3(0.68, 0.76, 0.88), vec3(0.98, 0.99, 1.0), 0.46 + crater * 0.46) * 1.55;
          float moonVis = uMoonGlow * (1.0 - uRainDarken * 0.65) * horizonMask;
          sky += vec3(0.58, 0.72, 0.94) * (moonHalo * moonVis);
          sky = mix(sky, moonCol, moonDisc * clamp(moonVis * 1.4, 0.0, 1.0));
        }

        // Layered drifting billowing procedural clouds framed cleanly right behind the terrarium
        if (elev > -0.09) {
          float cloudPlane = max(elev + 0.26, 0.19);
          vec2 cloudUv = dir.xz / cloudPlane;
          float c1 = skyFbm(cloudUv * 0.88 + vec2(uTime * 0.022, uTime * 0.009));
          float c2 = skyFbm(cloudUv * 1.85 - vec2(uTime * 0.015, -uTime * 0.011));
          float density = c1 * 0.64 + c2 * 0.36;
          float thresh = mix(0.56, 0.33, clamp(uCloudCover, 0.0, 1.0));
          float cloudAlpha = smoothstep(thresh, thresh + 0.22, density);
          float horizFade = smoothstep(-0.09, 0.06, elev);
          cloudAlpha *= horizFade * (0.72 + uCloudCover * 0.24);

          vec3 cloudShadow = mix(uTopColor * 0.58, vec3(0.16, 0.21, 0.28), 0.32 + uRainDarken * 0.5);
          vec3 cloudLit = mix(vec3(0.98, 0.98, 0.96), uSunColor * 1.15, clamp(0.24 + uTwilight * 0.76, 0.0, 1.0));
          if (uStarStrength > 0.25) {
            cloudLit = mix(cloudLit, vec3(0.42, 0.54, 0.72), clamp(uStarStrength, 0.0, 1.0));
          }
          float rimLight = clamp(pow(sunCos, 3.0) * uSunGlow + pow(moonCos, 3.0) * uMoonGlow * 0.65, 0.0, 1.0);
          float litMix = smoothstep(thresh, thresh + 0.34, density) * 0.56 + 0.24 + rimLight * 0.42;
          vec3 cloudCol = mix(cloudShadow, cloudLit, clamp(litMix, 0.0, 1.0));
          cloudCol *= (1.0 - uRainDarken * 0.28);

          // Keep a subtle solar/lunar peek glowing through drifting clouds
          float sunPeek = pow(sunCos, 36.0) * uSunGlow * (1.0 - uRainDarken * 0.65);
          float moonPeek = pow(moonCos, 42.0) * uMoonGlow * (1.0 - uRainDarken * 0.7);
          float finalCloudAlpha = clamp(cloudAlpha * (1.0 - sunPeek * 0.42 - moonPeek * 0.35), 0.0, 0.92);
          sky = mix(sky, cloudCol, finalCloudAlpha);
        }

        // Gently blend far lower nadir softly into horizon color
        sky = mix(uHorizonColor * 0.78, sky, smoothstep(-0.42, -0.05, elev));

        gl_FragColor = vec4(skyToneMapSrgb(sky), 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

interface MistParticle {
  sprite: THREE.Sprite;
  baseRadius: number;
  baseAngle: number;
  baseY: number;
  speed: number;
  bobSpeed: number;
  bobAmp: number;
  baseScale: number;
  phase: number;
  baseOpacity: number;
}

/** Soft layered drifting mist curling around the ferns and driftwood inside the dome. */
export class MistSystem {
  public readonly group = new THREE.Group();
  private particles: MistParticle[] = [];
  private materialBase: THREE.SpriteMaterial;
  private disposed = false;

  constructor(textures: ProceduralTextureSet) {
    const rand = createSeededRandom(501);
    this.materialBase = new THREE.SpriteMaterial({
      map: textures.mistPuff,
      color: 0xeef5f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const count = 26;
    for (let i = 0; i < count; i++) {
      const mat = this.materialBase.clone();
      const sprite = new THREE.Sprite(mat);
      const isLow = i < 16;
      const baseRadius = (isLow ? 0.25 : 0.18) + rand() * (VESSEL.innerRadius * (isLow ? 0.65 : 0.56));
      const baseAngle = rand() * Math.PI * 2;
      const baseY = isLow
        ? VESSEL.soilBaseY + 0.34 + rand() * 0.72
        : VESSEL.soilBaseY + 1.05 + rand() * 1.15;
      const baseScale = isLow ? 1.5 + rand() * 1.05 : 1.75 + rand() * 1.15;
      sprite.scale.set(baseScale * 1.35, baseScale * 0.78, 1);
      sprite.renderOrder = 6;
      this.group.add(sprite);

      this.particles.push({
        sprite,
        baseRadius,
        baseAngle,
        baseY,
        speed: (0.045 + rand() * 0.065) * (rand() > 0.5 ? 1 : -1),
        bobSpeed: 0.25 + rand() * 0.35,
        bobAmp: 0.06 + rand() * 0.1,
        baseScale,
        phase: rand() * Math.PI * 2,
        baseOpacity: 0.24 + rand() * 0.22,
      });
    }
  }

  public update(elapsed: number, mistAmount: number, sunColor: THREE.Color, skyHorizon: THREE.Color): void {
    if (this.disposed) return;
    const active = mistAmount > 0.005;
    this.group.visible = active;
    if (!active) return;

    // Tint mist subtly between horizon sky and warm key sun
    _tmpColor.copy(skyHorizon).lerp(sunColor, 0.38).lerp(_white, 0.35);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const angle = p.baseAngle + elapsed * p.speed;
      const r = p.baseRadius + Math.sin(elapsed * 0.22 + p.phase) * 0.18;
      p.sprite.position.set(
        Math.cos(angle) * r,
        p.baseY + Math.sin(elapsed * p.bobSpeed + p.phase) * p.bobAmp,
        Math.sin(angle) * r,
      );
      const pulse = 0.92 + Math.sin(elapsed * 0.31 + p.phase) * 0.08;
      const sc = p.baseScale * (0.82 + mistAmount * 0.32) * pulse;
      p.sprite.scale.set(sc * 1.42, sc * 0.72, 1);

      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.copy(_tmpColor);
      mat.opacity = p.baseOpacity * Math.pow(mistAmount, 0.85) * (0.72 + Math.sin(elapsed * 0.4 + p.phase) * 0.28);
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const p of this.particles) {
      p.sprite.material.dispose();
    }
    this.materialBase.dispose();
  }
}

interface RainDropData {
  x: number;
  y: number;
  z: number;
  speed: number;
  length: number;
  groundY: number;
  phase: number;
}

interface SplashData {
  active: boolean;
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  maxScale: number;
}

interface GlassBeadData {
  angle: number;
  y: number;
  speed: number;
  size: number;
  wobblePhase: number;
  pauseTimer: number;
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _white = new THREE.Color(0xffffff);

/**
 * Gentle microclimate rain system:
 *  - Falling translucent streaks inside the cloche
 *  - Subtle expanding ripple/splash rings on soil & moss
 *  - Slowly sliding water droplets clinging to the inner curved glass wall
 */
export class RainSystem {
  public readonly group = new THREE.Group();
  private drops: RainDropData[] = [];
  private splashes: SplashData[] = [];
  private beads: GlassBeadData[] = [];
  private dropMesh: THREE.InstancedMesh;
  private splashMesh: THREE.InstancedMesh;
  private beadMesh: THREE.InstancedMesh;
  private dropMat: THREE.MeshBasicMaterial;
  private splashMat: THREE.MeshBasicMaterial;
  private beadMat: THREE.MeshPhysicalMaterial;
  private splashCursor = 0;

  constructor(isSoftwareGl: boolean) {
    const rand = createSeededRandom(733);
    const dropCount = 240;
    const splashCount = 48;
    const beadCount = 96;

    // 1. Falling streaks evenly spread across the entire circular terrarium disk
    const dropGeo = new THREE.CylinderGeometry(0.0045, 0.011, 1, 5, 1, true);
    this.dropMat = new THREE.MeshBasicMaterial({
      color: 0xdff0ee,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.dropMesh = new THREE.InstancedMesh(dropGeo, this.dropMat, dropCount);
    this.dropMesh.frustumCulled = false;
    this.dropMesh.renderOrder = 7;

    // Golden-angle seeding ensures even partial/low rain percentages span the entire dome
    const goldenAngle = 2.399963229728653;
    const maxR = VESSEL.innerRadius - 0.14;
    for (let i = 0; i < dropCount; i++) {
      const a = i * goldenAngle + (rand() - 0.5) * 0.35;
      const r = Math.sqrt(((i * 0.61803398875) % 1) * 0.96 + 0.02) * maxR;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const gY = groundHeightAt(x, z);
      const maxY = domeHeightAtRadius(r) - 0.16;
      this.drops.push({
        x,
        y: gY + rand() * Math.max(0.5, maxY - gY),
        z,
        speed: 2.9 + rand() * 2.0,
        length: 0.16 + rand() * 0.24,
        groundY: gY,
        phase: rand() * Math.PI * 2,
      });
    }
    this.group.add(this.dropMesh);

    // 2. Micro-splashes / dew ripples
    const splashGeo = new THREE.RingGeometry(0.55, 1.0, 14);
    splashGeo.rotateX(-Math.PI / 2);
    this.splashMat = new THREE.MeshBasicMaterial({
      color: 0xe6f4f0,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.splashMesh = new THREE.InstancedMesh(splashGeo, this.splashMat, splashCount);
    this.splashMesh.frustumCulled = false;
    this.splashMesh.renderOrder = 5;
    for (let i = 0; i < splashCount; i++) {
      this.splashes.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        age: 0,
        life: 0.42,
        maxScale: 0.11,
      });
      _mat4.makeScale(0, 0, 0);
      this.splashMesh.setMatrixAt(i, _mat4);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.splashMesh);

    // 3. Sliding water beads clinging to the inner glass wall
    const beadGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 6 : 8, isSoftwareGl ? 5 : 6);
    beadGeo.scale(0.85, 1.28, 0.52);
    this.beadMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f4f2,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.beadMesh = new THREE.InstancedMesh(beadGeo, this.beadMat, beadCount);
    this.beadMesh.frustumCulled = false;
    this.beadMesh.renderOrder = 11;

    for (let i = 0; i < beadCount; i++) {
      this.beads.push({
        angle: rand() * Math.PI * 2,
        y: VESSEL.soilBaseY + 0.05 + rand() * (VESSEL.cylinderTopY - VESSEL.soilBaseY - 0.1),
        speed: 0.05 + rand() * 0.22,
        size: 0.016 + rand() * 0.022,
        wobblePhase: rand() * Math.PI * 2,
        pauseTimer: rand() * 2.5,
      });
    }
    this.group.add(this.beadMesh);
  }

  public update(dt: number, elapsed: number, rainAmount: number, mistAmount: number, isDark: boolean): void {
    const rainActive = rainAmount > 0.005;
    const beadsAmount = Math.min(1, rainAmount * 0.9 + mistAmount * 0.48);
    const beadsActive = beadsAmount > 0.04;

    this.dropMesh.visible = rainActive;
    this.splashMesh.visible = rainActive;
    this.beadMesh.visible = beadsActive;

    this.dropMat.color.setHex(isDark ? 0xaec8d8 : 0xe4f1ef);
    this.dropMat.opacity = (isDark ? 0.34 : 0.42) * Math.min(1, 0.4 + rainAmount * 0.6);
    this.splashMat.opacity = (isDark ? 0.26 : 0.36) * rainAmount;
    this.beadMat.opacity = 0.2 + beadsAmount * 0.48;

    // Update falling drops across the entire circular interior
    if (rainActive) {
      const activeCount = Math.max(24, Math.floor(this.drops.length * Math.pow(rainAmount, 0.8)));
      const windX = 0.06 * rainAmount;
      const maxR = VESSEL.innerRadius - 0.16;

      for (let i = 0; i < this.drops.length; i++) {
        if (i >= activeCount) {
          _mat4.makeScale(0, 0, 0);
          this.dropMesh.setMatrixAt(i, _mat4);
          continue;
        }
        const d = this.drops[i];
        d.y -= d.speed * (0.72 + rainAmount * 0.55) * dt;
        d.x += windX * dt;

        const curR = Math.hypot(d.x, d.z);
        const hitGround = d.y <= d.groundY + 0.04;
        const leftDome = curR > maxR;

        if (hitGround || leftDome) {
          // Spawn subtle splash ring only when hitting the soil/foliage bed
          if (hitGround && curR <= maxR) {
            const sp = this.splashes[this.splashCursor];
            this.splashCursor = (this.splashCursor + 1) % this.splashes.length;
            sp.active = true;
            sp.x = d.x;
            sp.y = d.groundY + 0.025;
            sp.z = d.z;
            sp.age = 0;
            sp.life = 0.36 + (d.phase % 0.2);
            sp.maxScale = 0.06 + rainAmount * 0.085;
          }

          // Uniformly respawn anywhere inside the circular glass dome (prevents clumping!)
          const na = Math.random() * Math.PI * 2;
          const nr = Math.sqrt(Math.random()) * maxR;
          d.x = Math.cos(na) * nr;
          d.z = Math.sin(na) * nr;
          d.groundY = groundHeightAt(d.x, d.z);
          d.y = domeHeightAtRadius(nr) - 0.14 - Math.random() * 0.45;
        }

        _pos.set(d.x, d.y, d.z);
        _euler.set(0, 0, -0.025 * rainAmount);
        _quat.setFromEuler(_euler);
        _scale.set(0.65 + rainAmount * 0.5, d.length * (0.82 + rainAmount * 0.5), 0.65 + rainAmount * 0.5);
        _mat4.compose(_pos, _quat, _scale);
        this.dropMesh.setMatrixAt(i, _mat4);
      }
      this.dropMesh.instanceMatrix.needsUpdate = true;

      // Update splashes
      for (let i = 0; i < this.splashes.length; i++) {
        const sp = this.splashes[i];
        if (!sp.active) {
          _mat4.makeScale(0, 0, 0);
          this.splashMesh.setMatrixAt(i, _mat4);
          continue;
        }
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.active = false;
          _mat4.makeScale(0, 0, 0);
          this.splashMesh.setMatrixAt(i, _mat4);
          continue;
        }
        const t = sp.age / sp.life;
        const rad = sp.maxScale * (0.25 + t * 0.95) * (1 - t * 0.25);
        _pos.set(sp.x, sp.y, sp.z);
        _quat.identity();
        _scale.set(rad, 1, rad);
        _mat4.compose(_pos, _quat, _scale);
        this.splashMesh.setMatrixAt(i, _mat4);
      }
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }

    // Update sliding glass droplets
    if (beadsActive) {
      const visibleBeads = Math.floor(this.beads.length * beadsAmount);
      const radius = VESSEL.outerRadius - 0.015;
      for (let i = 0; i < this.beads.length; i++) {
        if (i >= visibleBeads) {
          _mat4.makeScale(0, 0, 0);
          this.beadMesh.setMatrixAt(i, _mat4);
          continue;
        }
        const b = this.beads[i];
        if (b.pauseTimer > 0) {
          b.pauseTimer -= dt * (0.5 + rainAmount * 1.4);
        } else {
          const slide = b.speed * (0.25 + rainAmount * 1.65);
          b.y -= slide * dt;
          if (b.y < VESSEL.soilBaseY - 0.08) {
            b.y = VESSEL.cylinderTopY + 0.02;
            b.pauseTimer = 0.6 + Math.random() * 2.2;
          }
        }
        const wobble = Math.sin(elapsed * 1.2 + b.wobblePhase) * 0.004 * (rainAmount > 0.1 ? 1 : 0);
        const ang = b.angle + wobble;
        _pos.set(Math.cos(ang) * radius, b.y, Math.sin(ang) * radius);
        _euler.set(0, -ang + Math.PI / 2, 0);
        _quat.setFromEuler(_euler);
        const s = b.size * (0.75 + beadsAmount * 0.35);
        _scale.set(s, s * (1 + rainAmount * 0.35), s);
        _mat4.compose(_pos, _quat, _scale);
        this.beadMesh.setMatrixAt(i, _mat4);
      }
      this.beadMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.dropMesh.geometry.dispose();
    this.dropMat.dispose();
    this.splashMesh.geometry.dispose();
    this.splashMat.dispose();
    this.beadMesh.geometry.dispose();
    this.beadMat.dispose();
  }
}

/** Approximate inner glass ceiling height at radial distance r. */
function domeHeightAtRadius(r: number): number {
  const norm = Math.min(1, r / VESSEL.innerRadius);
  const arch = Math.sqrt(Math.max(0, 1 - norm * norm * 0.92));
  return VESSEL.cylinderTopY + arch * (VESSEL.domeTopY - VESSEL.cylinderTopY);
}

interface FireflyData {
  baseAngle: number;
  baseRadius: number;
  baseY: number;
  speed: number;
  bobSpeed: number;
  bobAmp: number;
  phase: number;
  size: number;
}

/**
 * Floating golden sunlit motes / twilight fireflies inside the glass dome.
 * Uses a single InstancedMesh with zero per-frame allocations.
 */
export class FireflySystem {
  public readonly group = new THREE.Group();
  private flies: FireflyData[] = [];
  private mesh: THREE.InstancedMesh;
  private mat: THREE.MeshBasicMaterial;

  constructor() {
    const rand = createSeededRandom(929);
    const count = 42;
    const geo = new THREE.SphereGeometry(1, 6, 5);
    this.mat = new THREE.MeshBasicMaterial({
      color: 0xffe494,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, count);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;

    for (let i = 0; i < count; i++) {
      this.flies.push({
        baseAngle: rand() * Math.PI * 2,
        baseRadius: 0.25 + Math.sqrt(rand()) * (VESSEL.innerRadius - 0.55),
        baseY: VESSEL.soilBaseY + 0.35 + rand() * 2.15,
        speed: (0.1 + rand() * 0.16) * (rand() > 0.5 ? 1 : -1),
        bobSpeed: 0.55 + rand() * 0.85,
        bobAmp: 0.12 + rand() * 0.18,
        phase: rand() * Math.PI * 2,
        size: 0.015 + rand() * 0.016,
      });
    }
    this.group.add(this.mesh);
  }

  public update(elapsed: number, intensity: number, isDark: boolean): void {
    const active = intensity > 0.01;
    this.group.visible = active;
    if (!active) return;

    this.mat.color.setHex(isDark ? 0xffd978 : 0xfff3c8);
    this.mat.opacity = (isDark ? 0.92 : 0.58) * intensity;

    const visibleCount = Math.max(4, Math.floor(this.flies.length * intensity));
    for (let i = 0; i < this.flies.length; i++) {
      if (i >= visibleCount) {
        _mat4.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _mat4);
        continue;
      }
      const f = this.flies[i];
      const ang = f.baseAngle + elapsed * f.speed;
      const rad = f.baseRadius + Math.sin(elapsed * 0.45 + f.phase) * 0.22;
      const y = f.baseY + Math.sin(elapsed * f.bobSpeed + f.phase) * f.bobAmp;
      const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.1 + f.phase * 1.9), 2);
      const s = f.size * (0.65 + twinkle * 0.95) * (isDark ? 1.25 : 0.9);
      _pos.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      _quat.identity();
      _scale.set(s, s, s);
      _mat4.compose(_pos, _quat, _scale);
      this.mesh.setMatrixAt(i, _mat4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

/**
 * Delicate feathered sunbeam light shafts slanting gently through mist inside the glass dome.
 */
export class SunbeamSystem {
  public readonly group = new THREE.Group();
  private mat: THREE.ShaderMaterial;
  private geo: THREE.PlaneGeometry;

  constructor() {
    this.geo = new THREE.PlaneGeometry(2.6, 3.6);
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color('#fff0c8') },
        uOpacity: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edgeX = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
          edgeX = pow(max(edgeX, 0.0001), 2.2);
          float streak = 0.65 + 0.35 * sin(vUv.x * 19.0 + 0.8) * sin(vUv.x * 7.0);
          float fadeY = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.15, 1.0, vUv.y));
          float alpha = edgeX * streak * fadeY * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });

    const configs = [
      { x: -0.35, y: 2.55, z: -0.25, ry: 0.15, scale: 1.0 },
      { x: 0.35, y: 2.48, z: 0.12, ry: -0.35, scale: 0.88 },
    ];
    for (const c of configs) {
      const m = new THREE.Mesh(this.geo, this.mat);
      m.position.set(c.x, c.y, c.z);
      m.rotation.y = c.ry;
      m.scale.setScalar(c.scale);
      m.renderOrder = 6;
      this.group.add(m);
    }
  }

  public update(sunDir: THREE.Vector3, sunColor: THREE.Color, mistAmount: number, rainAmount: number, dayStrength: number): void {
    const beamOpacity = Math.max(0, (0.04 + mistAmount * 0.14) * dayStrength * (1 - rainAmount * 0.58));
    this.group.visible = beamOpacity > 0.004;
    if (!this.group.visible) return;
    this.mat.uniforms.uColor.value.copy(sunColor);
    this.mat.uniforms.uOpacity.value = beamOpacity;
    // Tilt shafts gently to follow sun angle across the sky
    const tiltZ = THREE.MathUtils.clamp(-sunDir.x * 0.58, -0.55, 0.55);
    this.group.rotation.z = tiltZ;
  }

  public dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}


