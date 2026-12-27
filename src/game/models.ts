import * as THREE from 'three';
import { createRealisticOperator, type OperatorRig } from './characters';
import { ProceduralTextureSet } from './textures';
import type { BridgeSpec } from './terrain';
import { LootType, VEHICLE_SPECS, VehicleType, WeaponId } from './types';

export type { OperatorRig };

export interface VehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  driverSeat: THREE.Object3D;
  headlightGlow: THREE.MeshBasicMaterial;
  taillightGlow: THREE.MeshBasicMaterial;
}

export function createWeaponModel(id: WeaponId): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.34, metalness: 0.86 });
  const gunBody = new THREE.MeshStandardMaterial({ color: 0x3a414c, roughness: 0.44, metalness: 0.66 });
  const tanPoly = new THREE.MeshStandardMaterial({ color: 0xb29263, roughness: 0.72, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4826, roughness: 0.68, metalness: 0.04 });

  if (id === 'm4a1') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.52), gunBody);
    body.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.025, 0.42);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.24), tanPoly);
    stock.position.set(0, -0.01, -0.34);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.1), darkMetal);
    mag.position.set(0, -0.14, 0.08); mag.rotation.x = 0.2;
    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.16), darkMetal);
    optic.position.set(0, 0.11, -0.02);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.035, 0.22), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.25 }));
    accent.position.set(0, 0.02, 0.1);
    g.add(body, barrel, stock, mag, optic, accent);
  } else if (id === 'ak47') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.56), darkMetal);
    body.castShadow = true;
    const woodHand = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.11, 0.28), woodMat);
    woodHand.position.set(0, 0.0, 0.26);
    const woodStock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.29), woodMat);
    woodStock.position.set(0, -0.025, -0.38); woodStock.rotation.x = -0.12;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.42, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, 0.5);
    const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.26, 0.1), new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.55, metalness: 0.3 }));
    curvedMag.position.set(0, -0.17, 0.1); curvedMag.rotation.x = 0.38;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    stripe.position.set(0, 0.03, -0.04);
    g.add(body, woodHand, woodStock, barrel, curvedMag, stripe);
  } else if (id === 'scar') {
    const scarMat = new THREE.MeshStandardMaterial({ color: 0xc29e58, roughness: 0.48, metalness: 0.24 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.56), scarMat);
    body.castShadow = true;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.26), scarMat);
    stock.position.set(0, 0.0, -0.38);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.38, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, 0.42);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.48), darkMetal);
    rail.position.set(0, 0.1, 0.02);
    const holo = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.12), darkMetal);
    holo.position.set(0, 0.15, -0.02);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.1), darkMetal);
    mag.position.set(0, -0.14, 0.07);
    g.add(body, stock, barrel, rail, holo, mag);
  } else if (id === 'mp40') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.125, 0.4), darkMetal);
    body.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8), gunBody);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, 0.3);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.065), darkMetal);
    mag.position.set(0, -0.16, 0.12);
    const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 6), gunBody);
    stock.rotation.x = Math.PI / 2; stock.position.set(0, -0.02, -0.28);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.04, 0.14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38, metalness: 0.35 }));
    accent.position.set(0, 0.025, 0);
    g.add(body, barrel, mag, stock, accent);
  } else if (id === 'ump') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.44), gunBody);
    body.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, 0.32);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.24), darkMetal);
    stock.position.set(0, 0, -0.32);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.08), darkMetal);
    mag.position.set(0, -0.17, 0.08);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }));
    accent.position.set(0, 0.02, 0.05);
    g.add(body, barrel, stock, mag, accent);
  } else if (id === 'm1887') {
    // Iconic double-barrel shotgun
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.26), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.85 }));
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 8), darkMetal);
    b1.rotation.x = Math.PI / 2; b1.position.set(-0.026, 0.03, 0.34);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 8), darkMetal);
    b2.rotation.x = Math.PI / 2; b2.position.set(0.026, 0.03, 0.34);
    const forend = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.28), woodMat);
    forend.position.set(0, -0.02, 0.22);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.26), woodMat);
    grip.position.set(0, -0.04, -0.22); grip.rotation.x = -0.22;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.035, 0.08), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 }));
    band.position.set(0, 0.02, 0.12);
    g.add(receiver, b1, b2, forend, grip, band);
  } else {
    // AWM Sniper
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.72), new THREE.MeshStandardMaterial({ color: 0x4b6344, roughness: 0.68, metalness: 0.1 }));
    chassis.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.68, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, 0.64);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.11), darkMetal);
    brake.position.set(0, 0.03, 0.96);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.34, 10), darkMetal);
    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.13, 0.06);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.15, metalness: 0.9, emissive: 0x6b0b0b, emissiveIntensity: 0.45 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.13, 0.23);
    g.add(chassis, barrel, brake, scope, lens);
  }

  return g;
}

