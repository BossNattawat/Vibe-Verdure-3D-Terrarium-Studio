import * as THREE from 'three';
import { createSeededRandom } from '../types/terrarium';

export interface ProceduralTextureSet {
  walnutAlbedo: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  soilAlbedo: THREE.CanvasTexture;
  soilBump: THREE.CanvasTexture;
  mossAlbedo: THREE.CanvasTexture;
  mossBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  slateAlbedo: THREE.CanvasTexture;
  slateBump: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  tableAlbedo: THREE.CanvasTexture;
  tableBump: THREE.CanvasTexture;
  gravelSideAlbedo: THREE.CanvasTexture;
  gravelSideBump: THREE.CanvasTexture;
  mistPuff: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  condensationAlpha: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  wrap = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Turned Walnut Woodgrain (plinth)
  const [walnutC, wCtx] = makeCanvas(512, 512);
  const [walnutBC, wbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(11);
    wCtx.fillStyle = '#473123';
    wCtx.fillRect(0, 0, 512, 512);
    wbCtx.fillStyle = '#808080';
    wbCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.14 + 1.2) * 0.3 + Math.sin(y * 0.31) * 0.2;
      const shade = Math.floor(wave * 18);
      const r = 72 + shade + Math.floor((rand() - 0.5) * 8);
      const g = 49 + Math.floor(shade * 0.72) + Math.floor((rand() - 0.5) * 6);
      const b = 34 + Math.floor(shade * 0.52) + Math.floor((rand() - 0.5) * 5);
      wCtx.fillStyle = `rgb(${r},${g},${b})`;
      wCtx.fillRect(0, y, 512, 1);

