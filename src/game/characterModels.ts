import * as THREE from 'three';
import { OperatorRig } from './characters';
import { CharacterTextureSet } from './characterTextures';
import { ProceduralTextureSet } from './textures';
import { ALL_WEAPONS, CharacterId, WeaponId } from './types';

// =========================================================================
// ORGANIC ANATOMICAL SCULPTING HELPERS (Zero Boxes, Zero Glued Spheres)
// =========================================================================

/** Smooth clamped power helper so Math.pow never returns NaN */
function safePow(base: number, exp: number): number {
  return Math.pow(Math.max(0, base), exp);
}

/** Smooth elliptical loft along vertical stations (y=0 at top, descending to negative y) */
interface LimbStation {
  y: number;
  rx: number;
  rz: number;
  zOff?: number;
  xOff?: number;
}

function makeOrganicLimbGeo(stations: LimbStation[], radialSegs = 22): THREE.BufferGeometry {
  const rings = stations.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rings; i++) {
    const st = stations[i];
    const v = 1 - i / Math.max(1, rings - 1);
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const ang = u * Math.PI * 2;
      const x = Math.sin(ang) * st.rx + (st.xOff || 0);
      const z = Math.cos(ang) * st.rz + (st.zOff || 0);
      positions.push(x, st.y, z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Smooth female torso radius evaluation (shared by skin AND conforming tailored garments!) */
function evalTorsoPoint(
  yNorm: number, // 0 = pelvis bottom (y=0), 1 = neck base (y=0.52)
  angle: number, // 0 = +Z front, PI/2 = +X left, PI = -Z back
  bustScale = 1.0,
  radialOffset = 0
): [number, number, number] {
  const height = 0.53;
  const y = yNorm * height;

  // Sculpted hourglass width (rx) and depth (rz) along vertical profile
  let rx = 0.14;
  let rz = 0.1;
  if (yNorm < 0.2) {
    const t = yNorm / 0.2;
    rx = THREE.MathUtils.lerp(0.168, 0.126, Math.sin(t * Math.PI * 0.5));
    rz = THREE.MathUtils.lerp(0.114, 0.088, Math.sin(t * Math.PI * 0.5));
  } else if (yNorm < 0.44) {
    const t = (yNorm - 0.2) / 0.24;
    rx = THREE.MathUtils.lerp(0.126, 0.146, t);
    rz = THREE.MathUtils.lerp(0.088, 0.098, t);
  } else if (yNorm < 0.78) {
    const t = (yNorm - 0.44) / 0.34;
    rx = THREE.MathUtils.lerp(0.146, 0.178, Math.sin(t * Math.PI * 0.5));
    rz = THREE.MathUtils.lerp(0.098, 0.112, Math.sin(t * Math.PI * 0.5));
  } else if (yNorm < 0.91) {
    const t = (yNorm - 0.78) / 0.13;
    rx = THREE.MathUtils.lerp(0.178, 0.122, t * t);
    rz = THREE.MathUtils.lerp(0.112, 0.082, t * t);
  } else {
    const t = (yNorm - 0.91) / 0.09;
    rx = THREE.MathUtils.lerp(0.122, 0.048, t);
    rz = THREE.MathUtils.lerp(0.082, 0.046, t);
  }

  const sx = Math.sin(angle);
  const cz = Math.cos(angle);
  let x = sx * (rx + radialOffset);
  let z = cz * (rz + radialOffset);

  // Subtle lumbar spine curve (slight sway forward at waist, gentle S-curve back)
  const spineShiftZ = Math.sin(yNorm * Math.PI * 1.65) * 0.012 - (1 - yNorm) * 0.008;
  z += spineShiftZ;

  // Anatomically integrated bust contour (front hemisphere ONLY, smooth sternum valley, zero spheres!)
  if (cz > 0.05 && yNorm > 0.42 && yNorm < 0.86) {
    const vNorm = (yNorm - 0.64) / 0.22;
    const vBump = Math.exp(-vNorm * vNorm * 2.45);
    const lDist = (sx - 0.42) / 0.36;
    const rDist = (sx + 0.42) / 0.36;
    const lobe = Math.exp(-lDist * lDist * 2.1) + Math.exp(-rDist * rDist * 2.1);
    const push = 0.052 * bustScale * vBump * lobe * safePow(cz, 0.65);
    z += push;
    x += Math.sign(sx) * push * 0.08;
  }

  // Subtle sternum/pectoral flatness & delicate collarbone ridges at upper chest
  if (cz > 0.1 && yNorm > 0.82 && yNorm < 0.9) {
    const cRidge = Math.exp(-safePow((yNorm - 0.86) / 0.02, 2)) * (1 - Math.exp(-sx * sx * 14));
    z += cRidge * 0.007 * cz;
  }

  // Subtle back shoulder blades & spine groove
  if (cz < -0.2 && yNorm > 0.25 && yNorm < 0.85) {
    const spineGroove = Math.exp(-sx * sx * 28) * 0.008;
    z += spineGroove;
  }

  // Subtle lower-belly toned feminine curve & glute swell at bottom back
  if (cz > 0.2 && yNorm > 0.08 && yNorm < 0.3) {
    const belly = Math.exp(-safePow((yNorm - 0.17) / 0.09, 2)) * Math.exp(-sx * sx * 4);
    z += belly * 0.011;
  }
  if (cz < -0.15 && yNorm < 0.16) {
    const glute = Math.exp(-safePow((yNorm - 0.02) / 0.14, 2)) * Math.exp(-sx * sx * 2.2);
    z -= glute * 0.026;
  }

  return [x, y, z];
}

function makeSculptedTorsoOrGarmentGeo(
  yMinNorm: number,
  yMaxNorm: number,
  angStart = -Math.PI,
  angLen = Math.PI * 2,
  bustScale = 1.0,
  radialOffset = 0,
  vSegs = 26,
  uSegs = 36
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= vSegs; i++) {
    const t = i / vSegs;
    const yN = THREE.MathUtils.lerp(yMinNorm, yMaxNorm, t);
    for (let j = 0; j <= uSegs; j++) {
      const u = j / uSegs;
      const ang = angStart + u * angLen;
      const [x, y, z] = evalTorsoPoint(yN, ang, bustScale, radialOffset);
      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  const stride = uSegs + 1;
  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < uSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Smooth sculpted feminine hips/pelvis mesh (sits at y = 0.80..1.00) */
function makeSculptedPelvisGeo(radialOffset = 0): THREE.BufferGeometry {
  const stations: LimbStation[] = [
    { y: 0.99, rx: 0.144 + radialOffset, rz: 0.098 + radialOffset, zOff: -0.008 },
    { y: 0.95, rx: 0.166 + radialOffset, rz: 0.114 + radialOffset, zOff: -0.01 },
    { y: 0.89, rx: 0.18 + radialOffset, rz: 0.128 + radialOffset, zOff: -0.016 },
    { y: 0.84, rx: 0.172 + radialOffset, rz: 0.122 + radialOffset, zOff: -0.014 },
    { y: 0.79, rx: 0.135 + radialOffset, rz: 0.096 + radialOffset, zOff: -0.008 },
  ];
  return makeOrganicLimbGeo(stations, 28);
}

/**
 * True Anatomically Sculpted Feminine Head with FRONT-PROJECTED UV mapping!
 * - Jaw tapers naturally to a delicate V-chin (NO separate chin sphere!)
 * - Sculpted cheekbones, subtle brow ridge, recessed eye sockets, 3D nose & 3D lips!
 * - Front vertices (+Z) map linearly to our 1024x1024 painted face portraits (zero equirectangular warp!)
 */
function makeSculptedHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.106, 44, 34);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uvs = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Base feminine ovoid cranium proportions
    x *= 0.88;
    y *= 1.14;
    z *= 0.98;

    // Normalize relative coords around sphere center
    const ny = y / 0.12;
    const nx = x / 0.093;

    // Taper lower jawline cleanly into delicate feminine V-chin
    if (ny < 0.0) {
      const jt = Math.min(1, -ny);
      const narrow = 1 - jt * 0.34;
      x *= narrow;
      if (z > 0) {
        // Point chin gently forward
        const chinFwd = Math.exp(-nx * nx * 5.2) * safePow(jt, 1.45) * 0.016;
        z += chinFwd;
        // Slight vertical drop at exact chin center
        y -= Math.exp(-nx * nx * 5.0) * safePow(jt, 2.0) * 0.01;
      } else {
        // Slight underside jaw tuck
        z *= 1 - jt * 0.24;
      }
    }

    // Subtle facial plane sculpting on front half (+Z)
    if (z > 0.005) {
      const fMask = safePow(z / 0.1, 0.45);

      // Gentle cheekbone prominence (zygomatic fullness)
      const cheekL = Math.exp(-safePow((nx - 0.56) / 0.36, 2) - safePow((ny + 0.14) / 0.32, 2));
      const cheekR = Math.exp(-safePow((nx + 0.56) / 0.36, 2) - safePow((ny + 0.14) / 0.32, 2));
      z += (cheekL + cheekR) * 0.012 * fMask;

      // Subtle brow ridge
      const brow = Math.exp(-safePow((ny - 0.26) / 0.14, 2) - safePow(nx / 0.8, 2));
      z += brow * 0.008 * fMask;

      // Subtle recessed eye sockets for realistic eyelid shadow catching
      const sockL = Math.exp(-safePow((nx - 0.34) / 0.22, 2) - safePow((ny - 0.08) / 0.16, 2));
      const sockR = Math.exp(-safePow((nx + 0.34) / 0.22, 2) - safePow((ny - 0.08) / 0.16, 2));
      z -= (sockL + sockR) * 0.0075 * fMask;

      // Continuous sculpted delicate nose bridge & rounded tip!
      const nWidth = THREE.MathUtils.lerp(0.085, 0.14, Math.max(0, Math.min(1, (0.2 - ny) / 0.45)));
      const noseH = ny > -0.22 && ny < 0.24 ? Math.exp(-safePow(nx / nWidth, 2)) : 0;
      const noseSlope = ny > -0.22 && ny < 0.24 ? safePow(Math.max(0, (0.24 - ny) / 0.42), 1.35) * Math.sin(Math.min(1, Math.max(0, (ny + 0.22) / 0.16)) * Math.PI * 0.5) : 0;
      z += noseH * noseSlope * 0.025 * fMask;

      // Continuous sculpted feminine lips (upper Cupid's bow + fuller lower lip!)
      const lipX = Math.exp(-safePow(nx / 0.28, 2));
      const uLip = Math.exp(-safePow((ny + 0.38) / 0.06, 2)) * lipX;
      const lLip = Math.exp(-safePow((ny + 0.49) / 0.072, 2)) * lipX;
      const mouthGroove = Math.exp(-safePow((ny + 0.435) / 0.022, 2)) * lipX;
      z += (uLip * 0.01 + lLip * 0.013 - mouthGroove * 0.005) * fMask;
    }

    pos.setXYZ(i, x, y, z);

    // Front-projected planar UV mapping locked 1:1 to real photo-mapped face textures
    // (eye centers u=0.37/0.63 v=0.561, nose v=0.441, lips v=0.326).
    if (z > -0.008) {
      const u = THREE.MathUtils.clamp(0.5 + x / 0.244, 0.03, 0.97);
      const v = THREE.MathUtils.clamp(0.524 + y / 0.262, 0.03, 0.97);
      uvs.setXY(i, u, v);
    } else {
      // Back of head maps to clean neutral skin corner (always covered by hair!)
      uvs.setXY(i, 0.05, 0.05);
    }
  }

  pos.needsUpdate = true;
  uvs.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Silky flattened V-creased curved hair ribbon lock (replaces thick plastic round tubes!)
 * Textured with vertical strand albedo & anisotropic normal map.
 */
function makeHairRibbon(
  points: [number, number, number][],
  widthStart: number,
  widthEnd: number,
  thickness: number,
  mat: THREE.Material,
  tiltAngle = 0
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const segs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();

    // Build stable local cross-section basis
    side.copy(pt).setY(0);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize().cross(tan).normalize();
    if (side.lengthSq() < 0.0001) side.copy(up).cross(tan).normalize();
    norm.crossVectors(tan, side).normalize();

    // Slight manual twist/tilt
    if (tiltAngle !== 0) {
      const c = Math.cos(tiltAngle);
      const s = Math.sin(tiltAngle);
      const sx = side.x * c + norm.x * s;
      const sy = side.y * c + norm.y * s;
      const sz = side.z * c + norm.z * s;
      const nx = -side.x * s + norm.x * c;
      const ny = -side.y * s + norm.y * c;
      const nz = -side.z * s + norm.z * c;
      side.set(sx, sy, sz);
      norm.set(nx, ny, nz);
    }

    // Taper smoothly to wispy feather tip!
    const w = THREE.MathUtils.lerp(widthStart, widthEnd, safePow(t, 0.85)) * Math.sin(Math.min(1, t * 5) * Math.PI * 0.5);
    const th = thickness * (1 - t * 0.82);

    // 3-vertex arched ribbon profile (left edge, raised center ridge, right edge)
    const pL = pt.clone().addScaledVector(side, -w).addScaledVector(norm, -th * 0.45);
    const pC = pt.clone().addScaledVector(norm, th);
    const pR = pt.clone().addScaledVector(side, w).addScaledVector(norm, -th * 0.45);

    positions.push(pL.x, pL.y, pL.z, pC.x, pC.y, pC.z, pR.x, pR.y, pR.z);
    uvs.push(0, 1 - t, 0.5, 1 - t, 1, 1 - t);
  }

  for (let i = 0; i < segs; i++) {
    const row = i * 3;
    const nxt = row + 3;
    indices.push(row, nxt, row + 1, row + 1, nxt, nxt + 1);
    indices.push(row + 1, nxt + 1, row + 2, row + 2, nxt + 1, nxt + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/** Sculpted almond-toe contoured boot foot (NO boxy bricks!) */
function buildSculptedBootFoot(
  upperMat: THREE.Material,
  soleMat: THREE.Material,
  heelHeight: number,
  stiletto = false,
  toeTaper = 0.9
): THREE.Group {
  const foot = new THREE.Group();
  const length = 0.21;
  const segsZ = 14;
  const segsU = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsZ; i++) {
    const t = i / segsZ; // 0 = heel back, 1 = almond toe tip
    const z = THREE.MathUtils.lerp(-0.048, length - 0.048, t);
    // Smooth foot silhouette width & height curve
    const widthProfile = Math.sin(Math.min(1, t * 1.08) * Math.PI) * (0.044 + (t > 0.45 && t < 0.78 ? 0.004 : 0));
    const rx = Math.max(0.006, widthProfile * (t > 0.72 ? toeTaper : 1.0));
    const archLift = t > 0.22 && t < 0.65 ? Math.sin(((t - 0.22) / 0.43) * Math.PI) * heelHeight * 0.42 : 0;
    const baseBottom = -0.056 + (t < 0.28 ? 0 : THREE.MathUtils.lerp(heelHeight * 0.48, 0, Math.min(1, (t - 0.28) / 0.45)));
    const topY = t < 0.35
      ? THREE.MathUtils.lerp(0.015, 0.004, t / 0.35)
      : THREE.MathUtils.lerp(0.004, -0.036, safePow((t - 0.35) / 0.65, 1.15));

    for (let j = 0; j <= segsU; j++) {
      const u = j / segsU;
      const a = u * Math.PI * 2;
      const sx = Math.sin(a);
      const cy = Math.cos(a);
      const y = cy > 0 ? THREE.MathUtils.lerp(baseBottom + 0.018, topY, cy) : Math.max(-0.056, baseBottom + (cy + 1) * 0.012 + archLift);
      positions.push(sx * rx, y, z);
      uvs.push(u, t);
    }
  }

  const stride = segsU + 1;
  for (let i = 0; i < segsZ; i++) {
    for (let j = 0; j < segsU; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const bootGeo = new THREE.BufferGeometry();
  bootGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bootGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bootGeo.setIndex(indices);
  bootGeo.computeVertexNormals();
  bootGeo.computeBoundingSphere();

  const upper = new THREE.Mesh(bootGeo, upperMat);
  upper.castShadow = true;
  foot.add(upper);

  // Sleek front sole platform (grounded flush at y = -0.056 -> world y = 0!)
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.018, 16), soleMat);
  sole.scale.set(0.95, 1.0, 1.75);
  sole.position.set(0, -0.05, 0.095);
  foot.add(sole);

  if (stiletto) {
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.009, heelHeight + 0.022, 10), upperMat);
    heel.position.set(0, -0.056 + (heelHeight + 0.022) / 2, -0.024);
    foot.add(heel);
  } else {
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, heelHeight + 0.022, 12), soleMat);
    heel.scale.set(1.0, 1.0, 1.15);
    heel.position.set(0, -0.056 + (heelHeight + 0.022) / 2, -0.018);
    foot.add(heel);
  }

  return foot;
}