/** Extrude a 2D side silhouette (z, y) along X so +z points to vehicle front. */
function makeSideExtrude(
  pts: Array<[number, number]>,
  width: number,
  bevelSize = 0.05,
  bevelThickness = 0.06
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const innerW = Math.max(0.08, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW / 2);
  // Rotate so shape +X becomes world +Z (vehicle front), and extrusion depth lies along X
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function createVehicleModel(type: VehicleType): VehicleRig {
  const spec = VEHICLE_SPECS[type];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isGloss = type === 'sports' || type === 'suv';
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.colorHex,
    roughness: type === 'sports' ? 0.14 : type === 'suv' ? 0.18 : type === 'buggy' ? 0.34 : 0.32,
    metalness: type === 'sports' ? 0.78 : type === 'suv' ? 0.72 : 0.44,
    clearcoat: isGloss ? 1.0 : 0.65,
    clearcoatRoughness: isGloss ? 0.05 : 0.14,
    envMapIntensity: isGloss ? 1.65 : 1.25,
  });
  const accentPaintMat = new THREE.MeshPhysicalMaterial({
    color: type === 'sports' ? 0x16191f : type === 'buggy' ? 0x1c2026 : type === 'suv' ? 0x181e26 : 0x20252c,
    roughness: 0.42,
    metalness: 0.55,
    clearcoat: 0.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.6, metalness: 0.45 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.9, metalness: 0.04 });
  const seatMat = new THREE.MeshPhysicalMaterial({ color: 0x352f2b, roughness: 0.8, metalness: 0.04, sheen: 0.42, sheenRoughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c9d2, roughness: 0.18, metalness: 0.94, envMapIntensity: 1.55 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.32, metalness: 0.82 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: type === 'sports' || type === 'buggy' ? 0xef4444 : 0xd97706, roughness: 0.35, metalness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cc0da,
    roughness: 0.04,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.92, metalness: 0.05 });
  const headlightGlow = new THREE.MeshBasicMaterial({ color: 0xfef9d2 });
  const taillightGlow = new THREE.MeshBasicMaterial({ color: 0xef2b2b });

  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  const addWheel = (
    wx: number,
    wy: number,
    wz: number,
    radius: number,
    width: number,
    isFront: boolean,
    spokes = 6
  ) => {
    // Tire outer cylinder
    const wheelMesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 22), tireMat);
    wheelMesh.rotation.z = Math.PI / 2;
    wheelMesh.castShadow = true;

    // Rounded radial tire shoulder rings
    const sideSign = wx < 0 ? -1 : 1;
    const sidewallR = radius * 0.78;
    const shoulderOuter = new THREE.Mesh(new THREE.TorusGeometry(sidewallR, radius * 0.14, 7, 20), tireMat);
    shoulderOuter.rotation.x = Math.PI / 2;
    shoulderOuter.position.y = sideSign * (width * 0.42);
    const shoulderInner = shoulderOuter.clone();
    shoulderInner.position.y = -sideSign * (width * 0.42);

    // Recessed alloy barrel & brake disc
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.025, 16), accentPaintMat);
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.43, radius * 0.43, width * 0.55, 14), brakeMat);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, width * 0.35, radius * 0.18), caliperMat);
    caliper.position.set(radius * 0.36, sideSign * width * 0.18, 0);

    // Sculpted metallic alloy spokes radiating from hub
    const spokeGroup = new THREE.Group();
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.56, 0.022, 6, 18), steelMat);
    lipRing.rotation.x = Math.PI / 2;
    lipRing.position.y = sideSign * (width * 0.51);
    spokeGroup.add(lipRing);
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.5, 0.036, 0.044), steelMat);
      spoke.position.set(Math.cos(a) * radius * 0.28, sideSign * (width * 0.49), Math.sin(a) * radius * 0.28);
      spoke.rotation.y = -a;
      spokeGroup.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.14, radius * 0.16, width + 0.07, 10), steelMat);
    wheelMesh.add(shoulderOuter, shoulderInner, barrel, rotor, caliper, spokeGroup, hub);
    wheels.push(wheelMesh);

    if (isFront) {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      pivot.add(wheelMesh);
      root.add(pivot);
      frontSteerPivots.push(pivot);
    } else {
      wheelMesh.position.set(wx, wy, wz);
      root.add(wheelMesh);
    }
  };

  const addArchFlare = (wx: number, wy: number, wz: number, r: number, mat: THREE.Material = trimMat) => {
    const flare = new THREE.Mesh(new THREE.TorusGeometry(r, 0.095, 7, 14, Math.PI * 1.05), mat);
    flare.rotation.y = Math.PI / 2;
    flare.rotation.z = -0.025;
    flare.position.set(wx, wy + 0.02, wz);
    flare.scale.set(1.0, 1.0, 1.45);
    bodyGroup.add(flare);
  };

  const addSideMirror = (x: number, y: number, z: number, shellMat: THREE.Material = paintMat) => {
    const s = x < 0 ? -1 : 1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.08), trimMat);
    arm.position.set(x - s * 0.06, y - 0.02, z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), shellMat);
    cap.position.set(x + s * 0.06, y + 0.02, z - 0.01);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.11), steelMat);
    glass.position.set(x + s * 0.06, y + 0.02, z - 0.102);
    glass.rotation.y = Math.PI;
    bodyGroup.add(arm, cap, glass);
  };

  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
    cyl.position.copy(p1).addScaledVector(dir, 0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    cyl.castShadow = true;
    bodyGroup.add(cyl);
  };

  const makeSteeringWheel = (x: number, y: number, z: number): THREE.Group => {
    const sw = new THREE.Group();
    sw.position.set(x, y, z);
    sw.rotation.x = -0.35;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 16), trimMat);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.02), steelMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 10), trimMat);
    hub.rotation.x = Math.PI / 2;
    sw.add(rim, spoke, hub);
    bodyGroup.add(sw);
    return sw;
  };

  const addBucketSeat = (x: number, y: number, z: number, tilt = -0.18, headrest = true) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), seatMat);
    cushion.position.set(x, y, z);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.13), seatMat);
    back.position.set(x, y + 0.34, z - 0.28);
    back.rotation.x = tilt;
    bodyGroup.add(cushion, back);
    if (headrest) {
      const hr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.11), trimMat);
      hr.position.set(x, y + 0.72, z - 0.34);
      bodyGroup.add(hr);
    }
  };

  const driverSeat = new THREE.Object3D();
  let steeringWheel: THREE.Group;

  if (type === 'jeep') {
    const r = 0.55;
    addWheel(-1.18, r, 1.48, r, 0.44, true, 5);
    addWheel(1.18, r, 1.48, r, 0.44, true, 5);
    addWheel(-1.18, r, -1.48, r, 0.44, false, 5);
    addWheel(1.18, r, -1.48, r, 0.44, false, 5);

    // Sculpted extruded open-top off-road tub
    const sideShellGeo = makeSideExtrude(
      [[-2.08, 0.64], [0.56, 0.64], [0.64, 1.24], [0.46, 1.28], [-1.96, 1.28], [-2.12, 1.12]],
      0.24, 0.035, 0.045
    );
    const sideL = new THREE.Mesh(sideShellGeo, paintMat); sideL.position.x = -0.99; sideL.castShadow = true;
    const sideR = new THREE.Mesh(sideShellGeo, paintMat); sideR.position.x = 0.99; sideR.castShadow = true;

    const hoodGeo = makeSideExtrude(
      [[0.46, 0.66], [2.16, 0.66], [2.19, 1.14], [1.96, 1.38], [0.54, 1.45]],
      1.92, 0.055, 0.07
    );
    const hood = new THREE.Mesh(hoodGeo, paintMat); hood.castShadow = true; hood.receiveShadow = true;
    const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.22), accentPaintMat);
    hoodBulge.position.set(0, 1.43, 1.32); hoodBulge.rotation.x = 0.04;

    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 4.18), interiorMat);
    floorPan.position.set(0, 0.64, -0.02); floorPan.castShadow = true; floorPan.receiveShadow = true;
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.64, 0.22), paintMat);
    rearWall.position.set(0, 0.96, -2.02);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.34, 0.38), trimMat);
    dash.position.set(0, 1.3, 0.42);

    // Flared high-clearance fenders over all 4 wheels
    [[-1.12, 1.48], [1.12, 1.48], [-1.12, -1.48], [1.12, -1.48]].forEach(([fx, fz]) => {
      addArchFlare(fx, r + 0.12, fz, r + 0.14, trimMat);
    });

    // Iconic 7-slot matte front grille + chrome bumper + winch bar
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.12), trimMat);
    grille.position.set(0, 1.06, 2.16);
    for (let s = -3; s <= 3; s++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.38, 0.15), interiorMat);
      slot.position.set(s * 0.16, 1.06, 2.17);
      bodyGroup.add(slot);
    }
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 0.38), trimMat);
    bumper.position.set(0, 0.62, 2.24);
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.36), steelMat);
    skid.position.set(0, 0.48, 2.18); skid.rotation.x = 0.5;
    const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.46, 10), steelMat);
    winch.rotation.z = Math.PI / 2; winch.position.set(0, 0.78, 2.28);

    // Sloped windshield + tubular roll cage + roof LED bar
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.78), glassMat);
    windshield.position.set(0, 1.84, 0.44); windshield.rotation.x = -0.24;
    const wsTop = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 0.12), trimMat);
    wsTop.position.set(0, 2.2, 0.34);
    addTube(new THREE.Vector3(-0.96, 1.28, 0.52), new THREE.Vector3(-0.96, 2.2, 0.34), 0.055, trimMat);
    addTube(new THREE.Vector3(0.96, 1.28, 0.52), new THREE.Vector3(0.96, 2.2, 0.34), 0.055, trimMat);
    addTube(new THREE.Vector3(-0.96, 2.2, 0.34), new THREE.Vector3(-0.96, 2.18, -1.78), 0.052, trimMat);
    addTube(new THREE.Vector3(0.96, 2.2, 0.34), new THREE.Vector3(0.96, 2.18, -1.78), 0.052, trimMat);
    addTube(new THREE.Vector3(-0.96, 2.18, -1.78), new THREE.Vector3(-0.96, 1.24, -1.96), 0.052, trimMat);
    addTube(new THREE.Vector3(0.96, 2.18, -1.78), new THREE.Vector3(0.96, 1.24, -1.96), 0.052, trimMat);
    addTube(new THREE.Vector3(-0.96, 2.18, -1.78), new THREE.Vector3(0.96, 2.18, -1.78), 0.052, trimMat);
    addTube(new THREE.Vector3(-0.96, 2.19, -0.7), new THREE.Vector3(0.96, 2.19, -0.7), 0.048, trimMat);
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 0.16), headlightGlow);
    lightBar.position.set(0, 2.3, 0.32);

    addSideMirror(-1.08, 1.46, 0.44, trimMat);
    addSideMirror(1.08, 1.46, 0.44, trimMat);
    addBucketSeat(-0.48, 0.88, -0.34, -0.14, true);
    addBucketSeat(0.48, 0.88, -0.34, -0.14, true);
    const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 0.56), seatMat);
    rearBench.position.set(0, 0.9, -1.42);
    const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 0.14), seatMat);
    rearBack.position.set(0, 1.22, -1.72); rearBack.rotation.x = -0.1;

    // Spare wheel + red jerrycan
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.28, 16), tireMat);
    spare.rotation.x = Math.PI / 2; spare.position.set(-0.22, 1.24, -2.26);
    const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 12), steelMat);
    spare.add(spareRim);
    const jerry = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.18), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 }));
    jerry.position.set(0.56, 1.18, -2.22);

    // Round LED headlights with chrome bezels & rear taillights
    [-0.68, 0.68].forEach((hx) => {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 7, 14), steelMat);
      bezel.position.set(hx, 1.09, 2.21);
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), headlightGlow);
      hl.rotation.x = Math.PI / 2; hl.position.set(hx, 1.09, 2.2);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.1), taillightGlow);
      tl.position.set(hx * 1.12, 1.02, -2.14);
      bodyGroup.add(bezel, hl, tl);
    });

    steeringWheel = makeSteeringWheel(-0.48, 1.48, 0.18);
    driverSeat.position.set(-0.48, 0.42, -0.34);
    bodyGroup.add(floorPan, sideL, sideR, rearWall, hood, hoodBulge, dash, grille, bumper, skid, winch, windshield, wsTop, lightBar, rearBench, rearBack, spare, jerry, driverSeat);
  } else if (type === 'sports') {
    const r = 0.42;
    addWheel(-1.14, r, 1.52, r, 0.36, true, 7);
    addWheel(1.14, r, 1.52, r, 0.36, true, 7);
    addWheel(-1.16, r, -1.42, r, 0.44, false, 7);
    addWheel(1.16, r, -1.42, r, 0.44, false, 7);

    // Sculpted aerodynamic supercar side profile (low wedge nose, curved haunches, fastback tail)
    const hullGeo = makeSideExtrude(
      [
        [-2.38, 0.36],
        [-2.18, 0.28],
        [2.16, 0.26],
        [2.42, 0.44],
        [2.26, 0.68],
        [1.56, 0.88],
        [0.86, 0.94],
        [-0.92, 0.98],
        [-1.98, 0.96],
        [-2.38, 0.82],
      ],
      2.18, 0.06, 0.08
    );
    const hull = new THREE.Mesh(hullGeo, paintMat); hull.castShadow = true; hull.receiveShadow = true;

    // Aerodynamic front splitter & rear diffuser
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 0.48), accentPaintMat);
    splitter.position.set(0, 0.27, 2.26);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 0.34), accentPaintMat);
    diffuser.position.set(0, 0.38, -2.3);
    [-0.7, -0.35, 0, 0.35, 0.7].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.36), trimMat);
      fin.position.set(fx, 0.38, -2.3);
      bodyGroup.add(fin);
    });

    // Sculpted haunch wheel-arch flares & side skirts
    [[-1.12, 1.52], [1.12, 1.52], [-1.14, -1.42], [1.14, -1.42]].forEach(([fx, fz]) => {
      addArchFlare(fx, r + 0.08, fz, r + 0.11, paintMat);
    });
    [-1.08, 1.08].forEach((sx) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 2.18), accentPaintMat);
      skirt.position.set(sx, 0.31, 0.04);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.56), trimMat);
      intake.position.set(sx * 0.99, 0.72, -0.82);
      bodyGroup.add(skirt, intake);
    });

    // Curved tapered fastback roof canopy + tinted wrap-around glass
    const roofGeo = makeSideExtrude(
      [[-0.86, 1.48], [0.22, 1.52], [0.46, 1.42], [0.18, 1.43], [-0.82, 1.41]],
      1.62, 0.035, 0.05
    );
    const roof = new THREE.Mesh(roofGeo, accentPaintMat); roof.castShadow = true;
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.9), glassMat);
    frontGlass.position.set(0, 1.2, 0.68); frontGlass.rotation.x = -0.92;
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.95), glassMat);
    rearGlass.position.set(0, 1.22, -1.1); rearGlass.rotation.x = 0.98;
    const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.44), glassMat);
    sideGlassL.position.set(-0.84, 1.22, -0.18); sideGlassL.rotation.y = Math.PI / 2;
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 0.84;
    // Sleek A/C pillars
    addTube(new THREE.Vector3(-0.82, 0.94, 0.94), new THREE.Vector3(-0.76, 1.46, 0.3), 0.042, trimMat);
    addTube(new THREE.Vector3(0.82, 0.94, 0.94), new THREE.Vector3(0.76, 1.46, 0.3), 0.042, trimMat);
    addTube(new THREE.Vector3(-0.82, 0.98, -1.36), new THREE.Vector3(-0.74, 1.44, -0.78), 0.048, trimMat);
    addTube(new THREE.Vector3(0.82, 0.98, -1.36), new THREE.Vector3(0.74, 1.44, -0.78), 0.048, trimMat);

    addSideMirror(-1.02, 0.96, 0.56, paintMat);
    addSideMirror(1.02, 0.96, 0.56, paintMat);
    addBucketSeat(-0.44, 0.58, -0.14, -0.26, true);
    addBucketSeat(0.44, 0.58, -0.14, -0.26, true);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 0.38), trimMat);
    dash.position.set(0, 0.9, 0.64);

    // Swan-neck carbon GT rear wing + dual vents + twin racing stripes
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.44), accentPaintMat);
    wing.position.set(0, 1.32, -2.22); wing.rotation.x = 0.1; wing.castShadow = true;
    [-0.95, 0.95].forEach((ex) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.52), paintMat);
      endplate.position.set(ex * 1.14, 1.32, -2.22);
      bodyGroup.add(endplate);
    });
    [-0.64, 0.64].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.22), trimMat);
      strut.position.set(sx, 1.12, -2.14); strut.rotation.x = -0.18;
      bodyGroup.add(strut);
    });
    [-0.22, 0.22].forEach((stx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 1.24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 }));
      stripe.position.set(stx, 0.92, 1.56); stripe.rotation.x = 0.1;
      bodyGroup.add(stripe);
    });
    // Quad chrome exhaust tips
    [-0.56, -0.36, 0.36, 0.56].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 10), steelMat);
      pipe.rotation.x = Math.PI / 2; pipe.position.set(ex, 0.38, -2.44);
      bodyGroup.add(pipe);
    });
    // Razor LED headlights + full-width lightbar taillight
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.14), headlightGlow);
      hl.position.set(hx, 0.7, 2.34); hl.rotation.y = hx < 0 ? 0.18 : -0.18;
      bodyGroup.add(hl);
    });
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.09, 0.08), taillightGlow);
    tailBar.position.set(0, 0.84, -2.38);

    steeringWheel = makeSteeringWheel(-0.44, 1.05, 0.42);
    driverSeat.position.set(-0.44, 0.16, -0.18);
    bodyGroup.add(hull, splitter, diffuser, roof, frontGlass, rearGlass, sideGlassL, sideGlassR, dash, wing, tailBar, driverSeat);
  } else if (type === 'buggy') {
    // Open tubular desert sand-rail Dune Buggy
    const rF = 0.48;
    const rR = 0.58;
    addWheel(-1.14, rF, 1.48, rF, 0.34, true, 5);
    addWheel(1.14, rF, 1.48, rF, 0.34, true, 5);
    addWheel(-1.2, rR, -1.36, rR, 0.48, false, 5);
    addWheel(1.2, rR, -1.36, rR, 0.48, false, 5);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.2, 3.8), trimMat);
    chassis.position.set(0, 0.58, 0.0); chassis.castShadow = true;
    const noseGeo = makeSideExtrude(
      [[0.55, 0.6], [2.14, 0.64], [2.04, 0.88], [1.18, 1.15], [0.46, 1.18]],
      1.38, 0.04, 0.06
    );
    const nose = new THREE.Mesh(noseGeo, paintMat); nose.castShadow = true;
    const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.72), steelMat);
    frontSkid.position.set(0, 0.54, 1.98); frontSkid.rotation.x = 0.52;
    const rearPanelL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 1.12), paintMat);
    rearPanelL.position.set(-0.78, 0.94, -0.78);
    const rearPanelR = rearPanelL.clone();
    rearPanelR.position.x = 0.78;
    // Exposed front suspension A-arms & coilover shocks
    [-1, 1].forEach((s) => {
      addTube(new THREE.Vector3(s * 0.56, 0.56, 1.48), new THREE.Vector3(s * 1.1, rF, 1.48), 0.042, trimMat);
      addTube(new THREE.Vector3(s * 0.46, 1.05, 1.48), new THREE.Vector3(s * 0.98, 0.56, 1.48), 0.045, caliperMat);
      addTube(new THREE.Vector3(s * 0.62, 0.58, -1.36), new THREE.Vector3(s * 1.12, rR, -1.36), 0.048, trimMat);
      addTube(new THREE.Vector3(s * 0.58, 1.24, -1.32), new THREE.Vector3(s * 1.02, 0.66, -1.36), 0.048, caliperMat);
    });

    // Iconic full tubular steel roll cage!
    const cageMat = accentPaintMat;
    [-0.74, 0.74].forEach((cx) => {
      addTube(new THREE.Vector3(cx, 1.12, 0.54), new THREE.Vector3(cx * 0.9, 1.96, -0.02), 0.052, cageMat);
      addTube(new THREE.Vector3(cx * 0.9, 1.96, -0.02), new THREE.Vector3(cx * 0.9, 1.94, -1.06), 0.052, cageMat);
      addTube(new THREE.Vector3(cx * 0.9, 1.94, -1.06), new THREE.Vector3(cx, 0.88, -1.96), 0.052, cageMat);
      addTube(new THREE.Vector3(cx, 0.68, 1.96), new THREE.Vector3(cx, 1.12, 0.54), 0.045, cageMat);
      addTube(new THREE.Vector3(cx, 0.62, 0.58), new THREE.Vector3(cx, 0.62, -1.92), 0.052, cageMat);
      addTube(new THREE.Vector3(cx * 0.9, 1.94, -1.06), new THREE.Vector3(cx, 0.84, -0.96), 0.042, cageMat);
    });
    addTube(new THREE.Vector3(-0.67, 1.96, -0.02), new THREE.Vector3(0.67, 1.96, -0.02), 0.05, cageMat);
    addTube(new THREE.Vector3(-0.67, 1.94, -1.06), new THREE.Vector3(0.67, 1.94, -1.06), 0.05, cageMat);
    addTube(new THREE.Vector3(-0.74, 1.12, 0.54), new THREE.Vector3(0.74, 1.12, 0.54), 0.045, cageMat);
    addTube(new THREE.Vector3(-0.74, 0.88, -1.96), new THREE.Vector3(0.74, 0.88, -1.96), 0.052, cageMat);
    // Roof panel accent + LED rally bar
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 1.06), paintMat);
    roofCap.position.set(0, 1.99, -0.54); roofCap.castShadow = true;
    const roofLed = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.14), headlightGlow);
    roofLed.position.set(0, 2.02, 0.05);

    // Exposed rear engine block + dual angled chrome exhausts + desert wing + spare wheel
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.72), steelMat);
    engine.position.set(0, 0.88, -1.42);
    [-0.3, 0.3].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.68, 8), steelMat);
      pipe.rotation.x = 1.05; pipe.position.set(ex, 1.08, -1.86);
      bodyGroup.add(pipe);
    });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.07, 0.38), paintMat);
    wing.position.set(0, 1.72, -1.58); wing.rotation.x = 0.14; wing.castShadow = true;
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), tireMat);
    spare.rotation.x = 0.55; spare.position.set(0, 1.38, -1.54);
    const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 10), steelMat);
    spare.add(spareRim);

    // Rally round headlights
    [-0.44, 0.44].forEach((hx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10), trimMat);
      pod.rotation.x = Math.PI / 2; pod.position.set(hx, 0.94, 2.04);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), headlightGlow);
      lens.rotation.x = Math.PI / 2; lens.position.set(hx, 0.94, 2.05);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.1), taillightGlow);
      tl.position.set(hx * 1.45, 0.92, -1.96);
      bodyGroup.add(pod, lens, tl);
    });

    addBucketSeat(-0.38, 0.78, -0.34, -0.22, true);
    addBucketSeat(0.38, 0.78, -0.34, -0.22, true);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.32), trimMat);
    dash.position.set(0, 1.12, 0.48);

    steeringWheel = makeSteeringWheel(-0.38, 1.24, 0.2);
    driverSeat.position.set(-0.38, 0.34, -0.34);
    bodyGroup.add(chassis, nose, frontSkid, rearPanelL, rearPanelR, roofCap, roofLed, engine, wing, spare, dash, driverSeat);
  } else if (type === 'suv') {
    // Luxury-Tactical Full-Size SUV (Apex SUV)
    const r = 0.54;
    addWheel(-1.2, r, 1.62, r, 0.42, true, 6);
    addWheel(1.2, r, 1.62, r, 0.42, true, 6);
    addWheel(-1.2, r, -1.52, r, 0.42, false, 6);
    addWheel(1.2, r, -1.52, r, 0.42, false, 6);

    const lowerGeo = makeSideExtrude(
      [
        [-2.5, 0.62],
        [2.38, 0.62],
        [2.54, 0.88],
        [2.44, 1.32],
        [1.18, 1.48],
        [-2.38, 1.48],
        [-2.52, 1.22],
      ],
      2.34, 0.06, 0.075
    );
    const lowerBody = new THREE.Mesh(lowerGeo, paintMat); lowerBody.castShadow = true; lowerBody.receiveShadow = true;

    // Clamshell upper cabin roof & sleek pillars
    const cabinRoofGeo = makeSideExtrude(
      [[-2.22, 2.26], [0.88, 2.28], [1.04, 2.18], [-2.12, 2.16]],
      2.02, 0.04, 0.055
    );
    const roof = new THREE.Mesh(cabinRoofGeo, paintMat); roof.castShadow = true;
    const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.34), accentPaintMat);
    rearSpoiler.position.set(0, 2.28, -2.26); rearSpoiler.rotation.x = 0.08;

    // Wrap-around dark tinted glass + blacked-out pillars
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.94), glassMat);
    frontGlass.position.set(0, 1.84, 1.18); frontGlass.rotation.x = -0.44;
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.78), glassMat);
    rearGlass.position.set(0, 1.84, -2.28); rearGlass.rotation.x = 0.22;
    const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 0.68), glassMat);
    sideGlassL.position.set(-1.04, 1.82, -0.58); sideGlassL.rotation.y = Math.PI / 2;
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 1.04;
    [[-1.02, 1.38, -0.42], [1.02, 1.38, -0.42], [-1.02, 0.02, 0], [1.02, 0.02, 0], [-1.02, -1.04, 0], [1.02, -1.04, 0], [-1.02, -2.18, 0.22], [1.02, -2.18, 0.22]].forEach(([px, pz, rx]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.14), accentPaintMat);
      pillar.position.set(px, 1.82, pz); pillar.rotation.x = rx;
      bodyGroup.add(pillar);
    });

    // Wide flared arches + running boards + chrome roof rails
    [[-1.16, 1.62], [1.16, 1.62], [-1.16, -1.52], [1.16, -1.52]].forEach(([fx, fz]) => {
      addArchFlare(fx, r + 0.12, fz, r + 0.13, accentPaintMat);
    });
    [-1.18, 1.18].forEach((sx) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 2.2), steelMat);
      step.position.set(sx, 0.5, 0.05);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.55, 8), steelMat);
      rail.rotation.x = Math.PI / 2; rail.position.set(sx * 0.68, 2.38, -0.68);
      bodyGroup.add(step, rail);
    });
    [-1.5, -0.5, 0.3].forEach((cz) => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.045, 0.08), trimMat);
      cross.position.set(0, 2.4, cz);
      bodyGroup.add(cross);
    });

    // Bold horizontal slatted grille + silver skid plates + dual exhausts
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.12), trimMat);
    grille.position.set(0, 1.14, 2.48);
    [-0.1, 0, 0.1].forEach((gy) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.045, 0.14), steelMat);
      slat.position.set(0, 1.14 + gy, 2.5);
      bodyGroup.add(slat);
    });
    const skidF = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.34), steelMat);
    skidF.position.set(0, 0.58, 2.42); skidF.rotation.x = 0.45;
    const skidR = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.22, 0.24), steelMat);
    skidR.position.set(0, 0.58, -2.44);
    [-0.64, 0.64].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.2), steelMat);
      pipe.position.set(ex, 0.56, -2.54);
      bodyGroup.add(pipe);
    });
    // Sleek DRL headlights + full-width rear light strip
    [-0.86, 0.86].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.14), headlightGlow);
      hl.position.set(hx, 1.24, 2.46);
      bodyGroup.add(hl);
    });
    const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.13, 0.1), taillightGlow);
    tailStrip.position.set(0, 1.26, -2.52);

    addSideMirror(-1.24, 1.54, 0.92, paintMat);
    addSideMirror(1.24, 1.54, 0.92, paintMat);
    addBucketSeat(-0.5, 1.0, 0.16, -0.14, true);
    addBucketSeat(0.5, 1.0, 0.16, -0.14, true);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 0.4), trimMat);
    dash.position.set(0, 1.44, 0.96);

    steeringWheel = makeSteeringWheel(-0.5, 1.56, 0.72);
    driverSeat.position.set(-0.5, 0.54, 0.16);
    bodyGroup.add(lowerBody, roof, rearSpoiler, frontGlass, rearGlass, sideGlassL, sideGlassR, grille, skidF, skidR, tailStrip, dash, driverSeat);
  } else {
    // Muscular Crew-Cab Pickup Truck (Titan Truck)
    const r = 0.56;
    addWheel(-1.24, r, 1.72, r, 0.44, true, 6);
    addWheel(1.24, r, 1.72, r, 0.44, true, 6);
    addWheel(-1.24, r, -1.62, r, 0.46, false, 6);
    addWheel(1.24, r, -1.62, r, 0.46, false, 6);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.28, 5.14), interiorMat);
    chassis.position.set(0, 0.66, 0.02); chassis.castShadow = true; chassis.receiveShadow = true;

    const hoodGeo = makeSideExtrude(
      [[1.04, 0.7], [2.62, 0.7], [2.72, 1.12], [2.56, 1.44], [1.14, 1.56]],
      2.24, 0.055, 0.075
    );
    const hood = new THREE.Mesh(hoodGeo, paintMat); hood.castShadow = true; hood.receiveShadow = true;

    const cabLowerGeo = makeSideExtrude(
      [[-0.58, 0.7], [1.18, 0.7], [1.18, 1.46], [-0.58, 1.46]],
      2.28, 0.045, 0.06
    );
    const cabLower = new THREE.Mesh(cabLowerGeo, paintMat); cabLower.castShadow = true;
    const cabRoofGeo = makeSideExtrude(
      [[-0.56, 2.3], [0.98, 2.32], [1.12, 2.22], [-0.52, 2.2]],
      2.06, 0.04, 0.05
    );
    const cabRoof = new THREE.Mesh(cabRoofGeo, paintMat); cabRoof.castShadow = true;

    // Sloped glass cabin & pillars
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.88), glassMat);
    frontGlass.position.set(0, 1.88, 1.16); frontGlass.rotation.x = -0.32;
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.74), glassMat);
    rearGlass.position.set(0, 1.84, -0.54);
    const sideGlassL = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.72), glassMat);
    sideGlassL.position.set(-1.08, 1.82, 0.28); sideGlassL.rotation.y = Math.PI / 2;
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = 1.08;
    [[-1.04, 1.18, -0.3], [1.04, 1.18, -0.3], [-1.04, -0.5, 0], [1.04, -0.5, 0]].forEach(([px, pz, rx]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.14), trimMat);
      post.position.set(px, 1.84, pz); post.rotation.x = rx;
      bodyGroup.add(post);
    });

    // Cargo bed + matte black bed liner + sport tubular roll bar
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 2.08), trimMat);
    bedFloor.position.set(0, 0.86, -1.58);
    const bedL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 2.08), paintMat);
    bedL.position.set(-1.04, 1.14, -1.58); bedL.castShadow = true;
    const bedR = bedL.clone();
    bedR.position.x = 1.04;
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.68, 0.2), paintMat);
    tailgate.position.set(0, 1.14, -2.56); tailgate.castShadow = true;
    // Sport roll bar in bed
    [-0.92, 0.92].forEach((bx) => {
      addTube(new THREE.Vector3(bx, 1.48, -0.78), new THREE.Vector3(bx * 0.94, 2.24, -0.78), 0.052, trimMat);
      addTube(new THREE.Vector3(bx * 0.94, 2.24, -0.78), new THREE.Vector3(bx, 1.48, -1.78), 0.048, trimMat);
    });
    addTube(new THREE.Vector3(-0.86, 2.24, -0.78), new THREE.Vector3(0.86, 2.24, -0.78), 0.052, trimMat);

    // Wide flared wheel arches, running boards & heavy chrome bullbar
    [[-1.18, 1.72], [1.18, 1.72], [-1.18, -1.62], [1.18, -1.62]].forEach(([fx, fz]) => {
      addArchFlare(fx, r + 0.14, fz, r + 0.15, trimMat);
    });
    [-1.2, 1.2].forEach((sx) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 1.9), steelMat);
      step.position.set(sx, 0.56, 0.34);
      bodyGroup.add(step);
    });
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.12), trimMat);
    grille.position.set(0, 1.16, 2.66);
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.52, 0.24), steelMat);
    bullbar.position.set(0, 0.88, 2.78);
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.16), headlightGlow);
    lightBar.position.set(0, 2.38, 0.96);
    [-0.84, 0.84].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.12), headlightGlow);
      hl.position.set(hx, 1.24, 2.66);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.12), taillightGlow);
      tl.position.set(hx * 1.1, 1.16, -2.64);
      bodyGroup.add(hl, tl);
    });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), steelMat);
    pipe.rotation.x = Math.PI / 2; pipe.position.set(0.84, 0.62, -2.66);

    addSideMirror(-1.26, 1.56, 0.98, paintMat);
    addSideMirror(1.26, 1.56, 0.98, paintMat);
    addBucketSeat(-0.52, 0.98, 0.3, -0.14, true);
    addBucketSeat(0.52, 0.98, 0.3, -0.14, true);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.36, 0.4), trimMat);
    dash.position.set(0, 1.42, 1.02);

    steeringWheel = makeSteeringWheel(-0.52, 1.56, 0.78);
    driverSeat.position.set(-0.52, 0.52, 0.3);
    bodyGroup.add(chassis, hood, cabLower, cabRoof, frontGlass, rearGlass, sideGlassL, sideGlassR, bedFloor, bedL, bedR, tailgate, grille, bullbar, lightBar, pipe, dash, driverSeat);
  }

  return { root, bodyGroup, wheels, frontSteerPivots, steeringWheel, driverSeat, headlightGlow, taillightGlow };
}