      const bv = Math.max(0, Math.min(255, 128 + shade * 2));
      wbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      wbCtx.fillRect(0, y, 512, 1);
    }
    // Fine dark pores along grain
    for (let i = 0; i < 650; i++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const len = 18 + rand() * 58;
      wCtx.strokeStyle = rand() > 0.35 ? 'rgba(28, 17, 11, 0.28)' : 'rgba(118, 86, 61, 0.22)';
      wCtx.lineWidth = 0.6 + rand() * 1.1;
      wCtx.beginPath();
      wCtx.moveTo(px, py);
      wCtx.lineTo(px + len, py + (rand() - 0.5) * 3);
      wCtx.stroke();
    }
  }
  const walnutAlbedo = finalizeTexture(walnutC, true, aniso, 2, 1);
  const walnutBump = finalizeTexture(walnutBC, false, aniso, 2, 1);

  // 2. Rich Forest Humus Soil
  const [soilC, sCtx] = makeCanvas(512, 512);
  const [soilBC, sbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(23);
    sCtx.fillStyle = '#2d2219';
    sCtx.fillRect(0, 0, 512, 512);
    sbCtx.fillStyle = '#707070';
    sbCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 0.8 + rand() * 4.2;
      const pick = rand();
      if (pick < 0.12) {
        // Tiny organic bark/perlite fleck
        sCtx.fillStyle = pick < 0.03 ? 'rgba(162, 146, 124, 0.48)' : 'rgba(89, 64, 44, 0.65)';
        sbCtx.fillStyle = 'rgba(215, 215, 215, 0.5)';
      } else if (pick < 0.26) {
        // Faint mossy humus tint
        sCtx.fillStyle = 'rgba(51, 61, 35, 0.48)';
        sbCtx.fillStyle = 'rgba(155, 155, 155, 0.4)';
      } else if (pick < 0.62) {
        sCtx.fillStyle = 'rgba(34, 25, 18, 0.55)';
        sbCtx.fillStyle = 'rgba(65, 65, 65, 0.45)';
      } else {
        sCtx.fillStyle = 'rgba(59, 43, 30, 0.45)';
        sbCtx.fillStyle = 'rgba(148, 148, 148, 0.4)';
      }
      sCtx.beginPath();
      sCtx.arc(x, y, rad, 0, Math.PI * 2);
      sCtx.fill();
      sbCtx.beginPath();
      sbCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
      sbCtx.fill();
    }
  }
  const soilAlbedo = finalizeTexture(soilC, true, aniso, 2.5, 2.5);
  const soilBump = finalizeTexture(soilBC, false, aniso, 2.5, 2.5);

  // 3. Plush Velvet Pillow Moss
  const [mossC, mCtx] = makeCanvas(512, 512);
  const [mossBC, mbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(37);
    mCtx.fillStyle = '#3b6127';
    mCtx.fillRect(0, 0, 512, 512);
    mbCtx.fillStyle = '#606060';
    mbCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 0.7 + rand() * 2.8;
      const v = rand();
      if (v < 0.28) {
        mCtx.fillStyle = 'rgba(40, 68, 25, 0.58)';
        mbCtx.fillStyle = 'rgba(55, 55, 55, 0.55)';
      } else if (v < 0.68) {
        mCtx.fillStyle = 'rgba(78, 118, 43, 0.58)';
        mbCtx.fillStyle = 'rgba(145, 145, 145, 0.5)';
      } else if (v < 0.92) {
        mCtx.fillStyle = 'rgba(116, 152, 58, 0.54)';
        mbCtx.fillStyle = 'rgba(208, 208, 208, 0.55)';
      } else {
        mCtx.fillStyle = 'rgba(148, 174, 72, 0.45)';
        mbCtx.fillStyle = 'rgba(242, 242, 242, 0.55)';
      }
      mCtx.beginPath();
      mCtx.arc(x, y, rad, 0, Math.PI * 2);
      mCtx.fill();
      mbCtx.beginPath();
      mbCtx.arc(x, y, rad * 0.82, 0, Math.PI * 2);
      mbCtx.fill();
    }
  }
  const mossAlbedo = finalizeTexture(mossC, true, aniso, 2, 2);
  const mossBump = finalizeTexture(mossBC, false, aniso, 2, 2);

  // 4. River Granite Stone
  const [stoneC, stCtx] = makeCanvas(512, 512);
  const [stoneBC, stbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(53);
    stCtx.fillStyle = '#6c6f6a';
    stCtx.fillRect(0, 0, 512, 512);
    stbCtx.fillStyle = '#808080';
    stbCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 1 + rand() * 6.5;
      const tone = 82 + Math.floor(rand() * 56);
      const mossTint = rand() < 0.08 ? 10 : 0;
      stCtx.fillStyle = `rgba(${tone - mossTint},${tone + 2},${tone - 4 - mossTint},0.34)`;
      stCtx.beginPath();
      stCtx.arc(x, y, rad, 0, Math.PI * 2);
      stCtx.fill();
      const bTone = 80 + Math.floor(rand() * 105);
      stbCtx.fillStyle = `rgba(${bTone},${bTone},${bTone},0.3)`;
      stbCtx.beginPath();
      stbCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      stbCtx.fill();
    }
    // Delicate quartz mineral veins
    for (let v = 0; v < 9; v++) {
      let x = rand() * 512;
      let y = rand() * 512;
      stCtx.strokeStyle = 'rgba(186, 188, 180, 0.28)';
      stCtx.lineWidth = 0.8 + rand() * 1.4;
      stCtx.beginPath();
      stCtx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += (rand() - 0.35) * 42;
        y += (rand() - 0.5) * 32;
        stCtx.lineTo(x, y);
      }
      stCtx.stroke();
    }
  }
  const stoneAlbedo = finalizeTexture(stoneC, true, aniso, 1.5, 1.5);
  const stoneBump = finalizeTexture(stoneBC, false, aniso, 1.5, 1.5);

  // 5. Layered Dark Slate
  const [slateC, slCtx] = makeCanvas(512, 512);
  const [slateBC, slbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(61);
    slCtx.fillStyle = '#484d4b';
    slCtx.fillRect(0, 0, 512, 512);
    slbCtx.fillStyle = '#7a7a7a';
    slbCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const band = Math.sin(y * 0.08) * 14 + Math.sin(y * 0.27) * 8 + (rand() - 0.5) * 16;
      const c = Math.max(42, Math.min(118, Math.floor(74 + band)));
      slCtx.fillStyle = `rgb(${c - 2},${c + 2},${c})`;
      slCtx.fillRect(0, y, 512, 2);
      const b = Math.max(25, Math.min(230, Math.floor(128 + band * 3.1)));
      slbCtx.fillStyle = `rgb(${b},${b},${b})`;
      slbCtx.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 2400; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 10 + rand() * 44;
      slCtx.fillStyle = rand() > 0.5 ? 'rgba(98,108,96,0.16)' : 'rgba(32,36,35,0.22)';
      slCtx.fillRect(x, y, w, 2);
    }
  }
  const slateAlbedo = finalizeTexture(slateC, true, aniso, 1.5, 1.5);
  const slateBump = finalizeTexture(slateBC, false, aniso, 1.5, 1.5);

  // 6. Weathered Driftwood / Bogwood Bark
  const [woodC, wdCtx] = makeCanvas(512, 512);
  const [woodBC, wdbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(79);
    wdCtx.fillStyle = '#5a4636';
    wdCtx.fillRect(0, 0, 512, 512);
    wdbCtx.fillStyle = '#707070';
    wdbCtx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x++) {
      const furrow = Math.sin(x * 0.19) * 14 + Math.sin(x * 0.52 + 0.8) * 9 + Math.cos(x * 0.07) * 11;
      const r = Math.max(38, Math.min(148, Math.floor(92 + furrow)));
      const g = Math.max(30, Math.min(126, Math.floor(72 + furrow * 0.84)));
      const b = Math.max(24, Math.min(106, Math.floor(56 + furrow * 0.72)));
      wdCtx.fillStyle = `rgb(${r},${g},${b})`;
      wdCtx.fillRect(x, 0, 1, 512);
      const bv = Math.max(20, Math.min(240, Math.floor(128 + furrow * 3.4)));
      wdbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      wdbCtx.fillRect(x, 0, 1, 512);
    }
    // Deep lengthwise striations & bleached sun-washed ridges
    for (let i = 0; i < 950; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 36 + rand() * 140;
      const light = rand() > 0.62;
      wdCtx.strokeStyle = light ? 'rgba(164, 146, 126, 0.22)' : 'rgba(34, 24, 16, 0.34)';
      wdCtx.lineWidth = 0.8 + rand() * 1.6;
      wdCtx.beginPath();
      wdCtx.moveTo(x, y);
      wdCtx.bezierCurveTo(
        x + (rand() - 0.5) * 8,
        y + len * 0.33,
        x + (rand() - 0.5) * 8,
        y + len * 0.66,
        x + (rand() - 0.5) * 6,
        y + len,
      );
      wdCtx.stroke();
    }
  }
  const woodAlbedo = finalizeTexture(woodC, true, aniso, 1, 2);
  const woodBump = finalizeTexture(woodBC, false, aniso, 1, 2);

  // 7. Matte Travertine / Honed Limestone Studio Table
  const [tableC, tCtx] = makeCanvas(512, 512);
  const [tableBC, tbCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(97);
    tCtx.fillStyle = '#ddd8cf';
    tCtx.fillRect(0, 0, 512, 512);
    tbCtx.fillStyle = '#888888';
    tbCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 0.8 + rand() * 5.2;
      const d = Math.floor((rand() - 0.5) * 16);
      tCtx.fillStyle = `rgba(${218 + d},${213 + d},${204 + d},0.35)`;
      tCtx.beginPath();
      tCtx.arc(x, y, rad, 0, Math.PI * 2);
      tCtx.fill();
      const b = 128 + d * 2;
      tbCtx.fillStyle = `rgba(${b},${b},${b},0.22)`;
      tbCtx.beginPath();
      tbCtx.arc(x, y, rad, 0, Math.PI * 2);
      tbCtx.fill();
    }
    // Delicate travertine horizontal pores
    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 14 + rand() * 64;
      tCtx.fillStyle = 'rgba(180, 173, 162, 0.22)';
      tCtx.fillRect(x, y, w, 1 + rand() * 1.4);
      tbCtx.fillStyle = 'rgba(92, 92, 92, 0.25)';
      tbCtx.fillRect(x, y, w, 1.4);
    }
  }
  const tableAlbedo = finalizeTexture(tableC, true, aniso, 5, 5);
  const tableBump = finalizeTexture(tableBC, false, aniso, 5, 5);

  // 8. Cross-section gravel band (visible through lower glass edge)
  const [gravelC, gCtx] = makeCanvas(512, 256);
  const [gravelBC, gbCtx] = makeCanvas(512, 256);
  {
    const rand = createSeededRandom(113);
    gCtx.fillStyle = '#332b24';
    gCtx.fillRect(0, 0, 512, 256);
    gbCtx.fillStyle = '#363636';
    gbCtx.fillRect(0, 0, 512, 256);
    const tones = ['#928879', '#7d7263', '#a69c8b', '#696054', '#867867', '#5a534a'];
    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 256;
      const rx = 5 + rand() * 9;
      const ry = 4 + rand() * 7;
      const rot = rand() * Math.PI;
      const col = tones[Math.floor(rand() * tones.length)];
      gCtx.save();
      gCtx.translate(x, y);
      gCtx.rotate(rot);
      gCtx.fillStyle = col;
      gCtx.beginPath();
      gCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      gCtx.fill();
      // Subtle highlight
      gCtx.fillStyle = 'rgba(255,250,240,0.16)';
      gCtx.beginPath();
      gCtx.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
      gCtx.fill();
      gCtx.restore();

      gbCtx.save();
      gbCtx.translate(x, y);
      gbCtx.rotate(rot);
      gbCtx.fillStyle = `rgb(${165 + Math.floor(rand() * 65)},${165 + Math.floor(rand() * 65)},${165 + Math.floor(rand() * 65)})`;
      gbCtx.beginPath();
      gbCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      gbCtx.fill();
      gbCtx.restore();
    }
  }
  const gravelSideAlbedo = finalizeTexture(gravelC, true, aniso, 4, 1);
  const gravelSideBump = finalizeTexture(gravelBC, false, aniso, 4, 1);

  // 9. Soft volumetric-style mist puff texture
  const [mistC, miCtx] = makeCanvas(256, 256);
  {
    const rand = createSeededRandom(131);
    miCtx.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 10; i++) {
      const cx = 128 + (rand() - 0.5) * 64;
      const cy = 128 + (rand() - 0.5) * 52;
      const rad = 52 + rand() * 54;
      const grad = miCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      grad.addColorStop(0.45, 'rgba(244, 249, 247, 0.11)');
      grad.addColorStop(1, 'rgba(240, 246, 244, 0)');
      miCtx.fillStyle = grad;
      miCtx.beginPath();
      miCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      miCtx.fill();
    }
  }
  const mistPuff = finalizeTexture(mistC, true, 2, 1, 1, false);

  // 10. Soft radial contact shadow under the walnut plinth
  const [shadowC, shCtx] = makeCanvas(256, 256);
  {
    const grad = shCtx.createRadialGradient(128, 128, 42, 128, 128, 124);
    grad.addColorStop(0, 'rgba(18, 22, 18, 0.72)');
    grad.addColorStop(0.56, 'rgba(18, 22, 18, 0.44)');
    grad.addColorStop(0.78, 'rgba(18, 22, 18, 0.14)');
    grad.addColorStop(1, 'rgba(18, 22, 18, 0)');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, 0, 256, 256);
  }
  const contactShadow = finalizeTexture(shadowC, true, 2, 1, 1, false);

  // 11. Subtle glass condensation fog + beaded micro-droplets
  const [condC, coCtx] = makeCanvas(512, 512);
  {
    const rand = createSeededRandom(149);
    coCtx.fillStyle = '#000000';
    coCtx.fillRect(0, 0, 512, 512);
    // Soft vertical humidity bands near lower half & shoulder curve
    const grad = coCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.68, 'rgba(255,255,255,0.18)');
    grad.addColorStop(0.86, 'rgba(255,255,255,0.42)');
    grad.addColorStop(1, 'rgba(255,255,255,0.12)');
    coCtx.fillStyle = grad;
    coCtx.fillRect(0, 0, 512, 512);

    // Cloudy wisps
    for (let i = 0; i < 42; i++) {
      const cx = rand() * 512;
      const cy = rand() * 512;
      const rad = 34 + rand() * 72;
      const rg = coCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      rg.addColorStop(0, 'rgba(255,255,255,0.2)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      coCtx.fillStyle = rg;
      coCtx.beginPath();
      coCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      coCtx.fill();
    }

    // Crisp micro-beads
    for (let i = 0; i < 1200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 0.6 + rand() * 2.1;
      coCtx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.65})`;
      coCtx.beginPath();
      coCtx.arc(x, y, r, 0, Math.PI * 2);
      coCtx.fill();
    }
  }
  const condensationAlpha = finalizeTexture(condC, false, aniso, 2, 1);

  const all: THREE.Texture[] = [
    walnutAlbedo,
    walnutBump,
    soilAlbedo,
    soilBump,
    mossAlbedo,
    mossBump,
    stoneAlbedo,
    stoneBump,
    slateAlbedo,
    slateBump,
    woodAlbedo,
    woodBump,
    tableAlbedo,
    tableBump,
    gravelSideAlbedo,
    gravelSideBump,
    mistPuff,
    contactShadow,
    condensationAlpha,
  ];

  return {
    walnutAlbedo,
    walnutBump,
    soilAlbedo,
    soilBump,
    mossAlbedo,
    mossBump,
    stoneAlbedo,
    stoneBump,
    slateAlbedo,
    slateBump,
    woodAlbedo,
    woodBump,
    tableAlbedo,
    tableBump,
    gravelSideAlbedo,
    gravelSideBump,
    mistPuff,
    contactShadow,
    condensationAlpha,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