/** Smooth sculpted feminine hand (beveled rounded palm + thumb + 4 slender tapered fingers) */
function addSculptedFeminineHand(
  parent: THREE.Group,
  side: -1 | 1,
  yOffset: number,
  palmMat: THREE.Material,
  nailMat?: THREE.Material,
  fingerSkinMat?: THREE.Material
): void {
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 12), palmMat);
  palm.scale.set(0.92, 1.24, 0.56);
  palm.position.set(0, yOffset - 0.024, 0.004);
  palm.castShadow = true;
  parent.add(palm);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.034, 12), palmMat);
  wrist.position.set(0, yOffset + 0.01, 0);
  parent.add(wrist);

  const fMat = fingerSkinMat || palmMat;
  // Expressive thumb curving softly inward
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0078, 0.032, 6, 8), fMat);
  thumb.position.set(-side * 0.028, yOffset - 0.02, 0.016);
  thumb.rotation.z = side * 0.56;
  thumb.rotation.x = 0.25;
  parent.add(thumb);

  const fxArr = [-0.019, -0.0065, 0.0065, 0.019];
  const flArr = [0.031, 0.04, 0.037, 0.026];
  fxArr.forEach((fx, i) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0058, flArr[i], 6, 8), fMat);
    f.position.set(fx, yOffset - 0.062 - flArr[i] * 0.34, 0.008);
    f.rotation.x = 0.2 + i * 0.04;
    parent.add(f);
    if (nailMat) {
      const nail = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 6), nailMat);
      nail.scale.set(0.82, 0.65, 0.85);
      nail.position.set(fx, yOffset - 0.08 - flArr[i] * 0.52, 0.014);
      parent.add(nail);
    }
  });
}