/** Procedural Golden-Hour Coastal Sky Dome matched to horizon fog */
export function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1480, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.55, 0.42, 0.68).normalize() },
      uZenith: { value: new THREE.Color('#2d74b8') },
      uMidSky: { value: new THREE.Color('#8ec2e8') },
      uHorizon: { value: new THREE.Color('#f4d6a8') },
      uSunColor: { value: new THREE.Color('#fff2cc') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenith, smoothstep(0.24, 0.88, h));
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        // Atmospheric golden horizon scattering band for volumetric depth
        float horizBand = pow(1.0 - h, 4.2);
        sky += vec3(0.95, 0.72, 0.42) * horizBand * 0.22;
        sky += uSunColor * pow(sunAmt, 8.0) * 0.36;
        sky += vec3(1.0, 0.96, 0.84) * pow(sunAmt, 190.0) * 1.35;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.frustumCulled = false;
  return dome;
}

export function createClockTowerModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, normalMap: textures.concreteNormal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.88, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.72, metalness: 0.2 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracottaRoof, normalMap: textures.roofNormal, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.64, metalness: 0.14 });
  const dialMat = new THREE.MeshStandardMaterial({ map: textures.clockFace, roughness: 0.36, metalness: 0.08 });

  // Broad raised stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.4, 9.6), trimMat);
  plinth.position.y = 0.2; plinth.castShadow = true; plinth.receiveShadow = true;
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 7.2), stoneMat);
  base.position.y = 4.5; base.castShadow = true; base.receiveShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.65, 8.0), trimMat);
  cornice.position.y = 7.7;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.2, 5.6), stoneMat);
  shaft.position.y = 12.6; shaft.castShadow = true; shaft.receiveShadow = true;
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.7, 6.4), trimMat);
  topTrim.position.y = 17.5;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5.2, 4), roofMat);
  spire.position.y = 20.4; spire.rotation.y = Math.PI / 4; spire.castShadow = true;

  // 4 Clock Dials
  const dGeo = new THREE.PlaneGeometry(3.2, 3.2);
  [[0, 14.8, 2.84, 0], [0, 14.8, -2.84, Math.PI], [2.84, 14.8, 0, Math.PI / 2], [-2.84, 14.8, 0, -Math.PI / 2]].forEach(([x, y, z, ry]) => {
    const dial = new THREE.Mesh(dGeo, dialMat);
    dial.position.set(x, y, z);
    dial.rotation.y = ry;
    g.add(dial);
  });

  g.add(plinth, base, cornice, shaft, topTrim, spire);
  return g;
}

