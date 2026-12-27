import * as THREE from 'three';

export interface CharacterTextureSet {
  // 1024x1024 front-projected portraits (mapped cleanly onto sculpted front face UVs)
  stellaFace: THREE.CanvasTexture;
  irisFace: THREE.CanvasTexture;
  notoraFace: THREE.CanvasTexture;
  // Silky hair strand textures (anisotropic alpha-softened flow)
  hairSilver: THREE.CanvasTexture;
  hairPink: THREE.CanvasTexture;
  hairNormal: THREE.CanvasTexture;
  // Garment PBR textures
  stellaBlouse: THREE.CanvasTexture;
  stellaPlaid: THREE.CanvasTexture;
  stellaCorset: THREE.CanvasTexture;
  irisTop: THREE.CanvasTexture;
  irisBellyTattoo: THREE.CanvasTexture;
  notoraBandana: THREE.CanvasTexture;
  notoraLeather: THREE.CanvasTexture;
  notoraLeatherNormal: THREE.CanvasTexture;
  notoraJeans: THREE.CanvasTexture;
  notoraPlaid: THREE.CanvasTexture;
  notoraTattoo: THREE.CanvasTexture;
  notoraBootLaces: THREE.CanvasTexture;
  // Skin subtle pore/warmth micro-detail normal
  skinNormal: THREE.CanvasTexture;
  // Emote VFX sprites
  heartSprite: THREE.CanvasTexture;
  starSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  srgb = true,
  repeat = false,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, aniso);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  }
  tex.needsUpdate = true;
  return tex;
}

interface PortraitFaceStyle {
  base: string;
  midTone: string;
  highlight: string;
  shadow: string;
  cheekBlush: string;
  browColor: string;
  browThickness: number;
  browArch: number;
  eyeshadow: string;
  irisOuter: string;
  irisMid: string;
  irisInner: string;
  irisRing?: string;
  linerWing: number;
  lipUpper: string;
  lipLower: string;
  lipLine: string;
  lipGloss: string;
  smileLift: number;
  cyberStripe?: boolean;
  freckles?: boolean;
  beautyMark?: boolean;
}

/**
 * 1024x1024 ultra-crisp female face texture calibrated for our custom sculpted head's
 * front-projected UV coordinates:
 *   x=512 is center symmetry line
 *   eye centers: x=376 and x=648, y=452
 *   nose tip: x=512, y=580
 *   lips center: x=512, y=708
 */