/** Shared continuous wavy accordion-pleated skirt half (no floating gaps!) */
function makePleatedSkirtHalfGeo(
  angStart: number,
  angLen: number,
  flareAmt: number,
  pleatCount = 18
): THREE.BufferGeometry {
  const vSegs = 8;
  const uSegs = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= vSegs; i++) {
    const t = i / vSegs; // 0 = waist, 1 = bottom hem
    const y = THREE.MathUtils.lerp(0, -0.295, t);
    const baseRx = THREE.MathUtils.lerp(0.168, 0.255 + flareAmt, safePow(t, 0.92));
    const baseRz = THREE.MathUtils.lerp(0.118, 0.195 + flareAmt * 0.75, safePow(t, 0.92));
    const waveAmp = THREE.MathUtils.lerp(0.004, 0.022, t);

    for (let j = 0; j <= uSegs; j++) {
      const u = j / uSegs;
      const a = angStart + u * angLen;
      const ripple = Math.sin(a * pleatCount) * waveAmp;
      const x = Math.sin(a) * (baseRx + ripple);
      const z = Math.cos(a) * (baseRz + ripple * 0.8);
      positions.push(x, y, z);
      uvs.push(u, 1 - t);
    }
  }

  const stride = uSegs + 1;
  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < uSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Shared female sculpted head assembly */
function buildSculptedHead(
  faceMat: THREE.Material,
  skinMat: THREE.Material,
  earringMat?: THREE.Material
): THREE.Group {
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0);

  // Smooth slender tapered neck
  const neck = new THREE.Mesh(
    makeOrganicLimbGeo([
      { y: 0.06, rx: 0.041, rz: 0.042, zOff: -0.003 },
      { y: 0.0, rx: 0.042, rz: 0.043, zOff: -0.004 },
      { y: -0.055, rx: 0.054, rz: 0.05, zOff: -0.004 },
    ], 18),
    skinMat
  );
  neck.castShadow = true;
  headGroup.add(neck);

  // High-res sculpted head with front-projected 1024x1024 portrait UVs!
  const headMesh = new THREE.Mesh(makeSculptedHeadGeo(), faceMat);
  headMesh.position.set(0, 0.132, 0.004);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Small sculpted ears + optional stud earrings
  [-0.09, 0.09].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), skinMat);
    ear.scale.set(0.38, 1.08, 0.72);
    ear.position.set(ex, 0.125, -0.004);
    headGroup.add(ear);
    if (earringMat) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 8, 8), earringMat);
      stud.position.set(ex * 1.04, 0.107, 0.002);
      headGroup.add(stud);
    }
  });

  return headGroup;
}

/** Shared parachute assembly */
function buildParachute(accentHex: number): { parachuteGroup: THREE.Group; canopyMat: THREE.MeshStandardMaterial } {
  const parachuteGroup = new THREE.Group();
  parachuteGroup.position.set(0, 2.2, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.9, 1.15, 12, 1, true, 0, Math.PI * 2), canopyMat);
  canopy.position.y = 2.6; canopy.scale.set(1.15, 0.55, 0.7);
  const canopyCap = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), canopyMat);
  canopyCap.position.y = 2.55; canopyCap.scale.set(1.0, 0.38, 0.65);
  parachuteGroup.add(canopy, canopyCap);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x22262b });
  [[-1.8, -0.9], [1.8, -0.9], [-1.8, 0.9], [1.8, 0.9]].forEach(([lx, lz]) => {
    parachuteGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -0.6, 0),
      new THREE.Vector3(lx, 2.55, lz),
    ]), lineMat));
  });
  parachuteGroup.visible = false;
  return { parachuteGroup, canopyMat };
}

function attachWeaponMount(rightElbow: THREE.Group, createWeaponModel: (id: WeaponId) => THREE.Group) {
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.035, -0.23, 0.058);
  weaponMount.rotation.x = Math.PI / 2;
  rightElbow.add(weaponMount);

  const weaponMeshes = {} as Record<WeaponId, THREE.Group>;
  ALL_WEAPONS.forEach((id) => {
    const wm = createWeaponModel(id);
    weaponMeshes[id] = wm;
    weaponMount.add(wm);
  });

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.03, 0.72);
  weaponMount.add(muzzlePoint);

  const setActiveWeapon = (weapon: WeaponId) => {
    ALL_WEAPONS.forEach((k) => {
      weaponMeshes[k].visible = k === weapon;
    });
    muzzlePoint.position.set(0, 0.03, weapon === 'awm' ? 1.0 : weapon === 'mp40' || weapon === 'ump' ? 0.5 : 0.72);
  };
  setActiveWeapon('m4a1');

  return { weaponMount, weaponMeshes, muzzlePoint, setActiveWeapon };
}

function createContactShadow(baseTextures: ProceduralTextureSet): THREE.Mesh {
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({ map: baseTextures.contactShadow, transparent: true, depthWrite: false, opacity: 0.62 })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  return contactShadow;
}

// =========================================================================
// SHARED ORGANIC LEG STATIONS
// =========================================================================
const FEM_THIGH_STATIONS: LimbStation[] = [
  { y: 0.02, rx: 0.088, rz: 0.094 },
  { y: -0.1, rx: 0.084, rz: 0.091, zOff: 0.004 },
  { y: -0.24, rx: 0.072, rz: 0.076, zOff: 0.003 },
  { y: -0.37, rx: 0.056, rz: 0.058 },
  { y: -0.42, rx: 0.052, rz: 0.054 },
];

const FEM_CALF_STATIONS: LimbStation[] = [
  { y: 0.01, rx: 0.052, rz: 0.055 },
  { y: -0.09, rx: 0.059, rz: 0.064, zOff: -0.008 }, // sculpted athletic calf belly
  { y: -0.2, rx: 0.051, rz: 0.054, zOff: -0.006 },
  { y: -0.31, rx: 0.037, rz: 0.04, zOff: -0.003 },
  { y: -0.37, rx: 0.033, rz: 0.038 }, // slender Achilles ankle
];

const FEM_UPPER_ARM_STATIONS: LimbStation[] = [
  { y: 0.005, rx: 0.047, rz: 0.048 },
  { y: -0.06, rx: 0.044, rz: 0.045 },
  { y: -0.16, rx: 0.037, rz: 0.039 },
  { y: -0.24, rx: 0.033, rz: 0.034 },
];

const FEM_FOREARM_STATIONS: LimbStation[] = [
  { y: 0.01, rx: 0.034, rz: 0.035 },
  { y: -0.06, rx: 0.036, rz: 0.037, zOff: 0.002 },
  { y: -0.16, rx: 0.027, rz: 0.028 },
  { y: -0.225, rx: 0.023, rz: 0.024 },
];