export function createBarrelModel(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.45, metalness: 0.42 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, metalness: 0.2 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.45, 14), redMat);
  cyl.position.y = 0.725; cyl.castShadow = true; cyl.receiveShadow = true;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.28, 14), bandMat);
  stripe.position.y = 0.78;
  g.add(cyl, stripe);
  return g;
}

export function createSkyClouds(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  for (let i = 0; i < 18; i++) {
    const cluster = new THREE.Group();
    const ang = (i / 18) * Math.PI * 2;
    const rad = 110 + (i % 4) * 58;
    cluster.position.set(Math.cos(ang) * rad, 88 + (i % 3) * 18, Math.sin(ang) * rad);
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + p * 4, 8, 6), mat);
      puff.position.set((p - 1) * 14, p === 1 ? 3 : 0, (p % 2) * 4);
      puff.scale.set(1.5, 0.52, 1.0);
      cluster.add(puff);
    }
    g.add(cluster);
  }
  return g;
}

export function createOperatorModel(
  textures: ProceduralTextureSet,
  vestHex: number,
  shirtHex: number,
  accentHex: number
): OperatorRig {
  return createRealisticOperator(textures, vestHex, shirtHex, accentHex, createWeaponModel);
}

export function createHouseModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const extWallMat = new THREE.MeshStandardMaterial({ map: textures.concrete, normalMap: textures.concreteNormal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.88, metalness: 0.02 });
  const intWallMat = new THREE.MeshStandardMaterial({ map: textures.interiorWall, roughness: 0.92, metalness: 0.0 });
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.interiorFloor, roughness: 0.62, metalness: 0.06, envMapIntensity: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracottaRoof, normalMap: textures.roofNormal, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.7, metalness: 0.06 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.8, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.78, metalness: 0.04 });
  const winGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cb8ce, roughness: 0.06, metalness: 0.25, clearcoat: 1.0, envMapIntensity: 1.5, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide,
  });

  // Ground foundation plinth & raised tile interior floor (top = y + 0.14)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 7.4), trimMat);
  plinth.position.y = -0.58; plinth.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.12, 6.7), floorMat);
  floor.position.y = 0.08; floor.receiveShadow = true;
  g.add(plinth, floor);

  // Build hollow walls matching addHollowBuildingColliders (9.2m x 7.0m, 2.5m doorway at front +Z)
  const wallH = 3.65;
  const wy = 0.14 + wallH / 2;
  const makeWall = (w: number, h: number, d: number, x: number, y: number, z: number, mat = extWallMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // Back wall (-Z = -3.38)
  makeWall(9.2, wallH, 0.26, 0, wy, -3.38);
  // Side walls
  makeWall(0.26, wallH, 7.0, -4.48, wy, 0);
  makeWall(0.26, wallH, 7.0, 4.48, wy, 0);
  // Front walls flanking wide 2.5m open doorway (-1.25 .. +1.25)
  makeWall(3.36, wallH, 0.26, -2.92, wy, 3.38);
  makeWall(3.36, wallH, 0.26, 2.92, wy, 3.38);
  // Header lintel above doorway (open below y = 2.55!)
  makeWall(2.56, 1.24, 0.26, 0, 3.17, 3.38);

  // Interior warm plaster accent liner on back & sides
  const linerB = new THREE.Mesh(new THREE.PlaneGeometry(8.72, wallH - 0.1), intWallMat);
  linerB.position.set(0, wy, -3.22);
  const linerL = new THREE.Mesh(new THREE.PlaneGeometry(6.52, wallH - 0.1), intWallMat);
  linerL.position.set(-4.32, wy, 0); linerL.rotation.y = Math.PI / 2;
  const linerR = new THREE.Mesh(new THREE.PlaneGeometry(6.52, wallH - 0.1), intWallMat);
  linerR.position.set(4.32, wy, 0); linerR.rotation.y = -Math.PI / 2;
  g.add(linerB, linerL, linerR);

  // Door frame & wooden door swung open inward!
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.34), trimMat);
  frameL.position.set(-1.26, 1.4, 3.38);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.34), trimMat);
  frameR.position.set(1.26, 1.4, 3.38);
  const openDoor = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.38, 0.08), woodMat);
  openDoor.position.set(-1.05, 1.32, 2.75); openDoor.rotation.y = -1.2;
  g.add(frameL, frameR, openDoor);

  // Recessed windows (visual depth inside & out)
  [-2.9, 2.9].forEach((wx) => {
    const winF = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 0.32), winGlassMat);
    winF.position.set(wx, 2.1, 3.38);
    const frameF = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 0.36), trimMat);
    frameF.position.set(wx, 1.56, 3.38);
    const winB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.32), winGlassMat);
    winB.position.set(wx, 2.1, -3.38);
    g.add(winF, frameF, winB);
  });

  // Interior Furniture (matching table & crate colliders!)
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.08), woodMat);
  tableTop.position.set(-2.2, 0.98, -1.3); tableTop.castShadow = true; tableTop.receiveShadow = true;
  [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), trimMat);
    leg.position.set(-2.2 + lx, 0.54, -1.3 + lz);
    g.add(leg);
  });
  const crateIn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.12, 1.4), woodMat);
  crateIn.position.set(2.9, 0.7, -2.0); crateIn.castShadow = true; crateIn.receiveShadow = true;
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x8d4537, roughness: 0.96, metalness: 0.0 })
  );
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.155, -0.2);
  g.add(tableTop, crateIn, rug);

  // Overhanging True A-Frame Pitched Terracotta Roof (fixed peak orientation!) + Sealed Gable Ends
  const pitch = 0.44; // ~25.2 deg upward pitch from eaves to center ridge
  const halfSpan = 3.51;
  const overhang = 0.82;
  const eaveY = 3.79; // Exact top of masonry walls
  const ridgeY = eaveY + halfSpan * Math.tan(pitch); // ~5.44m peak
  const totalRun = halfSpan + overhang;
  const slopeLen = totalRun / Math.cos(pitch);
  const midZ = totalRun * 0.5;
  const midY = ridgeY - midZ * Math.tan(pitch) + 0.13;

  // slopeL covers -Z back half (negative rotation.x tilts -Z down & +Z ridge UP)
  const slopeL = new THREE.Mesh(new THREE.BoxGeometry(10.75, 0.26, slopeLen), roofMat);
  slopeL.position.set(0, midY, -midZ);
  slopeL.rotation.x = -pitch;
  slopeL.castShadow = true;
  slopeL.receiveShadow = true;

  // slopeR covers +Z front half (positive rotation.x tilts +Z down & -Z ridge UP)
  const slopeR = new THREE.Mesh(new THREE.BoxGeometry(10.75, 0.26, slopeLen), roofMat);
  slopeR.position.set(0, midY, midZ);
  slopeR.rotation.x = pitch;
  slopeR.castShadow = true;
  slopeR.receiveShadow = true;

  // Sealed triangular plaster gable walls on both left & right ends
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfSpan, eaveY - 0.04);
  gableShape.lineTo(halfSpan, eaveY - 0.04);
  gableShape.lineTo(0, ridgeY + 0.06);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.26, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.13);
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.computeVertexNormals();
  const gableL = new THREE.Mesh(gableGeo, extWallMat);
  gableL.position.x = -4.48;
  gableL.castShadow = true;
  gableL.receiveShadow = true;
  const gableR = new THREE.Mesh(gableGeo, extWallMat);
  gableR.position.x = 4.48;
  gableR.castShadow = true;
  gableR.receiveShadow = true;

  // Ridge cap tiles, eave timber fascia boards & terracotta chimney
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.34, 0.5), trimMat);
  ridge.position.y = ridgeY + 0.24;
  ridge.castShadow = true;
  const eaveDropY = ridgeY - totalRun * Math.tan(pitch) + 0.04;
  const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(10.82, 0.26, 0.14), woodMat);
  fasciaB.position.set(0, eaveDropY, -totalRun);
  const fasciaF = new THREE.Mesh(new THREE.BoxGeometry(10.82, 0.26, 0.14), woodMat);
  fasciaF.position.set(0, eaveDropY, totalRun);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.85, 0.92), extWallMat);
  chimney.position.set(2.45, ridgeY + 0.32, -1.65);
  chimney.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.12), trimMat);
  chimCap.position.set(2.45, ridgeY + 1.28, -1.65);

  // Sloped front porch awning with dual angled timber brackets
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, 1.42), roofMat);
  awning.position.set(0, 2.74, 4.02);
  awning.rotation.x = 0.26;
  awning.castShadow = true;
  [-1.35, 1.35].forEach((bx) => {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.12), woodMat);
    brace.position.set(bx, 2.48, 3.82);
    brace.rotation.x = -0.52;
    g.add(brace);
  });

  g.add(slopeL, slopeR, gableL, gableR, ridge, fasciaB, fasciaF, chimney, chimCap, awning);
  return g;
}