function paintPortraitFace(ctx: CanvasRenderingContext2D, s: PortraitFaceStyle): void {
  const W = 1024;
  const H = 1024;

  // Base skin fill
  ctx.fillStyle = s.base;
  ctx.fillRect(0, 0, W, H);

  // Subsurface soft facial volume lighting (forehead, cheekbones, nose bridge, chin)
  const vol = ctx.createRadialGradient(512, 470, 50, 512, 500, 520);
  vol.addColorStop(0, s.highlight);
  vol.addColorStop(0.45, s.base);
  vol.addColorStop(0.78, s.midTone);
  vol.addColorStop(1, s.shadow);
  ctx.fillStyle = vol;
  ctx.fillRect(0, 0, W, H);

  // Subtle forehead warm highlight & temple shading
  const fh = ctx.createRadialGradient(512, 265, 20, 512, 285, 210);
  fh.addColorStop(0, 'rgba(255, 248, 242, 0.34)');
  fh.addColorStop(1, 'rgba(255, 248, 242, 0)');
  ctx.fillStyle = fh;
  ctx.fillRect(0, 0, W, H);

  // Sculpted cheek contour (zygomatic hollow under cheekbones)
  [
    { x: 245, y: 635 },
    { x: 779, y: 635 },
  ].forEach(({ x, y }) => {
    const sh = ctx.createRadialGradient(x, y, 25, x, y, 160);
    sh.addColorStop(0, 'rgba(120, 62, 48, 0.24)');
    sh.addColorStop(1, 'rgba(120, 62, 48, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(x, y, 160, 0, Math.PI * 2);
    ctx.fill();
  });

  // Jawline depth shadow
  const jawG = ctx.createLinearGradient(0, 820, 0, 1024);
  jawG.addColorStop(0, 'rgba(105, 55, 44, 0)');
  jawG.addColorStop(1, 'rgba(105, 55, 44, 0.32)');
  ctx.fillStyle = jawG;
  ctx.fillRect(0, 820, W, 204);

  // Rosy cheekbone blush
  [330, 694].forEach((bx) => {
    const bg = ctx.createRadialGradient(bx, 556, 12, bx, 556, 128);
    bg.addColorStop(0, s.cheekBlush);
    bg.addColorStop(1, 'rgba(255, 110, 140, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(bx, 556, 128, 76, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Soft blush touch across nose bridge
  const nBlush = ctx.createRadialGradient(512, 545, 8, 512, 545, 62);
  nBlush.addColorStop(0, 'rgba(235, 115, 130, 0.16)');
  nBlush.addColorStop(1, 'rgba(235, 115, 130, 0)');
  ctx.fillStyle = nBlush;
  ctx.beginPath();
  ctx.arc(512, 545, 62, 0, Math.PI * 2);
  ctx.fill();

  // Iris signature pink cyber paint stripe under eyes
  if (s.cyberStripe) {
    [
      { cx: 368, dir: -1 },
      { cx: 656, dir: 1 },
    ].forEach(({ cx, dir }) => {
      ctx.save();
      const sg = ctx.createLinearGradient(cx - 80 * dir, 510, cx + 85 * dir, 510);
      sg.addColorStop(0, 'rgba(255, 65, 145, 0.14)');
      sg.addColorStop(0.52, 'rgba(255, 38, 128, 0.85)');
      sg.addColorStop(1, 'rgba(255, 85, 165, 0.25)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(cx - 66 * dir, 495);
      ctx.lineTo(cx + 88 * dir, 488);
      ctx.lineTo(cx + 76 * dir, 526);
      ctx.lineTo(cx - 58 * dir, 522);
      ctx.closePath();
      ctx.fill();
      // Subtle cyber highlight sliver
      ctx.fillStyle = 'rgba(255, 220, 238, 0.42)';
      ctx.fillRect(cx - 32, 498, 64, 5);
      ctx.restore();
    });
  }

  // Subtle nose bridge highlight & sides shading
  const nSideL = ctx.createLinearGradient(452, 500, 495, 500);
  nSideL.addColorStop(0, 'rgba(115, 64, 52, 0)');
  nSideL.addColorStop(1, 'rgba(115, 64, 52, 0.22)');
  ctx.fillStyle = nSideL;
  ctx.fillRect(452, 420, 44, 175);
  const nSideR = ctx.createLinearGradient(572, 500, 528, 500);
  nSideR.addColorStop(0, 'rgba(115, 64, 52, 0)');
  nSideR.addColorStop(1, 'rgba(115, 64, 52, 0.22)');
  ctx.fillStyle = nSideR;
  ctx.fillRect(528, 420, 44, 175);

  const nHi = ctx.createLinearGradient(512, 425, 512, 588);
  nHi.addColorStop(0, 'rgba(255,255,255,0.34)');
  nHi.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  nHi.addColorStop(1, 'rgba(255,255,255,0.48)');
  ctx.fillStyle = nHi;
  ctx.beginPath();
  ctx.ellipse(512, 512, 16, 76, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate tip & nostril shadows
  ctx.fillStyle = 'rgba(255,248,245,0.48)';
  ctx.beginPath();
  ctx.ellipse(512, 582, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(78, 36, 30, 0.48)';
  ctx.beginPath();
  ctx.ellipse(484, 598, 16, 8.5, -0.32, 0, Math.PI * 2);
  ctx.ellipse(540, 598, 16, 8.5, 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Under-nose philtrum shadow
  ctx.fillStyle = 'rgba(105, 55, 45, 0.2)';
  ctx.beginPath();
  ctx.ellipse(512, 616, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(115, 62, 52, 0.16)';
  ctx.beginPath();
  ctx.ellipse(512, 650, 12, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate freckles (Iris)
  if (s.freckles) {
    ctx.fillStyle = 'rgba(155, 78, 66, 0.32)';
    const pts = [
      [345, 540], [368, 552], [388, 542], [408, 558], [358, 566],
      [622, 548], [646, 558], [668, 542], [685, 556], [634, 570],
    ];
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // --- High-detail Hyper-expressive Eyes (larger, sharper, higher-contrast for AAA portrait read!) ---
  [
    { cx: 360, dir: -1 },
    { cx: 664, dir: 1 },
  ].forEach(({ cx, dir }) => {
    const cy = 446;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1.24, 1.24);
    ctx.translate(-cx, -cy);

    // Soft smoky eyeshadow gradient around eyelid
    const es = ctx.createRadialGradient(cx, cy - 16, 14, cx, cy - 10, 96);
    es.addColorStop(0, s.eyeshadow);
    es.addColorStop(1, 'rgba(120,60,70,0)');
    ctx.fillStyle = es;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 12, 96, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft under-eye tear trough shadow (aegyo-sal depth!)
    ctx.strokeStyle = 'rgba(125, 72, 64, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy + 44);
    ctx.quadraticCurveTo(cx, cy + 56, cx + 56, cy + 40);
    ctx.stroke();

    // Double eyelid crease
    ctx.strokeStyle = 'rgba(85, 42, 38, 0.56)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy - 28);
    ctx.quadraticCurveTo(cx, cy - 64, cx + 74, cy - 24);
    ctx.stroke();

    // Almond eye sclera clipped
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy + 6);
    ctx.quadraticCurveTo(cx - 12, cy - 48, cx + 70, cy + 2);
    ctx.quadraticCurveTo(cx + 8, cy + 44, cx - 70, cy + 6);
    ctx.closePath();
    const scGrad = ctx.createRadialGradient(cx, cy + 8, 8, cx, cy, 74);
    scGrad.addColorStop(0, '#fcf8f6');
    scGrad.addColorStop(0.76, '#efe6e2');
    scGrad.addColorStop(1, '#d2c2be');
    ctx.fillStyle = scGrad;
    ctx.fill();
    ctx.clip();

    // Inner pink tear duct corner
    ctx.fillStyle = '#d98a88';
    ctx.beginPath();
    ctx.arc(cx - dir * 68, cy + 6, 12, 0, Math.PI * 2);
    ctx.fill();

    // Detailed multi-layered iris
    const ir = 39;
    const ix = cx + dir * 2;
    const iy = cy + 2;
    const ig = ctx.createRadialGradient(ix, iy + 6, 4, ix, iy, ir);
    ig.addColorStop(0, s.irisInner);
    ig.addColorStop(0.55, s.irisMid);
    ig.addColorStop(0.88, s.irisOuter);
    ig.addColorStop(1, '#12080a');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial iris striations
    ctx.save();
    ctx.translate(ix, iy);
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * (ir - 4), Math.sin(a) * (ir - 4));
      ctx.stroke();
    }
    ctx.restore();

    if (s.irisRing) {
      ctx.strokeStyle = s.irisRing;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ix, iy, ir - 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.fillStyle = '#0d0609';
    ctx.beginPath();
    ctx.arc(ix, iy, 15.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid cast shadow inside eye
    const topSh = ctx.createLinearGradient(cx, cy - 42, cx, cy - 6);
    topSh.addColorStop(0, 'rgba(22, 10, 14, 0.56)');
    topSh.addColorStop(1, 'rgba(22, 10, 14, 0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(cx - 76, cy - 48, 152, 46);

    // Glossy dual catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ix - 12, iy - 14, 11.5, 8.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(ix + 13, iy + 12, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bold sculpted winged eyeliner + individual outer lashes
    ctx.strokeStyle = '#140b0e';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy + 5);
    ctx.quadraticCurveTo(cx - 8, cy - 50, cx + 70, cy + 2);
    ctx.stroke();

    // Crisp cat-eye wing flick
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 64, cy + 2);
    ctx.quadraticCurveTo(cx + dir * (78 + s.linerWing * 0.6), cy - 6, cx + dir * (86 + s.linerWing * 1.4), cy - 22 - s.linerWing * 0.4);
    ctx.stroke();

    // Individual upper eyelash fans
    for (let li = 0; li < 6; li++) {
      const f = li / 5;
      const lx = cx + dir * (10 + f * 58);
      const ly = cy - 24 + f * 24;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx + dir * 12, ly - 10, lx + dir * 20, ly - 22);
      ctx.stroke();
    }

    // Soft lower lashline
    ctx.strokeStyle = 'rgba(42, 22, 24, 0.56)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy + 12);
    ctx.quadraticCurveTo(cx + 2, cy + 40, cx + 62, cy + 9);
    ctx.stroke();

    // Natural feathered eyebrows with individual hair strokes!
    const bxIn = cx - dir * 62;
    const bxMid = cx + dir * 18;
    const bxOut = cx + dir * 82;
    const byIn = cy - 72;
    const byMid = cy - 98 - s.browArch;
    const byOut = cy - 74;

    ctx.strokeStyle = s.browColor;
    ctx.lineWidth = s.browThickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bxIn, byIn);
    ctx.quadraticCurveTo(bxMid, byMid, bxOut, byOut);
    ctx.stroke();

    // Fine individual brow hair strokes for realism
    ctx.lineWidth = 2.6;
    for (let bi = 0; bi < 18; bi++) {
      const t = bi / 17;
      const px = (1 - t) * (1 - t) * bxIn + 2 * (1 - t) * t * bxMid + t * t * bxOut;
      const py = (1 - t) * (1 - t) * byIn + 2 * (1 - t) * t * byMid + t * t * byOut;
      ctx.beginPath();
      ctx.moveTo(px, py + 7);
      ctx.lineTo(px + dir * (4 + t * 8), py - 9);
      ctx.stroke();
    }
    ctx.restore();
  });

  // --- Sculpted Full Feminine Glossy Lips (wider, fuller, deeper pigment!) ---
  const ly = 704;
  ctx.save();
  ctx.translate(512, ly);
  ctx.scale(1.22, 1.18);
  ctx.translate(-512, -ly);
  // Upper lip with Cupid's bow
  ctx.fillStyle = s.lipUpper;
  ctx.beginPath();
  ctx.moveTo(426, ly - s.smileLift * 0.6);
  ctx.quadraticCurveTo(474, ly - 38, 512, ly - 22);
  ctx.quadraticCurveTo(550, ly - 38, 598, ly - s.smileLift * 0.6);
  ctx.quadraticCurveTo(556, ly + 8, 512, ly + 6);
  ctx.quadraticCurveTo(468, ly + 8, 426, ly - s.smileLift * 0.6);
  ctx.closePath();
  ctx.fill();

  // Subtle upper lip center vertical highlight
  const uHi = ctx.createRadialGradient(512, ly - 16, 4, 512, ly - 16, 36);
  uHi.addColorStop(0, 'rgba(255, 225, 232, 0.25)');
  uHi.addColorStop(1, 'rgba(255, 225, 232, 0)');
  ctx.fillStyle = uHi;
  ctx.fill();

  // Full sculpted lower lip
  const lowG = ctx.createLinearGradient(512, ly, 512, ly + 56);
  lowG.addColorStop(0, s.lipLine);
  lowG.addColorStop(0.28, s.lipLower);
  lowG.addColorStop(1, s.lipUpper);
  ctx.fillStyle = lowG;
  ctx.beginPath();
  ctx.moveTo(432, ly + 1);
  ctx.quadraticCurveTo(512, ly + 12 + s.smileLift * 0.4, 592, ly + 1);
  ctx.quadraticCurveTo(568, ly + 56, 512, ly + 58);
  ctx.quadraticCurveTo(456, ly + 56, 432, ly + 1);
  ctx.closePath();
  ctx.fill();

  // Lip parting line & confident smile corners
  ctx.strokeStyle = s.lipLine;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(426, ly - s.smileLift);
  ctx.quadraticCurveTo(512, ly + 11 + s.smileLift * 0.8, 598, ly - s.smileLift);
  ctx.stroke();

  // Wet lip gloss reflections
  ctx.fillStyle = s.lipGloss;
  ctx.beginPath();
  ctx.ellipse(512, ly + 28, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(498, ly + 25, 11, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle under-lip chin dimple shadow
  const chSh = ctx.createRadialGradient(512, ly + 82, 6, 512, ly + 82, 64);
  chSh.addColorStop(0, 'rgba(85, 40, 32, 0.42)');
  chSh.addColorStop(1, 'rgba(85, 40, 32, 0)');
  ctx.fillStyle = chSh;
  ctx.beginPath();
  ctx.arc(512, ly + 82, 64, 0, Math.PI * 2);
  ctx.fill();

  // Optional subtle chic beauty mark
  if (s.beautyMark) {
    ctx.fillStyle = '#3a221c';
    ctx.beginPath();
    ctx.arc(588, 588, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Silky vertical hair strand texture for anisotropic shine & layered depth */
function paintHairStrands(baseHex: string, lightHex: string, rootHex: string, aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, rootHex);
  bg.addColorStop(0.28, baseHex);
  bg.addColorStop(0.62, lightHex);
  bg.addColorStop(1, baseHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = (i / 420) * 512;
    const bright = (i * 37) % 10 > 4;
    ctx.strokeStyle = bright ? 'rgba(255,255,255,0.22)' : 'rgba(20,16,28,0.18)';
    ctx.lineWidth = 1.2 + (i % 3) * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + Math.sin(i) * 6, 170, x - Math.cos(i) * 6, 340, x, 512);
    ctx.stroke();
  }
  return finalizeTex(c, aniso, true, true, 1, 1);
}

function paintHairNormal(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const nx = Math.round(128 + Math.sin(x * 0.65) * 48);
    ctx.strokeStyle = `rgb(${nx}, 128, 240)`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  return finalizeTex(c, aniso, false, true, 2, 1);
}

export function createCharacterTextures(renderer: THREE.WebGLRenderer): CharacterTextureSet {
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // --- 1. Stella 1024x1024 Portrait (rich fair porcelain skin, bold winged liner, mauve-berry smile) ---
  const [sfC, sf] = makeCanvas(1024, 1024);
  paintPortraitFace(sf, {
    base: '#e1b8a4',
    midTone: '#cf9e8a',
    highlight: '#f0cebe',
    shadow: '#b07b69',
    cheekBlush: 'rgba(220, 78, 122, 0.42)',
    browColor: '#3f3034',
    browThickness: 14,
    browArch: 11,
    eyeshadow: 'rgba(148, 62, 92, 0.44)',
    irisOuter: '#2d1c24',
    irisMid: '#684c57',
    irisInner: '#b593a0',
    linerWing: 22,
    lipUpper: '#9e2e56',
    lipLower: '#c94872',
    lipLine: '#5c142d',
    lipGloss: 'rgba(255,228,238,0.6)',
    smileLift: 13,
    beautyMark: false,
  });
  const stellaFace = finalizeTex(sfC, aniso, true);

  // --- 2. Iris 1024x1024 Portrait (rich fair skin, vivid hot-pink/crimson eyes, pink cyber under-eye paint, freckles) ---
  const [ifC, irf] = makeCanvas(1024, 1024);
  paintPortraitFace(irf, {
    base: '#e0b6a2',
    midTone: '#cd9a86',
    highlight: '#efcbb9',
    shadow: '#ad7764',
    cheekBlush: 'rgba(235, 68, 132, 0.36)',
    browColor: '#75506d',
    browThickness: 13,
    browArch: 7,
    eyeshadow: 'rgba(215, 36, 114, 0.48)',
    irisOuter: '#780929',
    irisMid: '#e11d48',
    irisInner: '#fda4af',
    irisRing: '#ff2b84',
    linerWing: 18,
    lipUpper: '#8c2d45',
    lipLower: '#bd4562',
    lipLine: '#4a1121',
    lipGloss: 'rgba(255,216,228,0.52)',
    smileLift: 6,
    cyberStripe: true,
    freckles: true,
  });
  const irisFace = finalizeTex(ifC, aniso, true);

  // --- 3. Notora 1024x1024 Portrait (rich warm tanned skin, fierce amber-brown eyes, sculpted pouty lips) ---
  const [nfC, nf] = makeCanvas(1024, 1024);
  paintPortraitFace(nf, {
    base: '#bd815c',
    midTone: '#a56846',
    highlight: '#d49a76',
    shadow: '#7d4a30',
    cheekBlush: 'rgba(168, 66, 48, 0.36)',
    browColor: '#261a14',
    browThickness: 15,
    browArch: 17,
    eyeshadow: 'rgba(84, 34, 24, 0.5)',
    irisOuter: '#201109',
    irisMid: '#683a1f',
    irisInner: '#b57b4c',
    linerWing: 24,
    lipUpper: '#7d302d',
    lipLower: '#a84b44',
    lipLine: '#421614',
    lipGloss: 'rgba(255,214,200,0.48)',
    smileLift: -3,
  });
  const notoraFace = finalizeTex(nfC, aniso, true);

  // --- Hair Strand Textures (rich non-blowing sheen with realistic shadowed roots!) ---
  const hairSilver = paintHairStrands('#b8b8c8', '#dde0ec', '#7c7b90', aniso);
  const hairPink = paintHairStrands('#d82b7d', '#ff74b5', '#87114b', aniso);
  const hairNormal = paintHairNormal(aniso);

  // --- Stella Pink & Soft Blush Striped Blouse (rich pigment, zero bloom blowout!) ---
  const [sbC, sb] = makeCanvas(512, 512);
  sb.fillStyle = '#e0c6cf';
  sb.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 48) {
    sb.fillStyle = '#d93884';
    sb.fillRect(x, 0, 22, 512);
    sb.fillStyle = '#7c113d';
    sb.fillRect(x + 22, 0, 4, 512);
    sb.fillStyle = '#f48ec0';
    sb.fillRect(x + 36, 0, 5, 512);
  }
  const stellaBlouse = finalizeTex(sbC, aniso, true, true, 2.5, 1.0);

  // --- Stella Deep Berry-Pink/Magenta/Blush Plaid Skirt ---
  const [spC, sp] = makeCanvas(512, 512);
  sp.fillStyle = '#d44c8e';
  sp.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 128) {
    sp.fillStyle = 'rgba(235, 206, 220, 0.68)';
    sp.fillRect(i + 24, 0, 18, 512);
    sp.fillRect(0, i + 24, 512, 18);
    sp.fillStyle = 'rgba(102, 16, 52, 0.78)';
    sp.fillRect(i + 68, 0, 28, 512);
    sp.fillRect(0, i + 68, 512, 28);
    sp.fillStyle = '#120a12';
    sp.fillRect(i + 108, 0, 6, 512);
    sp.fillRect(0, i + 108, 512, 6);
  }
  const stellaPlaid = finalizeTex(spC, aniso, true, true, 2.0, 1.0);

  // --- Stella Corset Lacing & Vertical Boning Texture ---
  const [scC, sc] = makeCanvas(512, 256);
  sc.fillStyle = '#141218';
  sc.fillRect(0, 0, 512, 256);
  // Subtle leather sheen bands & stitched vertical boning seams
  for (let x = 0; x < 512; x += 64) {
    const g = sc.createLinearGradient(x, 0, x + 64, 0);
    g.addColorStop(0, '#0c0a0f');
    g.addColorStop(0.5, '#26212e');
    g.addColorStop(1, '#0c0a0f');
    sc.fillStyle = g;
    sc.fillRect(x, 0, 64, 256);
    sc.strokeStyle = 'rgba(236, 72, 153, 0.5)';
    sc.lineWidth = 3;
    sc.setLineDash([8, 6]);
    sc.beginPath();
    sc.moveTo(x + 4, 0);
    sc.lineTo(x + 4, 256);
    sc.stroke();
    sc.setLineDash([]);
  }
  // Center front metallic eyelet grommets + crossed ribbon laces
  sc.strokeStyle = '#cbd5e1';
  sc.lineWidth = 3.5;
  for (let y = 28; y < 236; y += 36) {
    sc.beginPath();
    sc.arc(236, y, 5, 0, Math.PI * 2);
    sc.arc(276, y, 5, 0, Math.PI * 2);
    sc.stroke();
    if (y + 36 < 236) {
      sc.strokeStyle = '#f43f8e';
      sc.lineWidth = 4;
      sc.beginPath();
      sc.moveTo(236, y);
      sc.lineTo(276, y + 36);
      sc.moveTo(276, y);
      sc.lineTo(236, y + 36);
      sc.stroke();
      sc.strokeStyle = '#cbd5e1';
      sc.lineWidth = 3.5;
    }
  }
  const stellaCorset = finalizeTex(scC, aniso, true);

  // --- Iris Rich Glossy Hot-Pink Geometric Latex Crop Top ---
  const [itC, it] = makeCanvas(512, 512);
  const ig = it.createLinearGradient(0, 0, 0, 512);
  ig.addColorStop(0, '#ec6ba8');
  ig.addColorStop(0.28, '#db2777');
  ig.addColorStop(0.75, '#be185d');
  ig.addColorStop(1, '#7a103c');
  it.fillStyle = ig;
  it.fillRect(0, 0, 512, 512);
  // Subtle geometric cyber star/shield emblem right on front chest
  it.fillStyle = 'rgba(255, 215, 232, 0.24)';
  it.beginPath();
  it.arc(256, 256, 86, 0, Math.PI * 2);
  it.fill();
  it.fillStyle = 'rgba(131, 24, 67, 0.45)';
  it.beginPath();
  it.moveTo(256, 186);
  it.lineTo(312, 256);
  it.lineTo(256, 326);
  it.lineTo(200, 256);
  it.closePath();
  it.fill();
  // Crisp latex specular streaks (subtle, never bloom-blown!)
  it.fillStyle = 'rgba(255, 235, 245, 0.28)';
  it.beginPath();
  it.ellipse(175, 165, 92, 26, -0.45, 0, Math.PI * 2);
  it.fill();
  it.beginPath();
  it.ellipse(340, 172, 68, 20, -0.35, 0, Math.PI * 2);
  it.fill();
  const irisTop = finalizeTex(itC, aniso, true);

  // --- Iris Tiny Pink Waist Code Tattoo ---
  const [ibtC, ibt] = makeCanvas(256, 96);
  ibt.clearRect(0, 0, 256, 96);
  ibt.fillStyle = 'rgba(236, 72, 153, 0.78)';
  [26, 48, 72, 92, 118, 140, 168, 190, 212].forEach((x, idx) => {
    ibt.fillRect(x, 26, idx % 3 === 0 ? 14 : 8, 42);
  });
  const irisBellyTattoo = finalizeTex(ibtC, aniso, true);

  // --- Notora Crimson Skull & Tartan Plaid Bandana ---
  const [nbC, nb] = makeCanvas(512, 512);
  nb.fillStyle = '#c81d25';
  nb.fillRect(0, 0, 512, 512);
  // Subtle dark tartan criss-cross over crimson cloth
  nb.strokeStyle = 'rgba(65, 10, 14, 0.48)';
  nb.lineWidth = 14;
  for (let i = 0; i < 512; i += 64) {
    nb.beginPath();
    nb.moveTo(i, 0);
    nb.lineTo(i, 512);
    nb.stroke();
    nb.beginPath();
    nb.moveTo(0, i);
    nb.lineTo(512, i);
    nb.stroke();
  }
  // Ornate biker skull artwork in crisp black ink
  nb.fillStyle = '#120909';
  nb.beginPath();
  nb.arc(256, 200, 106, 0, Math.PI * 2);
  nb.fill();
  nb.fillRect(194, 248, 124, 86);
  nb.fillStyle = '#c81d25';
  nb.beginPath();
  nb.ellipse(212, 210, 28, 34, -0.18, 0, Math.PI * 2);
  nb.ellipse(300, 210, 28, 34, 0.18, 0, Math.PI * 2);
  nb.fill();
  nb.beginPath();
  nb.moveTo(256, 242);
  nb.lineTo(234, 278);
  nb.lineTo(278, 278);
  nb.closePath();
  nb.fill();
  for (let tx = 204; tx <= 296; tx += 24) {
    nb.fillRect(tx, 294, 13, 34);
  }
  // Decorative paisley/flame border swirls
  nb.strokeStyle = '#160808';
  nb.lineWidth = 10;
  nb.beginPath();
  nb.arc(256, 212, 136, 0.2, Math.PI - 0.2);
  nb.stroke();
  nb.beginPath();
  nb.arc(256, 212, 162, 0.35, Math.PI - 0.35);
  nb.stroke();
  const notoraBandana = finalizeTex(nbC, aniso, true);

  // --- Notora Pebbled Black Biker Leather + Normal Map ---
  const [nlC, nl] = makeCanvas(512, 512);
  const [nlnC, nln] = makeCanvas(512, 512);
  nl.fillStyle = '#1c1e26';
  nl.fillRect(0, 0, 512, 512);
  nln.fillStyle = 'rgb(128,128,255)';
  nln.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const px = (i * 73 + Math.floor(i / 50) * 19) % 512;
    const py = (i * 151) % 512;
    const v = 22 + (i % 24);
    nl.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    nl.beginPath();
    nl.arc(px, py, 2.5 + (i % 3), 0, Math.PI * 2);
    nl.fill();

    const nx = 108 + (i % 40);
    const ny = 108 + ((i * 7) % 40);
    nln.fillStyle = `rgb(${nx},${ny},240)`;
    nln.beginPath();
    nln.arc(px, py, 2.8, 0, Math.PI * 2);
    nln.fill();
  }
  const notoraLeather = finalizeTex(nlC, aniso, true, true, 2, 2);
  const notoraLeatherNormal = finalizeTex(nlnC, aniso, false, true, 2, 2);

  // --- Notora Distressed Ripped Black Leather Jeans (ribbed knees + horizontal frayed rips showing tanned skin!) ---
  const [njC, nj] = makeCanvas(512, 512);
  nj.fillStyle = '#20222b';
  nj.fillRect(0, 0, 512, 512);
  // Subtle vertical denim/leather sheen shading
  const jg = nj.createLinearGradient(0, 0, 512, 0);
  jg.addColorStop(0, '#14161c');
  jg.addColorStop(0.5, '#343844');
  jg.addColorStop(1, '#14161c');
  nj.fillStyle = jg;
  nj.fillRect(0, 0, 512, 512);
  // Biker horizontal ribbed knee panels
  nj.strokeStyle = 'rgba(0,0,0,0.65)';
  nj.lineWidth = 4;
  for (let y = 190; y < 290; y += 16) {
    nj.beginPath();
    nj.moveTo(40, y);
    nj.lineTo(472, y);
    nj.stroke();
  }
  // Distressed frayed horizontal tears showing tanned skin underneath!
  const drawRip = (rx: number, ry: number, rw: number, rh: number) => {
    nj.fillStyle = '#c8926e';
    nj.beginPath();
    nj.ellipse(rx, ry, rw, rh, 0.08, 0, Math.PI * 2);
    nj.fill();
    // Frayed pale threads across tear
    nj.strokeStyle = 'rgba(200, 200, 210, 0.55)';
    nj.lineWidth = 2;
    for (let tx = rx - rw + 8; tx < rx + rw - 8; tx += 12) {
      nj.beginPath();
      nj.moveTo(tx, ry - rh + 2);
      nj.lineTo(tx + 4, ry + rh - 2);
      nj.stroke();
    }
  };
  drawRip(256, 150, 96, 20);
  drawRip(256, 336, 72, 16);
  const notoraJeans = finalizeTex(njC, aniso, true);

  // --- Notora Red & Black Tartan Plaid ---
  const [npC, np] = makeCanvas(256, 256);
  np.fillStyle = '#b91c1c';
  np.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 64) {
    np.fillStyle = 'rgba(20,12,14,0.85)';
    np.fillRect(i, 0, 20, 256);
    np.fillRect(0, i, 256, 20);
    np.fillStyle = 'rgba(248,250,252,0.55)';
    np.fillRect(i + 36, 0, 4, 256);
    np.fillRect(0, i + 36, 256, 4);
  }
  const notoraPlaid = finalizeTex(npC, aniso, true, true, 2, 1);

  // --- Notora Detailed Flame-Eagle Waist Tattoo ---
  const [ntC, nt] = makeCanvas(256, 256);
  nt.clearRect(0, 0, 256, 256);
  nt.fillStyle = 'rgba(116, 42, 30, 0.82)';
  nt.beginPath();
  nt.moveTo(30, 188);
  nt.quadraticCurveTo(85, 88, 158, 52);
  nt.quadraticCurveTo(132, 108, 174, 102);
  nt.quadraticCurveTo(214, 98, 228, 152);
  nt.quadraticCurveTo(178, 134, 146, 168);
  nt.quadraticCurveTo(116, 188, 108, 218);
  nt.quadraticCurveTo(82, 178, 30, 188);
  nt.closePath();
  nt.fill();
  nt.fillStyle = 'rgba(165, 58, 42, 0.68)';
  nt.beginPath();
  nt.moveTo(64, 152);
  nt.quadraticCurveTo(124, 72, 192, 68);
  nt.quadraticCurveTo(152, 118, 108, 164);
  nt.closePath();
  nt.fill();
  const notoraTattoo = finalizeTex(ntC, aniso, true);

  // --- Notora Lace-Up Boot Front Texture ---
  const [blC, bl] = makeCanvas(256, 512);
  bl.fillStyle = '#18181f';
  bl.fillRect(0, 0, 256, 512);
  bl.strokeStyle = '#383846';
  bl.lineWidth = 6;
  for (let y = 36; y < 440; y += 38) {
    bl.beginPath();
    bl.moveTo(92, y);
    bl.lineTo(164, y + 32);
    bl.moveTo(164, y);
    bl.lineTo(92, y + 32);
    bl.stroke();
    bl.fillStyle = '#cbd5e1';
    bl.beginPath();
    bl.arc(88, y, 5, 0, Math.PI * 2);
    bl.arc(168, y, 5, 0, Math.PI * 2);
    bl.fill();
  }
  const notoraBootLaces = finalizeTex(blC, aniso, true);

  // --- Subtle Skin Micro-Grain Normal Map ---
  const [snC, sn] = makeCanvas(128, 128);
  sn.fillStyle = 'rgb(128,128,255)';
  sn.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const x = (i * 29) % 128;
    const y = (i * 61) % 128;
    sn.fillStyle = `rgb(${120 + (i % 16)}, ${120 + ((i * 3) % 16)}, 248)`;
    sn.fillRect(x, y, 2, 2);
  }
  const skinNormal = finalizeTex(snC, aniso, false, true, 3, 3);

  // --- Emote VFX Sprites ---
  const [hC, h] = makeCanvas(128, 128);
  h.clearRect(0, 0, 128, 128);
  const hg = h.createRadialGradient(64, 58, 6, 64, 62, 54);
  hg.addColorStop(0, '#ffd4e6');
  hg.addColorStop(0.55, '#fb7185');
  hg.addColorStop(1, '#e11d48');
  h.fillStyle = hg;
  h.beginPath();
  h.moveTo(64, 106);
  h.bezierCurveTo(18, 76, 10, 42, 34, 28);
  h.bezierCurveTo(48, 20, 60, 29, 64, 42);
  h.bezierCurveTo(68, 29, 80, 20, 94, 28);
  h.bezierCurveTo(118, 42, 110, 76, 64, 106);
  h.closePath();
  h.fill();
  const heartSprite = finalizeTex(hC, aniso, true);

  const [stC, st] = makeCanvas(128, 128);
  st.clearRect(0, 0, 128, 128);
  const sg = st.createRadialGradient(64, 64, 2, 64, 64, 58);
  sg.addColorStop(0, '#ffffff');
  sg.addColorStop(0.45, '#fde047');
  sg.addColorStop(1, 'rgba(251, 191, 36, 0)');
  st.fillStyle = sg;
  st.beginPath();
  st.moveTo(64, 4);
  st.lineTo(78, 50);
  st.lineTo(124, 64);
  st.lineTo(78, 78);
  st.lineTo(64, 124);
  st.lineTo(50, 78);
  st.lineTo(4, 64);
  st.lineTo(50, 50);
  st.closePath();
  st.fill();
  const starSprite = finalizeTex(stC, aniso, true);

  // Overlay exact cropped high-resolution portraits from the user's attached reference images
  // directly onto each CanvasTexture canvas (zero flicker, procedural art stays as instant fallback).
  const overlayAsset = (tex: THREE.CanvasTexture, canvas: HTMLCanvasElement, url: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
    };
    img.src = url;
  };
  overlayAsset(stellaFace, sfC, '/assets/chars/face_stella.png');
  overlayAsset(irisFace, ifC, '/assets/chars/face_iris.png');
  overlayAsset(notoraFace, nfC, '/assets/chars/face_notora.png');
  overlayAsset(notoraBandana, nbC, '/assets/chars/bandana_notora.png');

  const all = [
    stellaFace, irisFace, notoraFace,
    hairSilver, hairPink, hairNormal,
    stellaBlouse, stellaPlaid, stellaCorset,
    irisTop, irisBellyTattoo,
    notoraBandana, notoraLeather, notoraLeatherNormal, notoraJeans, notoraPlaid, notoraTattoo, notoraBootLaces,
    skinNormal, heartSprite, starSprite,
  ];

  return {
    stellaFace,
    irisFace,
    notoraFace,
    hairSilver,
    hairPink,
    hairNormal,
    stellaBlouse,
    stellaPlaid,
    stellaCorset,
    irisTop,
    irisBellyTattoo,
    notoraBandana,
    notoraLeather,
    notoraLeatherNormal,
    notoraJeans,
    notoraPlaid,
    notoraTattoo,
    notoraBootLaces,
    skinNormal,
    heartSprite,
    starSprite,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