// =========================================================================
// CHARACTER 1: STELLA (Commander — Pink/Black Tactical Idol)
// Exact match to /assets/aistudio/images__1__05d2e599.jpeg
// =========================================================================
function createStellaModel(
  charTex: CharacterTextureSet,
  baseTex: ProceduralTextureSet,
  createWeaponModel: (id: WeaponId) => THREE.Group
): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c7bf,
    normalMap: charTex.skinNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.14,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xf6dcd6),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: charTex.stellaFace,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.15,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xf4c8c0),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: charTex.hairSilver,
    normalMap: charTex.hairNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.48,
    metalness: 0.05,
    clearcoat: 0.12,
    clearcoatRoughness: 0.52,
    side: THREE.DoubleSide,
  });
  const beretMat = new THREE.MeshPhysicalMaterial({
    color: 0x16161d,
    roughness: 0.78,
    metalness: 0.05,
    sheen: 0.55,
    sheenRoughness: 0.65,
  });
  const blouseMat = new THREE.MeshPhysicalMaterial({
    map: charTex.stellaBlouse,
    roughness: 0.58,
    metalness: 0.02,
    sheen: 0.35,
    side: THREE.DoubleSide,
  });
  const plaidMat = new THREE.MeshPhysicalMaterial({
    map: charTex.stellaPlaid,
    roughness: 0.62,
    metalness: 0.02,
    sheen: 0.32,
    side: THREE.DoubleSide,
  });
  const corsetMat = new THREE.MeshPhysicalMaterial({
    map: charTex.stellaCorset,
    roughness: 0.28,
    metalness: 0.24,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide,
  });
  const patentBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x121218,
    roughness: 0.16,
    metalness: 0.28,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55,
  });
  const skirtBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x141218,
    roughness: 0.44,
    metalness: 0.14,
    sheen: 0.38,
    side: THREE.DoubleSide,
  });
  const pinkMat = new THREE.MeshPhysicalMaterial({ color: 0xec4899, roughness: 0.38, metalness: 0.1, sheen: 0.45, side: THREE.DoubleSide });
  const redLaceMat = new THREE.MeshStandardMaterial({ color: 0xc81e56, roughness: 0.42, metalness: 0.12 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf9f5f7, roughness: 0.52, side: THREE.DoubleSide });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.5 });

  const contactShadow = createContactShadow(baseTex);
  root.add(contactShadow);

  // Sculpted pelvis underneath skirt
  const pelvis = new THREE.Mesh(makeSculptedPelvisGeo(), patentBlackMat);
  bodyGroup.add(pelvis);

  // --- Seamless Continuous Asymmetrical Accordion-Pleated Skirt! ---
  const skirt = new THREE.Group();
  skirt.position.set(0, 0.962, 0);
  bodyGroup.add(skirt);

  // Left half (+X, viewer right) = pink/magenta/white plaid
  const skirtPlaid = new THREE.Mesh(makePleatedSkirtHalfGeo(0.08, Math.PI * 0.92, 0.0, 20), plaidMat);
  skirtPlaid.castShadow = true;
  // Right half (-X, viewer left) = dynamic flared black pleated
  const skirtBlack = new THREE.Mesh(makePleatedSkirtHalfGeo(-Math.PI, Math.PI * 1.08, 0.055, 22), skirtBlackMat);
  skirtBlack.castShadow = true;
  skirt.add(skirtPlaid, skirtBlack);

  // Wide contoured black tactical waist belt + sculpted silver rectangular buckle + dangling straps
  const belt = new THREE.Mesh(makeOrganicLimbGeo([
    { y: 0.036, rx: 0.156, rz: 0.106, zOff: -0.008 },
    { y: -0.032, rx: 0.172, rz: 0.118, zOff: -0.01 },
  ], 28), patentBlackMat);
  belt.position.set(0, 0.958, 0);
  bodyGroup.add(belt);

  const buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.018), silverMat);
  buckleFrame.position.set(0, 0.958, 0.115);
  const buckleHole = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.048, 0.022), patentBlackMat);
  buckleHole.position.set(0, 0.958, 0.116);
  const buckleProng = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.024), silverMat);
  buckleProng.position.set(0, 0.958, 0.118);
  bodyGroup.add(buckleFrame, buckleHole, buckleProng);

  const beltTail = new THREE.Group();
  beltTail.position.set(0.05, 0.935, 0.114);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.009), patentBlackMat);
  t1.position.set(0, -0.13, 0);
  t1.rotation.z = 0.22;
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.25, 0.009), patentBlackMat);
  t2.position.set(0.088, -0.115, -0.018);
  t2.rotation.z = 0.4;
  const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.044, 4), patentBlackMat);
  tTip.position.set(0.034, -0.275, 0);
  tTip.rotation.z = Math.PI + 0.22;
  beltTail.add(t1, t2, tTip);
  bodyGroup.add(beltTail);

  // --- Sculpted Organic Bare Legs + Over-the-Knee Glossy Patent Heeled Boots ---
  const buildStellaLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.84, 0);

    // Full organic bare thigh (visible above over-the-knee boot cuff)
    const thigh = new THREE.Mesh(makeOrganicLimbGeo(FEM_THIGH_STATIONS, 22), skinMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Glossy patent thigh-high boot upper shaft hugging thigh exactly (+0.0045 offset!)
    const bootThigh = new THREE.Mesh(makeOrganicLimbGeo([
      { y: -0.18, rx: 0.083, rz: 0.087, zOff: 0.004 },
      { y: -0.28, rx: 0.071, rz: 0.075, zOff: 0.002 },
      { y: -0.42, rx: 0.056, rz: 0.058 },
    ], 22), patentBlackMat);
    bootThigh.castShadow = true;
    hip.add(bootThigh);

    const cuffTrim = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.006, 8, 22), patentBlackMat);
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.set(0, -0.182, 0.004);
    hip.add(cuffTrim);

    // Signature magenta lacing on upper outer RIGHT boot (-X)
    if (side === -1) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.2, 0.026), redLaceMat);
      strip.position.set(-0.076, -0.29, 0.004);
      hip.add(strip);
      for (let i = 0; i < 7; i++) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.0065, 0.032), pinkMat);
        tie.position.set(-0.077, -0.2 - i * 0.028, 0.004);
        tie.rotation.x = i % 2 === 0 ? 0.36 : -0.36;
        hip.add(tie);
      }
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.41, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), patentBlackMat));
    const calf = new THREE.Mesh(makeOrganicLimbGeo(FEM_CALF_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.004, rz: s.rz + 0.004 })), 22), patentBlackMat);
    calf.castShadow = true;
    knee.add(calf);

    // Twin metallic ankle buckles
    [-0.24, -0.295].forEach((by) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 8, 18), patentBlackMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, by, -0.004);
      const metal = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.02, 0.024), silverMat);
      metal.position.set(side * 0.046, by, 0);
      knee.add(strap, metal);
    });

    const foot = buildSculptedBootFoot(patentBlackMat, skirtBlackMat, 0.068, true, 0.82);
    foot.position.set(0, -0.37, 0);
    knee.add(foot);

    return { hip, knee };
  };

  const lLeg = buildStellaLeg(1);
  const rLeg = buildStellaLeg(-1);
  bodyGroup.add(lLeg.hip, rLeg.hip);

  // --- Continuous Sculpted Bare-Midriff Torso + Conforming Blouse + Laced Corset + Tie ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.96, 0);
  bodyGroup.add(torsoGroup);

  const torsoSkin = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0, 1, -Math.PI, Math.PI * 2, 1.05, 0), skinMat);
  torsoSkin.castShadow = true;
  torsoSkin.receiveShadow = true;
  torsoGroup.add(torsoSkin);

  // Conforming pink & white striped sleeveless blouse (wraps torso seamlessly from yNorm 0.25..0.90!)
  const blouse = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.28, 0.88, -Math.PI, Math.PI * 2, 1.05, 0.0055), blouseMat);
  blouse.castShadow = true;
  torsoGroup.add(blouse);

  // Glossy black laced corset vest conforming tightly over mid-torso (yNorm 0.22..0.58!)
  const corset = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.23, 0.56, -Math.PI, Math.PI * 2, 1.05, 0.0105), corsetMat);
  corset.castShadow = true;
  torsoGroup.add(corset);

  // Crisp white pointed shirt-hem peeking neatly under corset above bare midriff
  [-0.062, 0.062].forEach((hx) => {
    const hem = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.068, 4), whiteMat);
    hem.rotation.x = Math.PI;
    hem.rotation.y = Math.PI / 4;
    hem.scale.set(1.05, 1, 0.45);
    hem.position.set(hx, 0.112, 0.095);
    torsoGroup.add(hem);
  });

  // Shoulder corset straps hugging collarbone cleanly
  [-0.118, 0.118].forEach((sx) => {
    const strap = makeHairRibbon([
      [sx * 0.9, 0.3, 0.115],
      [sx, 0.455, 0.04],
      [sx * 0.95, 0.44, -0.06],
      [sx * 0.85, 0.3, -0.115],
    ], 0.019, 0.019, 0.005, patentBlackMat);
    torsoGroup.add(strap);
  });

  // Crisp popped pink-white striped collar wrapping neck
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.088, 0.068, 20, 1, true, Math.PI * 0.38, Math.PI * 1.24),
    blouseMat
  );
  collar.position.set(0, 0.5, -0.004);
  const cPointL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.065, 3), blouseMat);
  cPointL.position.set(0.052, 0.488, 0.056);
  cPointL.rotation.set(0.4, 0.6, -2.5);
  const cPointR = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.065, 3), blouseMat);
  cPointR.position.set(-0.052, 0.488, 0.056);
  cPointR.rotation.set(0.4, -0.6, 2.5);
  torsoGroup.add(collar, cPointL, cPointR);

  // Curved black ribbon necktie draped tightly down front of chest!
  const tie = makeHairRibbon([
    [0, 0.468, 0.072],
    [0.008, 0.4, 0.135],
    [0.016, 0.31, 0.155],
    [0.022, 0.21, 0.132],
    [0.026, 0.145, 0.12],
  ], 0.018, 0.024, 0.005, patentBlackMat);
  const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), patentBlackMat);
  tieKnot.scale.set(1.0, 1.15, 0.72);
  tieKnot.position.set(0, 0.465, 0.076);
  torsoGroup.add(tie, tieKnot);

  // --- Sculpted Head + Layered Silky Silver Bob + Tilted Black Beret + Star Badge + Boom Mic ---
  const headGroup = buildSculptedHead(faceMat, skinMat);
  torsoGroup.add(headGroup);

  // Full layered silver-white bob hair cap + 18 silky ribbon locks curving under jawline & covering temples!
  const bobCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.116, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  bobCap.scale.set(0.97, 1.09, 1.06);
  bobCap.position.set(0, 0.144, -0.012);
  headGroup.add(bobCap);

  // Back fullness ribbons
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.28;
    headGroup.add(makeHairRibbon([
      [Math.sin(a) * 0.072, 0.22, -Math.cos(a) * 0.058],
      [Math.sin(a) * 0.118, 0.12, -Math.cos(a) * 0.106],
      [Math.sin(a) * 0.094, 0.022, -Math.cos(a) * 0.08],
    ], 0.036, 0.01, 0.01, hairMat));
  }
  // Dense cheek-framing bob locks & layered side-swept bangs
  headGroup.add(
    makeHairRibbon([[-0.078, 0.212, 0.04], [-0.11, 0.12, 0.048], [-0.078, 0.018, 0.045]], 0.034, 0.008, 0.009, hairMat),
    makeHairRibbon([[0.078, 0.212, 0.04], [0.11, 0.12, 0.048], [0.078, 0.018, 0.045]], 0.034, 0.008, 0.009, hairMat),
    makeHairRibbon([[-0.064, 0.222, 0.058], [-0.095, 0.16, 0.084], [-0.098, 0.072, 0.074]], 0.03, 0.006, 0.008, hairMat),
    makeHairRibbon([[0.064, 0.222, 0.058], [0.095, 0.16, 0.084], [0.098, 0.072, 0.074]], 0.03, 0.006, 0.008, hairMat),
    makeHairRibbon([[-0.035, 0.232, 0.074], [-0.068, 0.184, 0.102], [-0.08, 0.132, 0.094]], 0.028, 0.006, 0.008, hairMat),
    makeHairRibbon([[0.035, 0.232, 0.074], [0.068, 0.184, 0.102], [0.08, 0.132, 0.094]], 0.028, 0.006, 0.008, hairMat),
    makeHairRibbon([[-0.008, 0.234, 0.084], [-0.03, 0.2, 0.108], [-0.046, 0.172, 0.106]], 0.024, 0.005, 0.007, hairMat),
    makeHairRibbon([[0.012, 0.234, 0.084], [0.034, 0.2, 0.108], [0.05, 0.174, 0.105]], 0.024, 0.005, 0.007, hairMat)
  );

  // Sculpted angled black military beret tilted onto right side (-X) with crisp star badge!
  const beretGroup = new THREE.Group();
  beretGroup.position.set(-0.024, 0.242, 0.008);
  beretGroup.rotation.z = 0.29;
  beretGroup.rotation.x = -0.06;
  const beretCrown = new THREE.Mesh(new THREE.SphereGeometry(0.128, 28, 16), beretMat);
  beretCrown.scale.set(1.16, 0.42, 1.12);
  beretCrown.castShadow = true;
  const beretBand = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.015, 10, 28), patentBlackMat);
  beretBand.rotation.x = Math.PI / 2;
  beretBand.position.set(0.01, -0.024, 0);
  const badgeStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), silverMat);
  badgeStar.scale.set(0.55, 1.0, 0.9);
  badgeStar.position.set(-0.114, -0.01, 0.045);
  const badgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0038, 6, 16), pinkMat);
  badgeRing.rotation.y = Math.PI / 2;
  badgeRing.position.set(-0.117, -0.01, 0.045);
  beretGroup.add(beretCrown, beretBand, badgeStar, badgeRing);
  headGroup.add(beretGroup);

  // Comms earpiece + curved boom microphone on right cheek (-X)
  const earPiece = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 14), patentBlackMat);
  earPiece.rotation.z = Math.PI / 2;
  earPiece.position.set(-0.104, 0.118, 0.02);
  const boom = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.105, 0.112, 0.026),
    new THREE.Vector3(-0.088, 0.075, 0.074),
    new THREE.Vector3(-0.03, 0.07, 0.112),
  ]), 12, 0.0036, 8, false), patentBlackMat);
  const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), silverMat);
  micTip.position.set(-0.028, 0.07, 0.114);
  headGroup.add(earPiece, boom, micTip);

  // --- Sculpted Organic Arms (Right bare + armband; Left elbow-length glossy opera glove + ruffled pink cuff!) ---
  const buildStellaArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.158, 0.432, -0.004);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), skinMat);
    deltoid.scale.set(1.06, 1.05, 0.96);
    deltoid.position.set(side * -0.004, -0.006, 0);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(makeOrganicLimbGeo(FEM_UPPER_ARM_STATIONS, 20), skinMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    if (side === -1) {
      const armband = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.043, 0.036, 18), patentBlackMat);
      armband.position.y = -0.092;
      shoulder.add(armband);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.24, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), skinMat));
    if (side === 1) {
      const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.052, 20, 1, true), pinkMat);
      cuff.position.y = -0.012;
      const gloveFore = new THREE.Mesh(makeOrganicLimbGeo(FEM_FOREARM_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.002, rz: s.rz + 0.002 })), 20), patentBlackMat);
      gloveFore.castShadow = true;
      elbow.add(cuff, gloveFore);
      addSculptedFeminineHand(elbow, side, -0.222, patentBlackMat);
    } else {
      const forearm = new THREE.Mesh(makeOrganicLimbGeo(FEM_FOREARM_STATIONS, 20), skinMat);
      forearm.castShadow = true;
      elbow.add(forearm);
      addSculptedFeminineHand(elbow, side, -0.222, skinMat, pinkMat);
    }

    return { shoulder, elbow };
  };

  const lArm = buildStellaArm(1);
  const rArm = buildStellaArm(-1);
  torsoGroup.add(lArm.shoulder, rArm.shoulder);

  const { weaponMount, weaponMeshes, muzzlePoint, setActiveWeapon } = attachWeaponMount(rArm.elbow, createWeaponModel);
  const { parachuteGroup, canopyMat } = buildParachute(0xec4899);
  root.add(parachuteGroup);

  return {
    root,
    bodyGroup,
    torsoGroup,
    leftLeg: lLeg.hip,
    rightLeg: rLeg.hip,
    leftKnee: lLeg.knee,
    rightKnee: rLeg.knee,
    leftArm: lArm.shoulder,
    rightArm: rArm.shoulder,
    leftElbow: lArm.elbow,
    rightElbow: rArm.elbow,
    headGroup,
    skirt,
    beltTail,
    characterId: 'stella',
    weaponMeshes,
    weaponMount,
    muzzlePoint,
    parachuteGroup,
    contactShadow,
    hitFlashMats: [corsetMat, blouseMat, skirtBlackMat],
    setOutfit: (_v, _s, a) => { canopyMat.color.setHex(a); },
    setSkinTone: (skinHex, hairHex) => {
      skinMat.color.setHex(skinHex);
      if (hairHex !== undefined) hairMat.color.setHex(hairHex);
    },
    setActiveWeapon,
  };
}