export function createWarehouseModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.concrete, normalMap: textures.concreteNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.86, metalness: 0.06 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x8f8a80, map: textures.interiorFloor, roughness: 0.68, metalness: 0.08, envMapIntensity: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.44, metalness: 0.56, envMapIntensity: 1.2 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2b323a, roughness: 0.44, metalness: 0.72, envMapIntensity: 1.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.46, metalness: 0.24 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.82, metalness: 0.04 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffefc2 });

  // Foundation plinth + smooth interior concrete slab (top = y + 0.14)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.4, 9.8), steelMat);
  plinth.position.y = -0.58; plinth.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.12, 8.9), floorMat);
  floor.position.y = 0.08; floor.receiveShadow = true;
  g.add(plinth, floor);

  // Hollow walls matching addHollowBuildingColliders (14.0m x 9.2m, wide 4.4m front & back roll-up bays)
  const wallH = 5.0;
  const wy = 0.14 + wallH / 2;
  const addW = (w: number, h: number, d: number, x: number, y: number, z: number, mat = wallMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  };
  addW(0.32, wallH, 9.2, -6.88, wy, 0);
  addW(0.32, wallH, 9.2, 6.88, wy, 0);
  // Front & back flanking bay walls (leaving 4.4m drive-through opening at center!)
  addW(4.8, wallH, 0.32, -4.6, wy, 4.48);
  addW(4.8, wallH, 0.32, 4.6, wy, 4.48);
  addW(4.8, wallH, 0.32, -4.6, wy, -4.48);
  addW(4.8, wallH, 0.32, 4.6, wy, -4.48);
  // Upper bay headers + rolled-up steel shutter drum
  addW(4.6, 1.35, 0.32, 0, 4.46, 4.48);
  addW(4.6, 1.35, 0.32, 0, 4.46, -4.48);
  addW(4.5, 0.48, 0.48, 0, 3.85, 4.4, steelMat);
  addW(4.5, 0.48, 0.48, 0, 3.85, -4.4, steelMat);

  // Exterior industrial hazard stripe
  addW(14.1, 0.38, 0.36, 0, 3.9, 4.48, accentMat);
  addW(14.1, 0.38, 0.36, 0, 3.9, -4.48, accentMat);

  // Pitched Industrial Corrugated Gable Roof + Steel Trusses + Skylights + Ridge Vent
  const wPitch = 0.15;
  const wHalfSpan = 4.64;
  const wOver = 0.62;
  const wEaveY = 5.14;
  const wRidgeY = wEaveY + wHalfSpan * Math.tan(wPitch);
  const wTotalRun = wHalfSpan + wOver;
  const wSlopeLen = wTotalRun / Math.cos(wPitch);
  const wMidZ = wTotalRun * 0.5;
  const wMidY = wRidgeY - wMidZ * Math.tan(wPitch) + 0.14;

  const wSlopeL = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.28, wSlopeLen), roofMat);
  wSlopeL.position.set(0, wMidY, -wMidZ); wSlopeL.rotation.x = -wPitch; wSlopeL.castShadow = true; wSlopeL.receiveShadow = true;
  const wSlopeR = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.28, wSlopeLen), roofMat);
  wSlopeR.position.set(0, wMidY, wMidZ); wSlopeR.rotation.x = wPitch; wSlopeR.castShadow = true; wSlopeR.receiveShadow = true;

  // Sealed steel gable end triangles
  const wGableShape = new THREE.Shape();
  wGableShape.moveTo(-wHalfSpan, wEaveY - 0.04);
  wGableShape.lineTo(wHalfSpan, wEaveY - 0.04);
  wGableShape.lineTo(0, wRidgeY + 0.08);
  wGableShape.closePath();
  const wGableGeo = new THREE.ExtrudeGeometry(wGableShape, { depth: 0.3, bevelEnabled: false });
  wGableGeo.translate(0, 0, -0.15);
  wGableGeo.rotateY(Math.PI / 2);
  wGableGeo.computeVertexNormals();
  const wGableL = new THREE.Mesh(wGableGeo, wallMat); wGableL.position.x = -6.88; wGableL.castShadow = true;
  const wGableR = new THREE.Mesh(wGableGeo, wallMat); wGableR.position.x = 6.88; wGableR.castShadow = true;

  const wRidgeVent = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.42, 0.85), steelMat);
  wRidgeVent.position.y = wRidgeY + 0.24;
  wRidgeVent.castShadow = true;
  g.add(wSlopeL, wSlopeR, wGableL, wGableR, wRidgeVent);

  [-3.8, 0, 3.8].forEach((tx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 8.8), steelMat);
    beam.position.set(tx, 4.92, 0);
    g.add(beam);
  });
  // Overhead industrial warm pendant fixtures
  [-3.4, 3.4].forEach((lx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.35), lampMat);
    lamp.position.set(lx, 4.72, 0);
    g.add(lamp);
  });

  // Interior cargo crate cover matching collider coords!
  const cL = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.52, 1.72), woodMat);
  cL.position.set(-3.9, 0.9, -0.6); cL.castShadow = true; cL.receiveShadow = true;
  const cR = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.46, 1.76), woodMat);
  cR.position.set(4.1, 0.87, 1.1); cR.castShadow = true; cR.receiveShadow = true;
  g.add(cL, cR);
  return g;
}

