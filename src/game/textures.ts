import * as THREE from 'three';

export interface ProceduralTextureSet {
  concrete: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  terracottaRoof: THREE.CanvasTexture;
  containerRed: THREE.CanvasTexture;
  containerTeal: THREE.CanvasTexture;
  containerYellow: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  glooWall: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  fabricWeave: THREE.CanvasTexture;
  vestMolle: THREE.CanvasTexture;
  faceMap: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  palmBark: THREE.CanvasTexture;
  palmFrond: THREE.CanvasTexture;
  leafCluster: THREE.CanvasTexture;
  pineBough: THREE.CanvasTexture;
  grassTuft: THREE.CanvasTexture;
  interiorFloor: THREE.CanvasTexture;
  interiorWall: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  roofNormal: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  softParticleSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTexture(canvas: HTMLCanvasElement, anisotropy: number, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = anisotropy;
  return tex;
}

function createTerrainDetailTexture(anisotropy: number): THREE.CanvasTexture {
  // Subtle tiling micro-grain multiplied over terrain vertex colors for crisp photoreal ground texture
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ecebe6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 200 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},0.35)`;
    ctx.fillRect(x, y, Math.random() > 0.7 ? 3 : 2, Math.random() > 0.6 ? 2 : 1);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = 'rgba(130,132,120,0.16)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 4);
  }
  return configureColorTexture(c, anisotropy, 86, 86);
}

function createConcreteTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ddd4c1';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 192 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v},${v - 8},${v - 22},0.38)`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(110,98,78,0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 126);
  ctx.strokeRect(1, 128, 254, 127);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();

  const grad = ctx.createLinearGradient(0, 180, 0, 256);
  grad.addColorStop(0, 'rgba(84,72,50,0)');
  grad.addColorStop(1, 'rgba(84,72,50,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 180, 256, 76);

  return configureColorTexture(c, anisotropy, 2, 1);
}

function createRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b45338';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = Math.floor((Math.random() - 0.5) * 26);
      ctx.fillStyle = `rgb(${178 + shade},${82 + shade * 0.5},${54 + shade * 0.35})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
      ctx.fillStyle = 'rgba(40,12,6,0.3)';
      ctx.fillRect(x, y + 27, 32, 5);
      ctx.fillStyle = 'rgba(255,214,178,0.18)';
      ctx.fillRect(x + 2, y + 2, 28, 4);
    }
  }
  return configureColorTexture(c, anisotropy, 3, 2);
}

function createContainerTexture(baseHex: string, darkHex: string, lightHex: string, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = darkHex;
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = lightHex;
    ctx.fillRect(x + 6, 0, 4, 256);
  }
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fillRect(28, 40, 84, 10);
  ctx.fillRect(28, 58, 52, 6);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = 'rgba(30,22,18,0.14)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  return configureColorTexture(c, anisotropy, 1, 1);
}

function createCrateTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#9c7143';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? '#a97b49' : '#8e653a';
    ctx.fillRect(0, y, 128, 20);
    ctx.fillStyle = 'rgba(42,26,12,0.45)';
    ctx.fillRect(0, y + 20, 128, 2);
  }
  ctx.strokeStyle = '#5c3c1e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(116, 116);
  ctx.stroke();
  return configureColorTexture(c, anisotropy, 1, 1);
}

function createGlooTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c8f1ff');
  grad.addColorStop(0.55, '#68c7ef');
  grad.addColorStop(1, '#267fb0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * 256;
    const cy = Math.random() * 256;
    const r = 18 + Math.random() * 34;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r * 0.4);
    ctx.lineTo(cx, cy - r);
    ctx.lineTo(cx + r, cy + r * 0.2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);
  return configureColorTexture(c, anisotropy, 1, 1);
}

function createClockFaceTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#2c2924';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    ctx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.stroke();
  }
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 30); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(90, 64); ctx.stroke();
  return configureColorTexture(c, anisotropy, 1, 1);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(10, 14, 18, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 14, 18, 0.25)');
  grad.addColorStop(1, 'rgba(10, 14, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFabricWeaveTexture(anisotropy: number): THREE.CanvasTexture {
  // Subtle ripstop ballistic cloth & faint woodland tonal breakup (multiplied by outfit color!)
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e6e6e6';
  ctx.fillRect(0, 0, 256, 256);
  // Ripstop grid threads
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  // Subtle tonal camo patches
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90,92,98,0.12)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      14 + Math.random() * 28,
      10 + Math.random() * 22,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  // Fine cloth grain
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(40,40,45,0.09)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return configureColorTexture(c, anisotropy, 2, 2);
}

function createVestMolleTexture(anisotropy: number): THREE.CanvasTexture {
  // Kevlar ballistic weave + stitched MOLLE webbing bands
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d4d6dc';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = (x + y) % 12 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, y, 5, 5);
    }
  }
  // Horizontal MOLLE straps
  for (let y = 36; y < 220; y += 34) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y, 256, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, y + 12, 256, 2);
    for (let x = 24; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(x, y - 1, 3, 14);
    }
  }
  // Top seam vignette
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0.18)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return configureColorTexture(c, anisotropy, 1, 1);
}

function createFaceTexture(anisotropy: number): THREE.CanvasTexture {
  // High-resolution 512x512 photorealistic human face texture centered around u=0.5 (x=256)
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#e5b899';
  ctx.fillRect(0, 0, 512, 512);

  // Soft subsurface-like facial volume gradient (warm brow/cheekbones, deeper temples/jaw)
  const rad = ctx.createRadialGradient(256, 236, 28, 256, 256, 248);
  rad.addColorStop(0, 'rgba(255, 224, 198, 0.48)');
  rad.addColorStop(0.58, 'rgba(229, 184, 153, 0)');
  rad.addColorStop(1, 'rgba(128, 76, 48, 0.36)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm blush on cheeks & nose bridge
  [[202, 268, 42], [310, 268, 42], [256, 264, 24]].forEach(([bx, by, br]) => {
    const blush = ctx.createRadialGradient(bx, by, 4, bx, by, br);
    blush.addColorStop(0, 'rgba(214, 108, 92, 0.16)');
    blush.addColorStop(1, 'rgba(214, 108, 92, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  });

  // Fine organic skin pores & micro-variation
  let seed = 9187;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(110,64,40,0.055)' : 'rgba(255,236,216,0.055)';
    ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
  }

  // Sculpted jaw contour shadow & cheekbones
  const jawShade = ctx.createLinearGradient(0, 260, 0, 476);
  jawShade.addColorStop(0, 'rgba(72, 42, 30, 0)');
  jawShade.addColorStop(0.55, 'rgba(72, 42, 30, 0.14)');
  jawShade.addColorStop(1, 'rgba(38, 22, 18, 0.38)');
  ctx.fillStyle = jawShade;
  ctx.fillRect(0, 260, 512, 216);

  // Subtle cheek hollow contour for athletic human look
  [[184, 294], [328, 294]].forEach(([cx, cy]) => {
    const hollow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
    hollow.addColorStop(0, 'rgba(98, 56, 38, 0.18)');
    hollow.addColorStop(1, 'rgba(98, 56, 38, 0)');
    ctx.fillStyle = hollow;
    ctx.fillRect(cx - 40, cy - 40, 80, 80);
  });

  // Subtle groomed beard stubble along jaw & chin
  const stubble = ctx.createRadialGradient(256, 356, 16, 256, 366, 72);
  stubble.addColorStop(0, 'rgba(42, 30, 24, 0.24)');
  stubble.addColorStop(0.65, 'rgba(42, 30, 24, 0.15)');
  stubble.addColorStop(1, 'rgba(42, 30, 24, 0)');
  ctx.fillStyle = stubble;
  ctx.fillRect(176, 292, 160, 148);
  for (let i = 0; i < 650; i++) {
    const sx = 198 + rnd() * 116;
    const sy = 312 + rnd() * 88;
    if (Math.hypot(sx - 256, sy - 352) < 58 && !(Math.abs(sx - 256) < 28 && sy > 322 && sy < 344)) {
      ctx.fillStyle = 'rgba(30, 22, 18, 0.26)';
      ctx.fillRect(sx, sy, 1.5, 2.2);
    }
  }

  // Nose bridge highlight, tip shadow, nostrils, and philtrum
  const noseHi = ctx.createLinearGradient(250, 222, 262, 222);
  noseHi.addColorStop(0, 'rgba(255,232,210,0)');
  noseHi.addColorStop(0.5, 'rgba(255,236,216,0.34)');
  noseHi.addColorStop(1, 'rgba(255,232,210,0)');
  ctx.fillStyle = noseHi;
  ctx.fillRect(248, 220, 16, 68);
  ctx.fillStyle = 'rgba(92, 48, 32, 0.28)';
  ctx.beginPath(); ctx.ellipse(256, 296, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(42, 20, 16, 0.56)';
  ctx.beginPath(); ctx.ellipse(247, 297, 4.5, 2.6, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(265, 297, 4.5, 2.6, -0.25, 0, Math.PI * 2); ctx.fill();
  // Philtrum crease
  ctx.fillStyle = 'rgba(92, 50, 36, 0.16)';
  ctx.fillRect(253, 304, 6, 18);

  // Natural multi-stroke eyebrows
  [-1, 1].forEach((dir) => {
    const startX = 256 + dir * 13;
    const endX = 256 + dir * 48;
    for (let h = 0; h < 20; h++) {
      const t = h / 19;
      const hx = startX + (endX - startX) * t;
      const arch = Math.sin(t * Math.PI) * 5.5;
      const hy = 212 - arch + t * -3;
      ctx.strokeStyle = `rgba(34, 22, 16, ${0.55 + (1 - t) * 0.35})`;
      ctx.lineWidth = 2.0 - t * 0.8;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 3);
      ctx.lineTo(hx + dir * 5, hy - 3);
      ctx.stroke();
    }
  });

  // Expressive almond eyes with detailed irises, limbal ring, lashes & double catchlight
  [226, 286].forEach((ex) => {
    // Upper eyelid socket shade
    const lid = ctx.createRadialGradient(ex, 226, 4, ex, 228, 22);
    lid.addColorStop(0, 'rgba(68, 36, 24, 0.34)');
    lid.addColorStop(1, 'rgba(68, 36, 24, 0)');
    ctx.fillStyle = lid;
    ctx.fillRect(ex - 22, 210, 44, 34);

    // Sclera (slightly warm off-white, never harsh pure white)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, 232, 12.2, 6.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f0e8e2';
    ctx.fill();
    ctx.clip();

    // Rich amber-brown iris with outer limbal ring & inner radial flecks
    const irisG = ctx.createRadialGradient(ex, 232, 1.5, ex, 232, 5.8);
    irisG.addColorStop(0, '#4f331c');
    irisG.addColorStop(0.65, '#3b2516');
    irisG.addColorStop(1, '#1a110b');
    ctx.fillStyle = irisG;
    ctx.beginPath(); ctx.arc(ex, 232, 5.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(ex, 232, 2.8, 0, Math.PI * 2); ctx.fill();
    // Crisp specular catchlights
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath(); ctx.arc(ex - 2.1, 229.8, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,218,0.65)';
    ctx.beginPath(); ctx.arc(ex + 2.2, 234.0, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Upper & lower eyelashes
    ctx.strokeStyle = '#18100b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(ex - 12.5, 231.5);
    ctx.quadraticCurveTo(ex, 224.2, ex + 12.5, 231.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42, 26, 20, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - 11, 234.8);
    ctx.quadraticCurveTo(ex, 239.2, ex + 11, 234.8);
    ctx.stroke();
  });

  // Sculpted upper & lower lips with cupid's bow & glossy lower highlight
  ctx.fillStyle = 'rgba(156, 82, 68, 0.42)';
  ctx.beginPath();
  ctx.moveTo(234, 330);
  ctx.quadraticCurveTo(248, 323, 256, 326);
  ctx.quadraticCurveTo(264, 323, 278, 330);
  ctx.quadraticCurveTo(256, 334, 234, 330);
  ctx.fill();

  ctx.fillStyle = 'rgba(176, 98, 86, 0.38)';
  ctx.beginPath();
  ctx.ellipse(256, 334.5, 16.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 214, 200, 0.25)';
  ctx.beginPath();
  ctx.ellipse(256, 334, 7.5, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6d3629';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(232, 330);
  ctx.quadraticCurveTo(256, 334.5, 280, 330);
  ctx.stroke();

  ctx.fillStyle = 'rgba(58, 30, 22, 0.24)';
  ctx.beginPath(); ctx.ellipse(256, 344, 11, 3.0, 0, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#5a4330';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 128;
    const w = 2 + Math.random() * 7;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(38,24,14,0.45)' : 'rgba(130,98,70,0.34)';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(28,18,10,0.32)' : 'rgba(145,112,82,0.22)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 3, 6 + Math.random() * 18);
  }
  return configureColorTexture(c, anisotropy, 2, 3);
}

function createPalmBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#7e6349';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 14) {
    ctx.fillStyle = 'rgba(42,30,18,0.42)';
    ctx.fillRect(0, y, 128, 4);
    ctx.fillStyle = 'rgba(195,168,132,0.22)';
    ctx.fillRect(0, y + 4, 128, 3);
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = 'rgba(55,38,24,0.2)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 4 + Math.random() * 8, 2);
  }
  return configureColorTexture(c, anisotropy, 1, 5);
}

function createPalmFrondTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  // Central golden-green spine / rachis
  const spineGrad = ctx.createLinearGradient(0, 512, 0, 0);
  spineGrad.addColorStop(0, '#5a6330');
  spineGrad.addColorStop(0.6, '#4f7a31');
  spineGrad.addColorStop(1, '#799c3c');
  ctx.strokeStyle = spineGrad;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(128, 508);
  ctx.quadraticCurveTo(128, 240, 128, 12);
  ctx.stroke();

  // Feathered individual leaflets along both sides (dense lush palm frond)
  const pairs = 36;
  for (let i = 1; i < pairs; i++) {
    const t = i / pairs;
    const y = 496 - t * 476;
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 120 + 14;
    const droop = 20 + t * 28;
    const gShift = Math.floor(t * 32);
    [-1, 1].forEach((side) => {
      const grad = ctx.createLinearGradient(128, y, 128 + side * span, y - droop);
      grad.addColorStop(0, `rgb(${40 + gShift * 0.4}, ${96 + gShift * 0.7}, 28)`);
      grad.addColorStop(0.68, `rgb(${64 + gShift * 0.75}, ${134 + gShift * 0.85}, 38)`);
      grad.addColorStop(1, `rgb(${112 + gShift * 0.65}, ${156 + gShift * 0.55}, 46)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(128, y + 6);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - droop * 0.35 - 11, 128 + side * span, y - droop);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - droop * 0.08 + 9, 128, y - 5);
      ctx.closePath();
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createLeafClusterTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  // Dark branching inner twigs for realistic backlit silhouettes
  ctx.strokeStyle = '#3b2919';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 228); ctx.lineTo(128, 74);
  ctx.moveTo(128, 174); ctx.lineTo(58, 114);
  ctx.moveTo(128, 158); ctx.lineTo(198, 102);
  ctx.moveTo(128, 124); ctx.lineTo(80, 68);
  ctx.moveTo(128, 120); ctx.lineTo(176, 66);
  ctx.stroke();

  // Dense multi-layered overlapping leaves with sunlit highlights & shaded interiors
  for (let i = 0; i < 126; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.pow(Math.random(), 0.58) * 102;
    const lx = 128 + Math.cos(ang) * rad;
    const ly = 122 + Math.sin(ang) * rad * 0.94;
    const rot = Math.atan2(ly - 135, lx - 128) + (Math.random() - 0.5) * 0.85;
    const rx = 16 + Math.random() * 14;
    const ry = 8.5 + Math.random() * 7.5;
    const depth = i / 126; // inner dark first, sunlit outer leaves on top
    const shade = 0.72 + depth * 0.42 - Math.min(1, rad / 125) * 0.12;
    const bright = Math.random();
    const r = Math.min(255, Math.floor((38 + bright * 54) * shade + 10));
    const g = Math.min(255, Math.floor((88 + bright * 74) * shade + 14));
    const b = Math.min(255, Math.floor((26 + bright * 28) * shade));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft midrib vein highlight
    ctx.strokeStyle = `rgba(218, 245, 148, ${0.18 + depth * 0.14})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72, 0); ctx.lineTo(rx * 0.72, 0);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createPineBoughTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = '#382719';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 244); ctx.lineTo(128, 18);
  ctx.stroke();
  for (let i = 0; i < 185; i++) {
    const t = i / 185;
    const y = 236 - t * 212;
    const spread = (1 - t * 0.62) * 108 + 16;
    const side = i % 2 === 0 ? -1 : 1;
    const r = 24 + Math.floor(Math.random() * 26 + t * 18);
    const g = 68 + Math.floor(Math.random() * 52 + t * 24);
    const b = 30 + Math.floor(Math.random() * 20);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = 3.6 + Math.random() * 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 + side * spread * (0.4 + Math.random() * 0.6), y - 14 - Math.random() * 26);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createGrassTuftTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  // Dense layered meadow grass clump with crisp tapered blades & sunlit tips
  for (let i = 0; i < 28; i++) {
    const bx = 14 + (i / 27) * 100 + (Math.random() - 0.5) * 6;
    const lean = (bx - 64) * 0.68 + (Math.random() - 0.5) * 32;
    const h = 44 + Math.random() * 76;
    const baseW = 3.4 + Math.random() * 2.4;
    const grad = ctx.createLinearGradient(bx, 128, bx + lean, 128 - h);
    grad.addColorStop(0, '#2a4719');
    grad.addColorStop(0.45, '#4e7d2b');
    grad.addColorStop(0.82, '#79a83f');
    grad.addColorStop(1, '#b6ca5e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - baseW, 128);
    ctx.quadraticCurveTo(bx + lean * 0.35 - baseW * 0.3, 128 - h * 0.55, bx + lean, 128 - h);
    ctx.quadraticCurveTo(bx + lean * 0.4 + baseW * 0.3, 128 - h * 0.55, bx + baseW, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createInteriorFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c4b8a2';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const s = Math.floor((Math.random() - 0.5) * 14);
      ctx.fillStyle = `rgb(${194 + s},${182 + s},${160 + s})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeStyle = 'rgba(84,74,60,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 62, 62);
    }
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(65,56,42,0.08)' : 'rgba(255,248,236,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return configureColorTexture(c, anisotropy, 3, 2);
}

function createInteriorWallTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(0, 0, 256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(130,115,92,0.16)');
  grad.addColorStop(0.55, 'rgba(232,223,208,0)');
  grad.addColorStop(0.84, 'rgba(92,80,64,0.22)');
  grad.addColorStop(1, 'rgba(68,58,45,0.46)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle wood baseboard band
  ctx.fillStyle = '#5c4b39';
  ctx.fillRect(0, 232, 256, 24);
  return configureColorTexture(c, anisotropy, 2, 1);
}

function createNormalMapFromCanvas(
  source: HTMLCanvasElement,
  anisotropy: number,
  strength = 2.0,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const w = source.width;
  const h = source.height;
  const srcCtx = source.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const lumAt = (x: number, y: number): number => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    const i = (cy * w + cx) * 4;
    return (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = (lumAt(x + 1, y) - lumAt(x - 1, y)) * strength;
      const gy = (lumAt(x, y + 1) - lumAt(x, y - 1)) * strength;
      let nx = -gx;
      let ny = -gy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  // Linear data map (never sRGB for normal maps!)
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = anisotropy;
  return tex;
}

function createSoftParticleSpriteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
  const concrete = createConcreteTexture(maxAniso);
  const terrainDetail = createTerrainDetailTexture(maxAniso);
  const terracottaRoof = createRoofTexture(maxAniso);
  const containerRed = createContainerTexture('#a93c31', 'rgba(65,18,14,0.38)', 'rgba(245,155,135,0.18)', maxAniso);
  const containerTeal = createContainerTexture('#2c7682', 'rgba(12,42,48,0.38)', 'rgba(145,220,235,0.18)', maxAniso);
  const containerYellow = createContainerTexture('#c58f2b', 'rgba(72,46,8,0.36)', 'rgba(255,232,162,0.2)', maxAniso);
  const crateWood = createCrateTexture(maxAniso);
  const glooWall = createGlooTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const clockFace = createClockFaceTexture(maxAniso);
  const fabricWeave = createFabricWeaveTexture(maxAniso);
  const vestMolle = createVestMolleTexture(maxAniso);
  const faceMap = createFaceTexture(maxAniso);
  const bark = createBarkTexture(maxAniso);
  const palmBark = createPalmBarkTexture(maxAniso);
  const palmFrond = createPalmFrondTexture(maxAniso);
  const leafCluster = createLeafClusterTexture(maxAniso);
  const pineBough = createPineBoughTexture(maxAniso);
  const grassTuft = createGrassTuftTexture(maxAniso);
  const interiorFloor = createInteriorFloorTexture(maxAniso);
  const interiorWall = createInteriorWallTexture(maxAniso);

  // Derive physically-calibrated linear Sobel normal maps from procedural heightfields
  const terrainNormal = createNormalMapFromCanvas(terrainDetail.image as HTMLCanvasElement, maxAniso, 2.2, 86, 86);
  const concreteNormal = createNormalMapFromCanvas(concrete.image as HTMLCanvasElement, maxAniso, 2.6, 2, 1);
  const roofNormal = createNormalMapFromCanvas(terracottaRoof.image as HTMLCanvasElement, maxAniso, 3.2, 3, 2);
  const barkNormal = createNormalMapFromCanvas(bark.image as HTMLCanvasElement, maxAniso, 3.6, 2, 3);
  const fabricNormal = createNormalMapFromCanvas(fabricWeave.image as HTMLCanvasElement, maxAniso, 2.1, 2, 2);
  const softParticleSprite = createSoftParticleSpriteTexture();

  return {
    concrete,
    terrainDetail,
    terracottaRoof,
    containerRed,
    containerTeal,
    containerYellow,
    crateWood,
    glooWall,
    contactShadow,
    clockFace,
    fabricWeave,
    vestMolle,
    faceMap,
    bark,
    palmBark,
    palmFrond,
    leafCluster,
    pineBough,
    grassTuft,
    interiorFloor,
    interiorWall,
    terrainNormal,
    concreteNormal,
    roofNormal,
    barkNormal,
    fabricNormal,
    softParticleSprite,
    dispose: () => {
      concrete.dispose();
      terrainDetail.dispose();
      terracottaRoof.dispose();
      containerRed.dispose();
      containerTeal.dispose();
      containerYellow.dispose();
      crateWood.dispose();
      glooWall.dispose();
      contactShadow.dispose();
      clockFace.dispose();
      fabricWeave.dispose();
      vestMolle.dispose();
      faceMap.dispose();
      bark.dispose();
      palmBark.dispose();
      palmFrond.dispose();
      leafCluster.dispose();
      pineBough.dispose();
      grassTuft.dispose();
      interiorFloor.dispose();
      interiorWall.dispose();
      terrainNormal.dispose();
      concreteNormal.dispose();
      roofNormal.dispose();
      barkNormal.dispose();
      fabricNormal.dispose();
      softParticleSprite.dispose();
    },
  };
}