// =========================================================================
// CHARACTER 2: IRIS (Cyber Pink/Blue Tracker)
// Exact match to /assets/aistudio/FF_Iris_1297c1f7.png
// =========================================================================
function createIrisModel(
  charTex: CharacterTextureSet,
  baseTex: ProceduralTextureSet,
  createWeaponModel: (id: WeaponId) => THREE.Group
): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5c3b5,
    normalMap: charTex.skinNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.14,
    sheenColor: new THREE.Color(0xf6dbd0),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: charTex.irisFace,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.15,
  });
  const hairSilverMat = new THREE.MeshPhysicalMaterial({
    map: charTex.hairSilver,
    normalMap: charTex.hairNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.48,
    metalness: 0.05,
    clearcoat: 0.12,
    side: THREE.DoubleSide,
  });
  const hairPinkMat = new THREE.MeshPhysicalMaterial({
    map: charTex.hairPink,
    normalMap: charTex.hairNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.18,
    side: THREE.DoubleSide,
  });
  const pinkLatexMat = new THREE.MeshPhysicalMaterial({
    map: charTex.irisTop,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.0,
    side: THREE.DoubleSide,
  });
  const jacketBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x2152c7,
    roughness: 0.32,
    metalness: 0.28,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });
  const magentaMat = new THREE.MeshPhysicalMaterial({
    color: 0xe62678,
    roughness: 0.28,
    metalness: 0.24,
    clearcoat: 0.58,
    side: THREE.DoubleSide,
  });
  const pantsBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b479e,
    roughness: 0.46,
    metalness: 0.14,
    sheen: 0.34,
  });
  const tealBeltMat = new THREE.MeshStandardMaterial({ color: 0x197b96, roughness: 0.42, metalness: 0.22 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.18, metalness: 0.94, envMapIntensity: 1.5 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x171722, roughness: 0.48, metalness: 0.18 });
  const plushWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f4f9, roughness: 0.9 });

  const contactShadow = createContactShadow(baseTex);
  root.add(contactShadow);

  // Pelvis in royal-blue tactical pants
  const pelvis = new THREE.Mesh(makeSculptedPelvisGeo(0.005), pantsBlueMat);
  bodyGroup.add(pelvis);

  // Straight teal waist belt + diagonal cross-body hip belt + silver cobra buckle
  const waistBelt = new THREE.Mesh(makeOrganicLimbGeo([
    { y: 0.025, rx: 0.165, rz: 0.113, zOff: -0.008 },
    { y: -0.025, rx: 0.172, rz: 0.119, zOff: -0.01 },
  ], 26), tealBeltMat);
  waistBelt.position.set(0, 0.952, 0);
  const cobra = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.042, 0.022), silverMat);
  cobra.position.set(0, 0.952, 0.118);
  // Contoured diagonal teal hip strap hugging pelvis tightly (NO sticking-out torus!)
  const diagBelt = new THREE.Mesh(makeOrganicLimbGeo([
    { y: 0.02, rx: 0.175, rz: 0.123, zOff: -0.01 },
    { y: -0.02, rx: 0.182, rz: 0.128, zOff: -0.012 },
  ], 28), tealBeltMat);
  diagBelt.position.set(0, 0.895, 0);
  diagBelt.rotation.z = -0.18;
  bodyGroup.add(waistBelt, cobra, diagBelt);

  // Adorable detailed plush white-and-pink teddy bear keychain on RIGHT hip (-X)!
  const teddy = new THREE.Group();
  teddy.position.set(-0.178, 0.89, 0.088);
  teddy.rotation.set(0, -0.32, 0.18);
  const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), plushWhiteMat);
  tHead.position.y = 0.04;
  const tEarL = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), hairPinkMat);
  tEarL.position.set(0.024, 0.068, 0);
  const tEarR = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), plushWhiteMat);
  tEarR.position.set(-0.024, 0.068, 0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111118 });
  const tEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), eyeMat);
  tEyeL.position.set(0.012, 0.042, 0.033);
  const tEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), eyeMat);
  tEyeR.position.set(-0.012, 0.042, 0.033);
  const tNose = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), eyeMat);
  tNose.position.set(0, 0.032, 0.036);
  const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), plushWhiteMat);
  tBody.scale.set(0.95, 1.15, 0.85);
  const tBandana = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.03, 6), blackMat);
  tBandana.rotation.x = Math.PI;
  tBandana.position.set(0, 0.015, 0.018);
  const tArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.02, 6, 8), hairPinkMat);
  tArmL.position.set(0.028, 0.006, 0.012);
  tArmL.rotation.z = 0.6;
  const tArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.02, 6, 8), plushWhiteMat);
  tArmR.position.set(-0.028, 0.006, 0.012);
  tArmR.rotation.z = -0.6;
  const tLegL = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.02, 6, 8), plushWhiteMat);
  tLegL.position.set(0.014, -0.042, 0.008);
  const tLegR = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.02, 6, 8), hairPinkMat);
  tLegR.position.set(-0.014, -0.042, 0.008);
  teddy.add(tHead, tEarL, tEarR, tEyeL, tEyeR, tNose, tBody, tBandana, tArmL, tArmR, tLegL, tLegR);
  bodyGroup.add(teddy);

  // --- Sculpted Royal-Blue 3/4 Capri Pants + Bare Shins + Zip-Front Boots ---
  const buildIrisLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.835, 0);

    const thigh = new THREE.Mesh(makeOrganicLimbGeo(FEM_THIGH_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.004, rz: s.rz + 0.004 })), 22), pantsBlueMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Left thigh (+X): strapped teal utility belt + silver buckle + metallic pink-handled kunai!
    if (side === 1) {
      const thStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.042, 20), tealBeltMat);
      thStrap.position.y = -0.17;
      const thBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.036, 0.018), silverMat);
      thBuckle.position.set(0, -0.17, 0.08);
      const kunaiHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.08, 8), magentaMat);
      kunaiHandle.position.set(0.088, -0.12, 0);
      const kunaiRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), silverMat);
      kunaiRing.position.set(0.088, -0.07, 0);
      const kunaiBlade = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.145, 4), silverMat);
      kunaiBlade.rotation.x = Math.PI;
      kunaiBlade.position.set(0.088, -0.225, 0);
      hip.add(thStrap, thBuckle, kunaiHandle, kunaiRing, kunaiBlade);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.41, 0);
    hip.add(knee);

    // Capri hem + signature circular magenta knee medallion
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), pantsBlueMat));
    const capriHem = new THREE.Mesh(makeOrganicLimbGeo([
      { y: 0.01, rx: 0.058, rz: 0.06 },
      { y: -0.065, rx: 0.062, rz: 0.064, zOff: -0.004 },
    ], 20), pantsBlueMat);
    const magRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 8, 16), silverMat);
    magRing.position.set(0, -0.052, 0.062);
    const magDot = new THREE.Mesh(new THREE.CircleGeometry(0.014, 14), magentaMat);
    magDot.position.set(0, -0.052, 0.064);
    knee.add(capriHem, magRing, magDot);

    // Bare sculpted calf showing cleanly between capri hem & boot top!
    const bareCalf = new THREE.Mesh(makeOrganicLimbGeo(FEM_CALF_STATIONS, 22), skinMat);
    knee.add(bareCalf);

    // Mid-calf royal-blue boot shaft
    const bootShaft = new THREE.Mesh(makeOrganicLimbGeo([
      { y: -0.175, rx: 0.058, rz: 0.06, zOff: -0.006 },
      { y: -0.26, rx: 0.047, rz: 0.05, zOff: -0.004 },
      { y: -0.37, rx: 0.039, rz: 0.044 },
    ], 22), jacketBlueMat);
    bootShaft.castShadow = true;
    knee.add(bootShaft);

    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.19, 0.012), silverMat);
    zip.position.set(0, -0.275, 0.05);
    knee.add(zip);

    if (side === -1) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.057, 0.044, 20), tealBeltMat);
      cuff.position.set(0, -0.19, -0.005);
      const bMetal = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.034, 0.018), silverMat);
      bMetal.position.set(0, -0.19, 0.056);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.0045, 6, 20), magentaMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, -0.166, -0.005);
      knee.add(cuff, bMetal, rim);
    } else {
      // Left boot (+X): signature open flared magenta-lined folded collar!
      const flare = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.088, 18, 1, true), magentaMat);
      flare.rotation.x = Math.PI;
      flare.position.set(0.006, -0.23, -0.004);
      const tealAnk = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.051, 0.024, 18), tealBeltMat);
      tealAnk.position.set(0, -0.285, -0.004);
      knee.add(flare, tealAnk);
    }

    const foot = buildSculptedBootFoot(jacketBlueMat, blackMat, 0.042, false, 0.88);
    foot.position.set(0, -0.37, 0);
    knee.add(foot);

    return { hip, knee };
  };

  const lLeg = buildIrisLeg(1);
  const rLeg = buildIrisLeg(-1);
  bodyGroup.add(lLeg.hip, rLeg.hip);

  // --- Continuous Sculpted Bare-Midriff Torso + Glossy Latex Pink Top + Conforming Open Blue/Magenta Jacket ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.96, 0);
  bodyGroup.add(torsoGroup);

  const torsoSkin = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0, 1, -Math.PI, Math.PI * 2, 1.05, 0), skinMat);
  torsoSkin.castShadow = true;
  torsoSkin.receiveShadow = true;
  torsoGroup.add(torsoSkin);

  // Tiny pink cyber waist code tattoo (+X)
  const tattoo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.028),
    new THREE.MeshBasicMaterial({ map: charTex.irisBellyTattoo, transparent: true, depthWrite: false })
  );
  tattoo.position.set(0.068, 0.165, 0.095);
  tattoo.rotation.y = 0.52;
  torsoGroup.add(tattoo);

  // Conforming glossy hot-pink latex crop top!
  const latexTop = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.45, 0.8, -Math.PI, Math.PI * 2, 1.05, 0.0065), pinkLatexMat);
  latexTop.castShadow = true;
  torsoGroup.add(latexTop);

  // Diagonal pink collarbone straps across left chest (+X)
  [0.032, 0.072].forEach((sx) => {
    const cStrap = makeHairRibbon([
      [sx * 0.7, 0.39, 0.115],
      [sx, 0.452, 0.078],
      [sx * 0.95, 0.475, 0.02],
    ], 0.009, 0.009, 0.004, pinkLatexMat);
    torsoGroup.add(cStrap);
  });

  // Conforming open royal-blue & magenta cropped cyber jacket (wraps seamlessly around back & sides!)
  const jacketBackShell = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.08, 0.9, Math.PI * 0.25, Math.PI * 1.5, 1.05, 0.015), jacketBlueMat);
  jacketBackShell.castShadow = true;
  torsoGroup.add(jacketBackShell);

  // Front open lapels lined in glowing magenta trim
  [-1, 1].forEach((s) => {
    const lapel = makeHairRibbon([
      [s * 0.12, 0.47, 0.06],
      [s * 0.145, 0.33, 0.105],
      [s * 0.145, 0.18, 0.092],
      [s * 0.18, 0.03, 0.068],
    ], 0.02, 0.015, 0.006, magentaMat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.034, 0.115), magentaMat);
    pad.position.set(s * 0.168, 0.465, -0.004);
    pad.rotation.z = -s * 0.32;
    torsoGroup.add(lapel, pad);
  });

  // High magenta collar + black choker necklace with silver buckle
  const highCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.085, 0.072, 22, 1, true, Math.PI * 0.38, Math.PI * 1.24),
    magentaMat
  );
  highCollar.position.set(0, 0.502, -0.006);
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.007, 8, 22), blackMat);
  choker.rotation.x = Math.PI / 2;
  choker.position.set(0, 0.525, -0.002);
  const chBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.014), silverMat);
  chBuckle.position.set(0, 0.525, 0.044);
  torsoGroup.add(highCollar, choker, chBuckle);

  // --- Sculpted Head + Silky Silver/Pink Layered Bob + Lush Sweeping Hot-Pink Side Ponytail ---
  const headGroup = buildSculptedHead(faceMat, skinMat);
  torsoGroup.add(headGroup);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.66),
    hairSilverMat
  );
  hairCap.scale.set(0.97, 1.08, 1.04);
  hairCap.position.set(0, 0.144, -0.012);
  headGroup.add(hairCap);

  // Full layered silver bob + vibrant hot-pink streak ribbons framing forehead & cheeks!
  headGroup.add(
    makeHairRibbon([[0.0, 0.232, 0.072], [-0.036, 0.186, 0.108], [-0.068, 0.128, 0.096]], 0.028, 0.006, 0.008, hairSilverMat),
    makeHairRibbon([[0.018, 0.232, 0.076], [0.056, 0.188, 0.104], [0.088, 0.122, 0.088]], 0.028, 0.006, 0.008, hairSilverMat),
    makeHairRibbon([[-0.032, 0.228, 0.068], [-0.082, 0.168, 0.094], [-0.1, 0.082, 0.074]], 0.026, 0.006, 0.008, hairPinkMat),
    makeHairRibbon([[-0.058, 0.214, 0.05], [-0.108, 0.138, 0.06], [-0.114, 0.052, 0.04]], 0.024, 0.005, 0.007, hairPinkMat),
    makeHairRibbon([[0.062, 0.212, 0.048], [0.106, 0.132, 0.052], [0.104, 0.044, 0.03]], 0.028, 0.006, 0.007, hairSilverMat)
  );
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.3;
    headGroup.add(makeHairRibbon([
      [Math.sin(a) * 0.068, 0.218, -Math.cos(a) * 0.06],
      [Math.sin(a) * 0.11, 0.12, -Math.cos(a) * 0.102],
      [Math.sin(a) * 0.09, 0.028, -Math.cos(a) * 0.076],
    ], 0.03, 0.007, 0.008, hairSilverMat));
  }

  // Iconic HIGH side ponytail in vibrant hot-pink (8 layered silk ribbon locks!) on left side (+X)!
  const ponytail = new THREE.Group();
  ponytail.position.set(0.08, 0.236, -0.02);
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 16), magentaMat);
  hairTie.rotation.y = Math.PI / 2;
  ponytail.add(hairTie);
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    const ox = Math.cos(ang) * 0.015;
    const oy = Math.sin(ang) * 0.012;
    const spread = 0.04 + (k % 3) * 0.025;
    ponytail.add(makeHairRibbon([
      [0, oy, ox],
      [0.055 + ox, 0.045 + oy, -0.025 + ox * 1.4],
      [0.115 + spread * 0.5, -0.05 + oy, -0.05 + ox * 2.2],
      [0.135 + spread, -0.185 - (k % 2) * 0.04, -0.06 + ox * 2.4],
    ], 0.028, 0.004, 0.008, hairPinkMat, ang * 0.2));
  }
  headGroup.add(ponytail);

  // --- Sculpted Organic Arms ---
  const buildIrisArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.158, 0.432, -0.004);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), magentaMat);
    deltoid.scale.set(1.06, 1.05, 0.96);
    deltoid.position.set(side * -0.004, -0.006, 0);
    shoulder.add(deltoid);
    const upperArm = new THREE.Mesh(makeOrganicLimbGeo(FEM_UPPER_ARM_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.004, rz: s.rz + 0.004 })), 20), jacketBlueMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.24, 0);
    shoulder.add(elbow);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.037, 12, 10), jacketBlueMat));

    const fore = new THREE.Mesh(makeOrganicLimbGeo(FEM_FOREARM_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.004, rz: s.rz + 0.004 })), 20), jacketBlueMat);
    fore.castShadow = true;
    elbow.add(fore);

    if (side === -1) {
      const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.054, 18, 1, true), magentaMat);
      cuff.position.y = -0.2;
      elbow.add(cuff);
      addSculptedFeminineHand(elbow, side, -0.222, skinMat);
    } else {
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 18), magentaMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = -0.215;
      elbow.add(trim);
      addSculptedFeminineHand(elbow, side, -0.222, blackMat, undefined, skinMat);
    }

    return { shoulder, elbow };
  };

  const lArm = buildIrisArm(1);
  const rArm = buildIrisArm(-1);
  torsoGroup.add(lArm.shoulder, rArm.shoulder);

  const { weaponMount, weaponMeshes, muzzlePoint, setActiveWeapon } = attachWeaponMount(rArm.elbow, createWeaponModel);
  const { parachuteGroup, canopyMat } = buildParachute(0x2563eb);
  root.add(parachuteGroup);

  return {
    root,
    bodyGroup,
    torsoGroup,
    leftLeg: lLeg.hip,
    rightLeg: rLeg.hip,
    leftKnee: lLeg.knee,
    rightKnee: rLeg.knee,
    leftArm: lArm.shoulder,
    rightArm: rArm.shoulder,
    leftElbow: lArm.elbow,
    rightElbow: rArm.elbow,
    headGroup,
    ponytail,
    characterId: 'iris',
    weaponMeshes,
    weaponMount,
    muzzlePoint,
    parachuteGroup,
    contactShadow,
    hitFlashMats: [jacketBlueMat, pantsBlueMat, pinkLatexMat],
    setOutfit: (_v, _s, a) => { canopyMat.color.setHex(a); },
    setSkinTone: (skinHex, hairHex) => {
      skinMat.color.setHex(skinHex);
      if (hairHex !== undefined) hairSilverMat.color.setHex(hairHex);
    },
    setActiveWeapon,
  };
}