export function createContainerModel(textures: ProceduralTextureSet, variant: 'red' | 'teal' | 'yellow'): THREE.Group {
  const g = new THREE.Group();
  const tex = variant === 'red' ? textures.containerRed : variant === 'teal' ? textures.containerTeal : textures.containerYellow;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.42 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.45, metalness: 0.72 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.9, 2.7), railMat);
  plinth.position.y = -0.85;
  const box = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.7, 2.6), mat);
  box.position.y = 1.35; box.castShadow = true; box.receiveShadow = true;
  g.add(plinth, box);
  [[-3.25, -1.25], [3.25, -1.25], [-3.25, 1.25], [3.25, 1.25]].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.82, 0.24), railMat);
    post.position.set(cx, 1.36, cz);
    g.add(post);
  });
  return g;
}

export function createSiloModel(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8d6ce, roughness: 0.42, metalness: 0.58 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xb9382c, roughness: 0.52, metalness: 0.35 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.85, metalness: 0.2 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 2.2, 14), baseMat);
  plinth.position.y = -0.7;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 6.2, 16), steelMat);
  cyl.position.y = 3.1; cyl.castShadow = true; cyl.receiveShadow = true;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.39, 2.39, 0.72, 16), ringMat);
  stripe.position.y = 4.4;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
  dome.position.y = 6.2; dome.scale.y = 0.45; dome.castShadow = true;
  g.add(plinth, cyl, stripe, dome);
  return g;
}

export function createWatchtowerModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.88, metalness: 0.04 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.terracottaRoof, normalMap: textures.roofNormal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.74, metalness: 0.06 });

  [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.8, 0.32), woodMat);
    leg.position.set(lx, 2.0, lz); leg.castShadow = true;
    g.add(leg);
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 3.5), woodMat);
  deck.position.y = 4.0; deck.castShadow = true; deck.receiveShadow = true;
  const railGeo = new THREE.BoxGeometry(3.4, 0.85, 0.18);
  const railF = new THREE.Mesh(railGeo, woodMat); railF.position.set(0, 4.55, 1.6);
  const railB = new THREE.Mesh(railGeo, woodMat); railB.position.set(0, 4.55, -1.6);
  const railL = new THREE.Mesh(railGeo, woodMat); railL.rotation.y = Math.PI / 2; railL.position.set(-1.6, 4.55, 0);
  const railR = new THREE.Mesh(railGeo, woodMat); railR.rotation.y = Math.PI / 2; railR.position.set(1.6, 4.55, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.4, 4), roofMat);
  roof.position.y = 6.95; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
  g.add(deck, railF, railB, railL, railR, roof);
  return g;
}

export function createCrateStackModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.86, metalness: 0.04 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.5), mat);
  c1.position.set(-0.7, 0.7, 0); c1.castShadow = true; c1.receiveShadow = true;
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, 1.3), mat);
  c2.position.set(0.85, 0.625, 0.25); c2.rotation.y = 0.25; c2.castShadow = true; c2.receiveShadow = true;
  const c3 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 1.15), mat);
  c3.position.set(-0.35, 1.95, -0.05); c3.rotation.y = -0.3; c3.castShadow = true;
  g.add(c1, c2, c3);
  return g;
}

export function createSandbagModel(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xbda77e, roughness: 0.94, metalness: 0.0 });
  for (let row = 0; row < 2; row++) {
    for (let i = -2; i <= 2; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.64), mat);
      bag.position.set(i * 0.82 + (row === 1 ? 0.35 : 0), 0.22 + row * 0.42, (i % 2) * 0.04);
      bag.castShadow = true; bag.receiveShadow = true;
      g.add(bag);
    }
  }
  return g;
}

/** Build arched tapering V-folded coconut palm frond geometry */
function makePalmFrondGeo(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1.55, 4.15, 2, 7);
  geo.translate(0, 2.075, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / 4.15));
    // Gentle upward arch near stem, graceful droop toward tip
    const archZ = Math.pow(t, 1.75) * 1.48 - Math.sin(t * Math.PI) * 0.32;
    // Subtle V-fold along spine for real 3D lighting across leaflets
    const vFold = Math.abs(x) * 0.22;
    pos.setZ(i, archZ + vFold);
    // Taper gently at base and tip
    pos.setX(i, x * (0.6 + 0.55 * Math.sin(Math.pow(t, 0.7) * Math.PI)));
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

let cachedPalmFrondGeo: THREE.BufferGeometry | null = null;
let cachedLeafCardGeo: THREE.BufferGeometry | null = null;
let cachedPineBoughGeo: THREE.BufferGeometry | null = null;

function getSharedFoliageGeos() {
  if (!cachedPalmFrondGeo) cachedPalmFrondGeo = makePalmFrondGeo();
  if (!cachedLeafCardGeo) {
    cachedLeafCardGeo = new THREE.PlaneGeometry(3.2, 3.0, 2, 2);
    const p = cachedLeafCardGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i));
      p.setZ(i, -r * r * 0.08);
    }
    cachedLeafCardGeo.computeVertexNormals();
  }
  if (!cachedPineBoughGeo) {
    cachedPineBoughGeo = new THREE.PlaneGeometry(2.6, 3.2, 2, 2);
    cachedPineBoughGeo.translate(0, 1.35, 0);
    const p = cachedPineBoughGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = Math.max(0, p.getY(i) / 3.0);
      p.setZ(i, Math.pow(t, 1.6) * 0.42);
    }
    cachedPineBoughGeo.computeVertexNormals();
  }
  return { frond: cachedPalmFrondGeo, leaf: cachedLeafCardGeo, pine: cachedPineBoughGeo };
}

export function createPalmTreeModel(textures: ProceduralTextureSet, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.palmBark, roughness: 0.94, metalness: 0.0 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: textures.palmFrond,
    color: 0xf4fce8,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.0,
  });
  const leafMatShade = new THREE.MeshStandardMaterial({
    map: textures.palmFrond,
    color: 0xc2d8a6,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x5c3c1e, roughness: 0.85 });

  const h = 7.6 + (Math.random() - 0.5) * 2.4;
  const leanX = (Math.random() - 0.5) * 2.1;
  const leanZ = (Math.random() - 0.5) * 1.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(leanX * 0.25, h * 0.34, leanZ * 0.25),
    new THREE.Vector3(leanX * 0.68, h * 0.68, leanZ * 0.68),
    new THREE.Vector3(leanX, h, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.27, 8, false);
  // Subtle natural trunk taper from flared root base to slender crown neck
  const pos = trunkGeo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 9);
    const t = ring / 14;
    curve.getPointAt(Math.min(1, t), center);
    v.fromBufferAttribute(pos, i).sub(center);
    const taper = t < 0.1 ? 1.55 - t * 3.5 : 1.18 - t * 0.54;
    v.multiplyScalar(taper).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.name = 'crown';
  crown.position.set(leanX, h - 0.08, leanZ);

  // Full cluster of coconuts tucked beneath frond bases
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2 + 0.25;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.165, 7, 6), nutMat);
    nut.position.set(Math.cos(a) * 0.26, -0.24 - (c % 2) * 0.08, Math.sin(a) * 0.26);
    crown.add(nut);
  }

  const { frond } = getSharedFoliageGeos();
  // 3 dense layered whorls = 18 feathered arched fronds per palm!
  const whorls = [
    { count: 7, tilt: 1.32, scale: 1.12, offset: 0.0, mat: leafMatShade },
    { count: 6, tilt: 0.94, scale: 1.04, offset: 0.42, mat: leafMat },
    { count: 5, tilt: 0.52, scale: 0.78, offset: 0.85, mat: leafMat },
  ];
  whorls.forEach((w) => {
    for (let i = 0; i < w.count; i++) {
      const m = new THREE.Mesh(frond, w.mat);
      m.rotation.order = 'YXZ';
      m.rotation.y = (i / w.count) * Math.PI * 2 + w.offset + (Math.random() - 0.5) * 0.2;
      m.rotation.x = w.tilt + (Math.random() - 0.5) * 0.14;
      m.scale.setScalar(w.scale + (Math.random() - 0.5) * 0.16);
      m.castShadow = true;
      crown.add(m);
    }
  });
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function createBroadleafTreeModel(textures: ProceduralTextureSet, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ map: textures.bark, normalMap: textures.barkNormal, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.94, metalness: 0.0 });
  const leafMatSun = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    color: 0xeef8d4,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.74,
  });
  const leafMatMid = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    color: 0xc2dc9c,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const leafMatDeep = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    color: 0x8ea970,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });

  // Flared organic trunk with subtle root buttresses
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.64, 4.1, 10), barkMat);
  trunk.position.y = 1.78;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.name = 'crown';
  crown.position.y = 3.35;

  const { leaf } = getSharedFoliageGeos();
  // 6 spreading forked limbs with lush dense multi-tone leaf sprays (36+ cards total!)
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
    const limbLen = 2.85 + Math.random() * 0.85;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, limbLen, 7), barkMat);
    limb.position.set(Math.sin(ba) * limbLen * 0.35, limbLen * 0.34, Math.cos(ba) * limbLen * 0.35);
    limb.rotation.order = 'YXZ';
    limb.rotation.y = ba;
    limb.rotation.x = 0.68;
    limb.castShadow = true;
    crown.add(limb);

    const tipX = Math.sin(ba) * 2.25;
    const tipY = 1.55 + (b % 2) * 0.62;
    const tipZ = Math.cos(ba) * 2.25;
    for (let c = 0; c < 4; c++) {
      const mat = c === 0 ? leafMatSun : c === 1 ? leafMatMid : leafMatDeep;
      const card = new THREE.Mesh(leaf, mat);
      card.position.set(
        tipX + (Math.random() - 0.5) * 1.45,
        tipY + (Math.random() - 0.5) * 1.1,
        tipZ + (Math.random() - 0.5) * 1.45
      );
      card.rotation.set(
        (Math.random() - 0.5) * 1.35,
        ba + c * 0.92 + (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.8
      );
      card.scale.setScalar(0.95 + Math.random() * 0.52);
      card.castShadow = true;
      crown.add(card);
    }
  }
  // Inner dense shaded crown core + sunlit upper canopy dome
  for (let top = 0; top < 12; top++) {
    const isApex = top >= 5;
    const card = new THREE.Mesh(leaf, isApex ? leafMatSun : leafMatDeep);
    const rad = isApex ? 1.8 : 1.3;
    const ang = (top / 12) * Math.PI * 2;
    card.position.set(
      Math.cos(ang) * rad * Math.random(),
      (isApex ? 2.9 : 1.9) + Math.random() * 1.1,
      Math.sin(ang) * rad * Math.random()
    );
    card.rotation.set((Math.random() - 0.5) * 1.15, ang + Math.random(), (Math.random() - 0.5) * 0.7);
    card.scale.setScalar(1.0 + Math.random() * 0.4);
    card.castShadow = true;
    crown.add(card);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function createPineTreeModel(textures: ProceduralTextureSet, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.bark, normalMap: textures.barkNormal, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.94, metalness: 0.0 });
  const boughMatSun = new THREE.MeshStandardMaterial({
    map: textures.pineBough,
    color: 0xe6f2d8,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const boughMatDeep = new THREE.MeshStandardMaterial({
    map: textures.pineBough,
    color: 0xaac49c,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 9.6, 8), trunkMat);
  trunk.position.y = 4.4;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.name = 'crown';
  const { pine } = getSharedFoliageGeos();
  // 6 dense tiered whorls (~40 needle boughs) for rich alpine conifer silhouettes!
  const tiers = [
    { y: 2.0, count: 8, rScale: 1.28, tilt: 1.2, mat: boughMatDeep },
    { y: 3.3, count: 8, rScale: 1.12, tilt: 1.14, mat: boughMatDeep },
    { y: 4.6, count: 7, rScale: 0.95, tilt: 1.04, mat: boughMatSun },
    { y: 5.9, count: 6, rScale: 0.78, tilt: 0.92, mat: boughMatSun },
    { y: 7.1, count: 6, rScale: 0.58, tilt: 0.76, mat: boughMatSun },
    { y: 8.2, count: 5, rScale: 0.38, tilt: 0.52, mat: boughMatSun },
  ];
  tiers.forEach((tier, ti) => {
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + ti * 0.48;
      const bough = new THREE.Mesh(pine, tier.mat);
      bough.position.set(0, tier.y, 0);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = a;
      bough.rotation.x = tier.tilt + (Math.random() - 0.5) * 0.14;
      bough.scale.setScalar(tier.rScale);
      bough.castShadow = true;
      crown.add(bough);
    }
  });
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function createGlooWallModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    map: textures.glooWall,
    color: 0x9ce3ff,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.92,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe6f8ff, roughness: 0.25, metalness: 0.2, emissive: 0x38bdf8, emissiveIntensity: 0.25 });
  const center = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.36), mat);
  center.position.y = 1.25; center.castShadow = true; center.receiveShadow = true;
  const left = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.25, 0.34), mat);
  left.position.set(-1.68, 1.125, 0.36); left.rotation.y = 0.45; left.castShadow = true;
  const right = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.25, 0.34), mat);
  right.position.set(1.68, 1.125, 0.36); right.rotation.y = -0.45; right.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.42), rimMat);
  cap.position.y = 2.52;
  g.add(center, left, right, cap);
  return g;
}