// =========================================================================
// CHARACTER 3: NOTORA (Biker Racer Girl)
// Exact match to /assets/aistudio/free-fire-notora-female-character-7017516951421903zcukdvxge_1d0856d2.png
// =========================================================================
function createNotoraModel(
  charTex: CharacterTextureSet,
  baseTex: ProceduralTextureSet,
  createWeaponModel: (id: WeaponId) => THREE.Group
): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc38a68,
    normalMap: charTex.skinNormal,
    normalScale: new THREE.Vector2(0.15, 0.15),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.14,
    sheenColor: new THREE.Color(0xe6b494),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: charTex.notoraFace,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.14,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: charTex.hairSilver,
    normalMap: charTex.hairNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.1,
    side: THREE.DoubleSide,
  });
  const jacketLeatherMat = new THREE.MeshPhysicalMaterial({
    map: charTex.notoraLeather,
    normalMap: charTex.notoraLeatherNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: 0x2a2d36,
    roughness: 0.44,
    metalness: 0.18,
    clearcoat: 0.24,
    clearcoatRoughness: 0.36,
    side: THREE.DoubleSide,
  });
  const jeansMat = new THREE.MeshPhysicalMaterial({
    map: charTex.notoraJeans,
    normalMap: charTex.notoraLeatherNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.52,
    metalness: 0.16,
    sheen: 0.25,
  });
  const bootMat = new THREE.MeshPhysicalMaterial({
    map: charTex.notoraBootLaces,
    roughness: 0.56,
    metalness: 0.18,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x16161c, roughness: 0.72, metalness: 0.12 });
  const bandanaMat = new THREE.MeshPhysicalMaterial({
    map: charTex.notoraBandana,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.4,
    side: THREE.DoubleSide,
  });
  const plaidMat = new THREE.MeshStandardMaterial({ map: charTex.notoraPlaid, roughness: 0.72 });
  const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xc01d24, roughness: 0.46, metalness: 0.12 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.5 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a14a, roughness: 0.26, metalness: 0.9 });

  const contactShadow = createContactShadow(baseTex);
  root.add(contactShadow);

  // Pelvis in distressed black biker jeans
  const pelvis = new THREE.Mesh(makeSculptedPelvisGeo(0.004), matteBlackMat);
  bodyGroup.add(pelvis);

  // Wide studded biker belt + brass/red shotgun shells on left hip (+X) + side leather pouch
  const hipBelt = new THREE.Mesh(makeOrganicLimbGeo([
    { y: 0.032, rx: 0.168, rz: 0.115, zOff: -0.008 },
    { y: -0.028, rx: 0.178, rz: 0.124, zOff: -0.01 },
  ], 26), matteBlackMat);
  hipBelt.position.set(0, 0.95, 0);
  bodyGroup.add(hipBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.02), silverMat);
  beltBuckle.position.set(0.018, 0.95, 0.118);
  bodyGroup.add(beltBuckle);

  for (let i = -3; i <= 3; i++) {
    const a = i * 0.28;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), silverMat);
    stud.position.set(Math.sin(a) * 0.178, 0.952, Math.cos(a) * 0.12);
    bodyGroup.add(stud);
  }
  // 4 red/brass shotgun shells on left hip belt (+X)
  for (let i = 0; i < 4; i++) {
    const sx = 0.105 + i * 0.021;
    const sz = 0.106 - i * 0.012;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 10), redAccentMat);
    shell.position.set(sx, 0.948, sz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.015, 10), brassMat);
    cap.position.set(sx, 0.968, sz);
    bodyGroup.add(shell, cap);
  }
  const hipPouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.056, 6, 12), matteBlackMat);
  hipPouch.scale.set(0.82, 1.0, 1.15);
  hipPouch.position.set(0.182, 0.905, -0.004);
  hipPouch.castShadow = true;
  bodyGroup.add(hipPouch);

  // --- Organic Ripped Leather Skinny Jeans + Red Plaid Shotgun-Shell Strap + Tall Multi-Buckle Combat Boots ---
  const buildNotoraLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0.835, 0);

    const thigh = new THREE.Mesh(makeOrganicLimbGeo(FEM_THIGH_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.003, rz: s.rz + 0.003 })), 22), jeansMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Right thigh (-X): iconic red tartan plaid strap holding 4 shotgun shells!
    if (side === -1) {
      const pStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.081, 0.036, 20), plaidMat);
      pStrap.position.y = -0.14;
      hip.add(pStrap);
      for (let i = 0; i < 4; i++) {
        const ang = -0.35 + i * 0.24;
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.048, 10), redAccentMat);
        shell.position.set(Math.sin(ang) * 0.089, -0.14, Math.cos(ang) * 0.091);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0086, 0.015, 10), brassMat);
        cap.position.set(Math.sin(ang) * 0.089, -0.118, Math.cos(ang) * 0.091);
        hip.add(shell, cap);
      }
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.41, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), jeansMat));
    // Tall matte lace-up combat boot covering shin (textured front laces + 4 horizontal buckle straps!)
    const bootShaft = new THREE.Mesh(makeOrganicLimbGeo(FEM_CALF_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.008, rz: s.rz + 0.008 })), 22), bootMat);
    bootShaft.castShadow = true;
    knee.add(bootShaft);

    [-0.075, -0.142, -0.21, -0.278].forEach((by, idx) => {
      const r = THREE.MathUtils.lerp(0.066, 0.046, idx / 3);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 8, 20), matteBlackMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, by, -0.004);
      const bMetal = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.02, 0.024), silverMat);
      bMetal.position.set(side * (r + 0.004), by, 0.008);
      knee.add(strap, bMetal);
    });

    const foot = buildSculptedBootFoot(matteBlackMat, matteBlackMat, 0.036, false, 1.0);
    foot.position.set(0, -0.37, 0);
    knee.add(foot);

    return { hip, knee };
  };

  const lLeg = buildNotoraLeg(1);
  const rLeg = buildNotoraLeg(-1);
  bodyGroup.add(lLeg.hip, rLeg.hip);

  // --- Continuous Sculpted Bare-Midriff Torso + Dual-Buckled Crop Top + Flame-Eagle Tattoo + Conforming Biker Jacket ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.96, 0);
  bodyGroup.add(torsoGroup);

  const torsoSkin = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0, 1, -Math.PI, Math.PI * 2, 1.02, 0), skinMat);
  torsoSkin.castShadow = true;
  torsoSkin.receiveShadow = true;
  torsoGroup.add(torsoSkin);

  // Brown-red flame-eagle tattoo on left hip/waist (+X)
  const tattoo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.115, 0.12),
    new THREE.MeshBasicMaterial({ map: charTex.notoraTattoo, transparent: true, depthWrite: false })
  );
  tattoo.position.set(0.072, 0.115, 0.095);
  tattoo.rotation.y = 0.54;
  torsoGroup.add(tattoo);

  // Conforming black sports crop top + dual horizontal silver-buckled chest straps
  const cropTop = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.5, 0.85, -Math.PI, Math.PI * 2, 1.02, 0.0045), matteBlackMat);
  torsoGroup.add(cropTop);

  // Conforming curved chest harness straps hugging sculpted ribcage flush (NO flat floating bars!)
  [[0.44, 0.48], [0.35, 0.39]].forEach(([y0, y1]) => {
    const strap = new THREE.Mesh(
      makeSculptedTorsoOrGarmentGeo(y0, y1, -Math.PI * 0.45, Math.PI * 0.9, 1.02, 0.0085, 4, 24),
      matteBlackMat
    );
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.012), silverMat);
    const by = ((y0 + y1) * 0.5) * 0.53;
    const [, , bz] = evalTorsoPoint((y0 + y1) * 0.5, 0, 1.02, 0.011);
    buckle.position.set(0.0, by, bz);
    torsoGroup.add(strap, buckle);
  });

  // Conforming open cropped pebbled black leather biker jacket!
  const bikerJacket = new THREE.Mesh(makeSculptedTorsoOrGarmentGeo(0.32, 0.9, Math.PI * 0.24, Math.PI * 1.52, 1.02, 0.0145), jacketLeatherMat);
  bikerJacket.castShadow = true;
  torsoGroup.add(bikerJacket);

  // Epaulets + snap studs + asymmetrical diagonal silver zipper on left chest (+X)
  [-1, 1].forEach((s) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.02, 0.044), jacketLeatherMat);
    ep.position.set(s * 0.162, 0.476, 0);
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), silverMat);
    stud.position.set(s * 0.132, 0.488, 0);
    torsoGroup.add(ep, stud);
  });
  const diagZip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.155, 0.014), silverMat);
  diagZip.position.set(0.112, 0.365, 0.114);
  diagZip.rotation.z = -0.78;
  const redTrim = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.14, 0.012), redAccentMat);
  redTrim.position.set(0.116, 0.36, 0.112);
  redTrim.rotation.z = -0.78;
  torsoGroup.add(diagZip, redTrim);

  // Dangling leather jacket waist belt tail tucked snugly along left hip
  const beltTail = new THREE.Group();
  beltTail.position.set(0.088, 0.192, 0.095);
  beltTail.rotation.z = -0.14;
  const btStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.165, 0.01), matteBlackMat);
  btStrap.position.y = -0.082;
  const btBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.014), silverMat);
  btBuckle.position.y = -0.16;
  beltTail.add(btStrap, btBuckle);
  torsoGroup.add(beltTail);

  // Draped curved crimson-red skull-and-plaid biker bandana wrapping neck & chest!
  const scarf = new THREE.Group();
  scarf.position.set(0, 0.502, 0.004);
  const neckWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.068, 22), bandanaMat);
  const drapedCloth = makeHairRibbon([
    [0, 0.018, 0.072],
    [0, -0.055, 0.138],
    [0, -0.142, 0.16],
    [0, -0.205, 0.13],
  ], 0.105, 0.012, 0.018, bandanaMat);
  scarf.add(neckWrap, drapedCloth);
  torsoGroup.add(scarf);

  // --- Sculpted Head + Spiky Platinum-Silver Pixie Undercut (14 feathered ribbon spikes!) ---
  const headGroup = buildSculptedHead(faceMat, skinMat, silverMat);
  torsoGroup.add(headGroup);

  // Full silver-ash undercut cap covering crown, temples & nape (fixes bald egg-head sides!)
  const undercut = new THREE.Mesh(
    new THREE.SphereGeometry(0.113, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  undercut.scale.set(0.96, 1.1, 1.03);
  undercut.position.set(0, 0.142, -0.01);
  headGroup.add(undercut);

  // Feathered swept-up platinum pixie quiff tufts + side temple taper locks!
  const quiff: [number, number, number][][] = [
    [[0, 0.206, 0.078], [0.016, 0.268, 0.072], [0.04, 0.296, 0.02]],
    [[-0.034, 0.208, 0.068], [-0.018, 0.276, 0.056], [0.02, 0.304, 0.0]],
    [[0.036, 0.204, 0.056], [0.058, 0.264, 0.034], [0.088, 0.262, -0.018]],
    [[-0.058, 0.206, 0.04], [-0.048, 0.262, 0.018], [-0.012, 0.276, -0.034]],
    [[-0.082, 0.195, 0.026], [-0.098, 0.155, 0.024], [-0.092, 0.11, 0.016]],
    [[0.082, 0.195, 0.026], [0.098, 0.155, 0.024], [0.092, 0.11, 0.016]],
    [[0, 0.228, 0.018], [0.02, 0.28, -0.025], [0.042, 0.262, -0.072]],
    [[-0.03, 0.222, -0.01], [-0.02, 0.264, -0.055], [0.0, 0.236, -0.092]],
    [[0.045, 0.212, -0.01], [0.065, 0.246, -0.048], [0.06, 0.21, -0.085]],
  ];
  quiff.forEach((pts, idx) => {
    headGroup.add(makeHairRibbon(pts, 0.028, 0.005, 0.009, hairMat, (idx - 4) * 0.12));
  });

  // --- Sculpted Organic Arms ---
  const buildNotoraArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.158, 0.432, -0.004);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), jacketLeatherMat);
    deltoid.scale.set(1.06, 1.05, 0.96);
    deltoid.position.set(side * -0.004, -0.006, 0);
    shoulder.add(deltoid);
    const upperArm = new THREE.Mesh(makeOrganicLimbGeo(FEM_UPPER_ARM_STATIONS.map((s) => ({ ...s, rx: s.rx + 0.004, rz: s.rz + 0.004 })), 20), jacketLeatherMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    if (side === 1) {
      const pBand = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.043, 0.04, 18), plaidMat);
      pBand.position.y = -0.145;
      shoulder.add(pBand);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.24, 0);
    shoulder.add(elbow);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), jacketLeatherMat));

    const jacketFore = new THREE.Mesh(makeOrganicLimbGeo(FEM_FOREARM_STATIONS.slice(0, 3).map((s) => ({ ...s, rx: s.rx + 0.005, rz: s.rz + 0.005 })), 20), jacketLeatherMat);
    jacketFore.castShadow = true;
    elbow.add(jacketFore);

    const redTip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.036, 3), redAccentMat);
    redTip.position.set(side * 0.034, -0.132, 0.016);
    redTip.rotation.z = side * -0.4;
    elbow.add(redTip);

    if (side === -1) {
      for (let i = 0; i < 4; i++) {
        const ey = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), silverMat);
        ey.position.set(-0.04, -0.025 - i * 0.03, 0.01);
        elbow.add(ey);
      }
    }

    const bareWrist = new THREE.Mesh(makeOrganicLimbGeo([
      { y: -0.12, rx: 0.03, rz: 0.031 },
      { y: -0.225, rx: 0.023, rz: 0.024 },
    ], 16), skinMat);
    elbow.add(bareWrist);

    addSculptedFeminineHand(elbow, side, -0.222, skinMat);
    return { shoulder, elbow };
  };

  const lArm = buildNotoraArm(1);
  const rArm = buildNotoraArm(-1);
  torsoGroup.add(lArm.shoulder, rArm.shoulder);

  const { weaponMount, weaponMeshes, muzzlePoint, setActiveWeapon } = attachWeaponMount(rArm.elbow, createWeaponModel);
  const { parachuteGroup, canopyMat } = buildParachute(0xdc2626);
  root.add(parachuteGroup);

  return {
    root,
    bodyGroup,
    torsoGroup,
    leftLeg: lLeg.hip,
    rightLeg: rLeg.hip,
    leftKnee: lLeg.knee,
    rightKnee: rLeg.knee,
    leftArm: lArm.shoulder,
    rightArm: rArm.shoulder,
    leftElbow: lArm.elbow,
    rightElbow: rArm.elbow,
    headGroup,
    scarf,
    beltTail,
    characterId: 'notora',
    weaponMeshes,
    weaponMount,
    muzzlePoint,
    parachuteGroup,
    contactShadow,
    hitFlashMats: [jacketLeatherMat, matteBlackMat],
    setOutfit: (_v, _s, a) => { canopyMat.color.setHex(a); },
    setSkinTone: (skinHex, hairHex) => {
      skinMat.color.setHex(skinHex);
      if (hairHex !== undefined) hairMat.color.setHex(hairHex);
    },
    setActiveWeapon,
  };
}

/** Unified factory for all 3 ultra-detailed sculpted 3D characters */
export function createCharacterModel(
  characterId: CharacterId,
  charTex: CharacterTextureSet,
  baseTex: ProceduralTextureSet,
  createWeaponModel: (id: WeaponId) => THREE.Group
): OperatorRig {
  switch (characterId) {
    case 'iris':
      return createIrisModel(charTex, baseTex, createWeaponModel);
    case 'notora':
      return createNotoraModel(charTex, baseTex, createWeaponModel);
    case 'stella':
    default:
      return createStellaModel(charTex, baseTex, createWeaponModel);
  }
}