export function createLootPickupModel(type: LootType): THREE.Group {
  const g = new THREE.Group();
  const colorMap: Record<LootType, number> = {
    medkit: 0x22c55e,
    ammo: 0xf59e0b,
    armor2: 0x3b82f6,
    armor3: 0x8b5cf6,
    gloo: 0x38bdf8,
    grenade: 0xef4444,
    m4a1: 0xf59e0b,
    ak47: 0xf97316,
    scar: 0xeab308,
    mp40: 0x38bdf8,
    ump: 0x0ea5e9,
    m1887: 0xfb7185,
    awm: 0xef4444,
  };
  const glowColor = colorMap[type];

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.78, 22),
    new THREE.MeshBasicMaterial({ color: glowColor, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  const itemGroup = new THREE.Group();
  itemGroup.name = 'spin';
  itemGroup.position.y = 0.62;
  g.add(itemGroup);

  if (type === 'medkit') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.32), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 0.35 }));
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 0.35 }));
    itemGroup.add(box, crossH, crossV);
  } else if (type === 'ammo') {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.4), new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.5 }));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
    itemGroup.add(crate, band);
  } else if (type === 'armor2' || type === 'armor3') {
    const vestColor = type === 'armor3' ? 0x5b21b6 : 0x1d4ed8;
    const plateColor = type === 'armor3' ? 0xddd6fe : 0x93c5fd;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.28), new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.42, metalness: 0.5 }));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.32), new THREE.MeshStandardMaterial({ color: plateColor, roughness: 0.28, metalness: 0.72 }));
    itemGroup.add(vest, plate);
  } else if (type === 'gloo') {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.25, emissive: 0x0284c7, emissiveIntensity: 0.42 }));
    itemGroup.add(orb);
  } else if (type === 'grenade') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3f4a3c, roughness: 0.55, metalness: 0.4 }));
    const ringBand = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 6, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8 }));
    cap.position.y = 0.24;
    itemGroup.add(body, ringBand, cap);
  } else {
    const gun = createWeaponModel(type);
    gun.scale.setScalar(1.22);
    gun.rotation.y = Math.PI / 2;
    itemGroup.add(gun);
  }

  return g;
}

export function createAirdropModel(): THREE.Group {
  const g = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.52, metalness: 0.55 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.3 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.5, 1.85), crateMat);
  crate.position.y = 0.75; crate.castShadow = true; crate.receiveShadow = true;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.32, 1.95), lidMat);
  lid.position.y = 1.56; lid.castShadow = true;
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.85, 85, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  beacon.position.y = 43;
  beacon.name = 'beacon';
  g.add(crate, lid, beacon);
  return g;
}

/**
 * Multi-part realistic concrete & steel arched highway bridge spanning the circular moat river.
 * Origin sits at world (0, 0, 0) rotated by `rotation.y = -spec.angle` so deck matches `bridgeHeightAt` 1:1.
 */
export function createBridgeModel(spec: BridgeSpec, textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const len = spec.endR - spec.startR;
  const hw = spec.width * 0.5;
  const segs = 20;

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x9ea2a6,
    map: textures.concrete,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
    metalness: 0.06,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x353940,
    roughness: 0.9,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b5563,
    roughness: 0.34,
    metalness: 0.78,
    envMapIntensity: 1.25,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.28,
    metalness: 0.88,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  // Segmented arched road deck, curbs, guardrails, and dashed center lane lines
  const deckSegLen = len / segs;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const tm = (t0 + t1) * 0.5;
    const x0 = spec.startR + t0 * len;
    const x1 = spec.startR + t1 * len;
    const y0 = spec.baseY + Math.sin(t0 * Math.PI) * spec.archRise;
    const y1 = spec.baseY + Math.sin(t1 * Math.PI) * spec.archRise;
    const ym = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, x1 - x0);
    const segRealLen = Math.hypot(x1 - x0, y1 - y0) + 0.14;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(segRealLen, 0.72, spec.width + 0.6), concreteMat);
    slab.position.set(spec.startR + tm * len, ym - 0.36, 0);
    slab.rotation.z = slope;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    const road = new THREE.Mesh(new THREE.BoxGeometry(segRealLen, 0.08, spec.width - 1.7), asphaltMat);
    road.position.set(spec.startR + tm * len, ym - 0.02, 0);
    road.rotation.z = slope;
    road.receiveShadow = true;
    g.add(road);

    // Side concrete curbs / walkways
    [-hw + 0.42, hw - 0.42].forEach((cz) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(segRealLen, 0.34, 1.05), concreteMat);
      curb.position.set(spec.startR + tm * len, ym + 0.17, cz);
      curb.rotation.z = slope;
      curb.receiveShadow = true;
      g.add(curb);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(segRealLen, 0.14, 0.14), steelMat);
      railTop.position.set(spec.startR + tm * len, ym + 1.18, cz + (cz > 0 ? 0.32 : -0.32));
      railTop.rotation.z = slope;
      g.add(railTop);

      const railMid = new THREE.Mesh(new THREE.BoxGeometry(segRealLen, 0.08, 0.08), steelMat);
      railMid.position.set(spec.startR + tm * len, ym + 0.72, cz + (cz > 0 ? 0.32 : -0.32));
      railMid.rotation.z = slope;
      g.add(railMid);
    });

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(deckSegLen * 0.56, 0.04, 0.24), stripeMat);
      dash.position.set(spec.startR + tm * len, ym + 0.03, 0);
      dash.rotation.z = slope;
      g.add(dash);
    }

    // Steel vertical railing posts + bridge lamps every 4th segment
    if (i % 2 === 0) {
      [-hw + 0.72, hw - 0.72].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.16), steelMat);
        post.position.set(x0, y0 + 0.62, pz);
        g.add(post);
      });
    }
    if (i === 5 || i === 10 || i === 15) {
      [-hw + 0.72, hw - 0.72].forEach((lz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), steelMat);
        pole.position.set(x0, y0 + 2.3, lz);
        pole.castShadow = true;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.1), steelMat);
        arm.position.set(x0, y0 + 4.5, lz + (lz > 0 ? -0.45 : 0.45));
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.45), lampGlowMat);
        bulb.position.set(x0, y0 + 4.38, lz + (lz > 0 ? -0.85 : 0.85));
        g.add(pole, arm, bulb);
      });
    }
  }

  // Twin concrete river pilings + stone abutment approaches grounded deep below riverbed
  [0.06, 0.34, 0.66, 0.94].forEach((tf) => {
    const px = spec.startR + tf * len;
    const py = spec.baseY + Math.sin(tf * Math.PI) * spec.archRise - 0.6;
    const pierH = py + 4.8;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, spec.width + 1.2), concreteMat);
    cap.position.set(px, py - 0.4, 0);
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);
    [-hw * 0.62, hw * 0.62].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, pierH, 12), concreteMat);
      col.position.set(px, py - pierH * 0.5 - 0.4, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    });
  });

  // Dramatic steel suspension towers & parabolic main cables
  [0.24, 0.76].forEach((tf) => {
    const tx = spec.startR + tf * len;
    const ty = spec.baseY + Math.sin(tf * Math.PI) * spec.archRise;
    [-hw - 0.15, hw + 0.15].forEach((tz) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 13.5, 1.0), steelMat);
      tower.position.set(tx, ty + 6.4, tz);
      tower.castShadow = true;
      g.add(tower);
    });
    const crossTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, spec.width + 1.4), steelMat);
    crossTop.position.set(tx, ty + 12.6, 0);
    crossTop.castShadow = true;
    const crossMid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, spec.width + 1.1), steelMat);
    crossMid.position.set(tx, ty + 8.4, 0);
    g.add(crossTop, crossMid);
  });

  // Main suspension cables spanning both steel towers
  [-hw - 0.15, hw + 0.15].forEach((cz) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = spec.startR + t * len;
      const deckY = spec.baseY + Math.sin(t * Math.PI) * spec.archRise;
      const cH = t < 0.24
        ? 1.5 + (t / 0.24) * 11.4
        : t > 0.76
          ? 1.5 + ((1 - t) / 0.24) * 11.4
          : 4.5 + Math.pow(Math.abs(t - 0.5) / 0.26, 2) * 8.4;
      pts.push(new THREE.Vector3(x, deckY + cH, cz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.12, 8, false), cableMat);
    cable.castShadow = true;
    g.add(cable);

    // Vertical suspender hangers
    for (let i = 2; i <= 22; i += 2) {
      const t = i / 24;
      const hx = spec.startR + t * len;
      const deckY = spec.baseY + Math.sin(t * Math.PI) * spec.archRise;
      const topPt = curve.getPoint(t);
      const h = Math.max(0.5, topPt.y - deckY);
      const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, h, 5), cableMat);
      hanger.position.set(hx, deckY + h * 0.5, cz);
      g.add(hanger);
    }
  });

  // Align bridge along exact radial cardinal angle spec.angle
  g.rotation.y = -spec.angle;
  return g;
}

/** Weathered wooden riverbank pier with pilings, rope bollards, and a moored rowboat */
export function createRiverDockModel(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c5838,
    map: textures.bark,
    roughness: 0.9,
    metalness: 0.02,
  });
  const boatMat = new THREE.MeshStandardMaterial({ color: 0xb24a36, roughness: 0.62, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.72, metalness: 0.04 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 12.5), woodMat);
  deck.position.set(0, 1.35, 5.2);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  [-1.45, 1.45].forEach((px) => {
    [1.0, 5.2, 9.2, 11.2].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 5.2, 8), woodMat);
      piling.position.set(px, 0.0, pz);
      piling.castShadow = true;
      g.add(piling);
    });
  });

  // Moored wooden rowboat gently floating beside pier
  const boat = new THREE.Group();
  boat.position.set(3.2, 0.28, 8.6);
  boat.rotation.y = 0.22;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.68, 4.2), boatMat);
  hull.castShadow = true;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.4, 4), boatMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1.0, 1.0, 0.56);
  bow.position.set(0, 0, 2.55);
  const bench1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.42), trimMat);
  bench1.position.set(0, 0.26, -0.7);
  const bench2 = bench1.clone();
  bench2.position.z = 0.7;
  boat.add(hull, bow, bench1, bench2);
  g.add(boat);

  return g;
}
