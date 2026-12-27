import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { ALL_WEAPONS, WeaponId } from './types';

export interface OperatorRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  headGroup: THREE.Group;
  ponytail?: THREE.Group;
  skirt?: THREE.Group;
  scarf?: THREE.Group;
  beltTail?: THREE.Group;
  characterId?: string;
  weaponMeshes: Record<WeaponId, THREE.Group>;
  weaponMount: THREE.Group;
  muzzlePoint: THREE.Object3D;
  parachuteGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  hitFlashMats: THREE.MeshStandardMaterial[];
  setOutfit: (vestHex: number, shirtHex: number, accentHex: number) => void;
  setSkinTone: (skinHex: number, hairHex?: number) => void;
  setActiveWeapon: (weapon: WeaponId) => void;
}

/** Smooth organic capsule limb helper */
function makeTaperedLimb(rTop: number, rBot: number, len: number, radialSegs = 12): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegs, 4);
  geo.translate(0, -len / 2, 0);
  return geo;
}

export function createRealisticOperator(
  textures: ProceduralTextureSet,
  vestHex: number,
  shirtHex: number,
  accentHex: number,
  createWeaponModel: (id: WeaponId) => THREE.Group
): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Calibrated PBR Material Library (varied roughness & metalness for realism)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a078,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.25,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xf6c9a8),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: textures.faceMap,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.22,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xf8cfaf),
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1815,
    roughness: 0.86,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: shirtHex,
    map: textures.fabricWeave,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
    metalness: 0.02,
    sheen: 0.55,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xdbe4ee),
  });
  const vestMat = new THREE.MeshPhysicalMaterial({
    color: vestHex,
    map: textures.vestMolle,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.52,
    metalness: 0.22,
    sheen: 0.35,
    sheenRoughness: 0.65,
    envMapIntensity: 1.15,
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c323a,
    map: textures.fabricWeave,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.78,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f1d1a,
    roughness: 0.38,
    metalness: 0.2,
    clearcoat: 0.38,
    clearcoatRoughness: 0.32,
  });
  const armorShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x21252b,
    roughness: 0.3,
    metalness: 0.55,
    clearcoat: 0.5,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.36,
    metalness: 0.3,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xaab2bd,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.45,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1f33,
    roughness: 0.05,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 0.28,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x3b3832,
    roughness: 0.82,
    metalness: 0.06,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x15171a,
    roughness: 0.95,
    metalness: 0.0,
  });
  const bedrollMat = new THREE.MeshStandardMaterial({
    color: 0x5c624b,
    map: textures.fabricWeave,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Soft contact shadow disc grounded flush at feet (y = 0.03)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.62 })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // --- Sculpted Athletic Pelvis / Hips (y = 0.92) ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.18, 14), pantsMat);
  pelvis.scale.set(1.18, 1, 0.82);
  pelvis.position.y = 0.93;
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  bodyGroup.add(pelvis);

  // Tactical Utility Belt + Metal Cobra Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.075, 16), leatherMat);
  belt.scale.set(1.2, 1, 0.86);
  belt.position.y = 0.99;
  belt.castShadow = true;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.062, 0.035), steelMat);
  buckle.position.set(0, 0.99, 0.168);
  bodyGroup.add(buckle);

  // Side utility pouches on belt
  [-0.22, 0.22].forEach((px) => {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.11), vestMat);
    pouch.position.set(px, 0.95, 0.02);
    pouch.castShadow = true;
    bodyGroup.add(pouch);
  });

  // Drop-leg Pistol Holster on right thigh
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, 0.89, 0);

    // Thigh (muscular tapered capsule)
    const thigh = new THREE.Mesh(makeTaperedLimb(0.118, 0.088, 0.44, 14), pantsMat);
    thigh.scale.set(0.95, 1, 1.06);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    // Cargo pocket on outer thigh
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.15, 0.12), pantsMat);
    cargo.position.set(side * 0.095, -0.2, 0);
    hip.add(cargo);

    // Right thigh drop-leg sidearm holster
    if (side === 1) {
      const thighStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.1, 0.04, 14), strapMat);
      thighStrap.position.y = -0.18;
      hip.add(thighStrap);
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.1), leatherMat);
      holster.position.set(0.115, -0.18, 0.01);
      const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.055), armorShellMat);
      pistolGrip.position.set(0.115, -0.09, -0.015);
      pistolGrip.rotation.x = -0.3;
      hip.add(holster, pistolGrip);
    }

    // Articulated Knee Joint (y = -0.43 relative to hip)
    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 8), pantsMat);
    knee.add(kneeJoint);

    // Molded hard-shell tactical knee pad
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8, 0, Math.PI, 0, Math.PI), armorShellMat);
    kneePad.position.set(0, 0.0, 0.048);
    kneePad.scale.set(0.95, 1.05, 0.65);
    kneePad.castShadow = true;
    knee.add(kneePad);

    // Tapered calf / shin
    const calf = new THREE.Mesh(makeTaperedLimb(0.088, 0.068, 0.36, 12), pantsMat);
    calf.castShadow = true;
    calf.receiveShadow = true;
    knee.add(calf);

    // Sculpted Combat Boot (grounded bottom flush at y = 0!)
    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.37, 0);
    knee.add(bootGroup);

    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.072, 0.11, 12), leatherMat);
    bootAnkle.position.y = 0.015;
    bootAnkle.castShadow = true;
    const bootBody = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.085, 0.22), leatherMat);
    bootBody.position.set(0, -0.042, 0.042);
    bootBody.castShadow = true;
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), leatherMat);
    toeCap.scale.set(0.98, 0.68, 1.15);
    toeCap.position.set(0, -0.042, 0.138);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.032, 0.285), soleMat);
    sole.position.set(0, -0.076, 0.056);
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.028, 0.082), soleMat);
    heel.position.set(0, -0.079, -0.042);
    const lacePlate = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.022, 0.11), strapMat);
    lacePlate.position.set(0, -0.002, 0.072);
    lacePlate.rotation.x = 0.55;
    bootGroup.add(bootAnkle, bootBody, toeCap, sole, heel, lacePlate);

    return { hip, knee };
  };

  const lLeg = buildLeg(-1);
  const rLeg = buildLeg(1);
  bodyGroup.add(lLeg.hip, rLeg.hip);

  // --- Articulated Athletic Upper Torso (pivoted at waist y = 0.99) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.99, 0);
  bodyGroup.add(torsoGroup);

  // V-taper athletic abdomen & ribcage
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.175, 0.02),
    new THREE.Vector2(0.168, 0.12),
    new THREE.Vector2(0.198, 0.28),
    new THREE.Vector2(0.222, 0.42),
    new THREE.Vector2(0.185, 0.5),
    new THREE.Vector2(0.095, 0.53),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 16);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.scale.set(1.18, 1.0, 0.78);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Collar / Tactical Neck Gaiter
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.08, 14), vestMat);
  collar.position.set(0, 0.52, 0);
  torsoGroup.add(collar);

  // Sculpted Kevlar Ballistic Plate Carrier Vest (front + back contoured plates)
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.075), vestMat);
  frontPlate.position.set(0, 0.29, 0.135);
  frontPlate.rotation.x = -0.05;
  frontPlate.castShadow = true;
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.35, 0.068), vestMat);
  backPlate.position.set(0, 0.29, -0.135);
  backPlate.castShadow = true;
  torsoGroup.add(frontPlate, backPlate);

  // Side cummerbund straps
  const cummerbund = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.195, 0.16, 16), strapMat);
  cummerbund.scale.set(1.16, 1, 0.76);
  cummerbund.position.set(0, 0.19, 0);
  torsoGroup.add(cummerbund);

  // Over-shoulder padded vest straps
  [-0.125, 0.125].forEach((sx) => {
    const sStrap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, 0.29), strapMat);
    sStrap.position.set(sx, 0.47, 0);
    sStrap.castShadow = true;
    torsoGroup.add(sStrap);
  });

  // 3 Front Rifle Magazine Pouches + Accent Velcro Patch
  [-0.095, 0, 0.095].forEach((mx) => {
    const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.135, 0.055), armorShellMat);
    magPouch.position.set(mx, 0.2, 0.185);
    magPouch.castShadow = true;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.032, 0.06), accentMat);
    flap.position.set(mx, 0.245, 0.187);
    torsoGroup.add(magPouch, flap);
  });

  // Chest Team Patch & Radio Walkie-Talkie
  const chestPatch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.015), accentMat);
  chestPatch.position.set(0.07, 0.37, 0.175);
  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.038), armorShellMat);
  radioBody.position.set(-0.115, 0.37, 0.172);
  const radioAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.14, 6), steelMat);
  radioAntenna.position.set(-0.13, 0.48, 0.168);
  const radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  radioLed.position.set(-0.106, 0.425, 0.192);
  torsoGroup.add(chestPatch, radioBody, radioAntenna, radioLed);

  // Sculpted trapezius slope connecting neck smoothly into shoulders
  const traps = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.225, 0.09, 14), shirtMat);
  traps.scale.set(1.18, 1.0, 0.72);
  traps.position.set(0, 0.495, -0.01);
  torsoGroup.add(traps);

  // Hydration tube curving over right shoulder strap
  const hydroCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.125, 0.36, -0.18),
    new THREE.Vector3(0.135, 0.495, -0.05),
    new THREE.Vector3(0.13, 0.485, 0.11),
    new THREE.Vector3(0.11, 0.39, 0.185),
  ]);
  const hydroTube = new THREE.Mesh(new THREE.TubeGeometry(hydroCurve, 14, 0.011, 6, false), armorShellMat);
  torsoGroup.add(hydroTube);

  // Level-3 Molded Tactical Backpack with Rolled Bedroll & Straps
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.28, -0.22);
  const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), vestMat);
  packMain.castShadow = true;
  const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.28, 12), vestMat);
  packTop.rotation.z = Math.PI / 2;
  packTop.position.set(0, 0.16, 0.0);
  const packStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.02), accentMat);
  packStripe.position.set(0, 0.06, -0.072);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.29, 12), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, -0.17, -0.015);
  bedroll.castShadow = true;
  const packAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.32, 6), steelMat);
  packAntenna.position.set(0.11, 0.28, -0.02);
  packGroup.add(packMain, packTop, packStripe, bedroll, packAntenna);
  torsoGroup.add(packGroup);

  // --- Sculpted Head, Neck, Hair, Face, Comms Headset & Tactical Helmet ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.1, 12), skinMat);
  neck.position.set(0, -0.01, 0);
  neck.castShadow = true;
  headGroup.add(neck);

  // Sculpted cranium + tapered human jaw + realistic nose & ears
  const craniumGeo = new THREE.SphereGeometry(0.118, 22, 16);
  craniumGeo.scale(0.92, 1.13, 1.0);
  const cranium = new THREE.Mesh(craniumGeo, faceMat);
  cranium.rotation.y = -Math.PI / 2;
  cranium.position.set(0, 0.135, 0.008);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Subtle sculpted chin / jawline taper so profile reads clearly human
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), skinMat);
  jaw.scale.set(0.88, 0.62, 0.96);
  jaw.position.set(0, 0.045, 0.042);
  headGroup.add(jaw);

  // Refined nose bridge & tip
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.024), skinMat);
  noseBridge.position.set(0, 0.134, 0.122);
  noseBridge.rotation.x = -0.22;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), skinMat);
  noseTip.scale.set(1.0, 0.82, 1.12);
  noseTip.position.set(0, 0.112, 0.132);
  headGroup.add(noseBridge, noseTip);

  [-0.104, 0.104].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    ear.scale.set(0.42, 1.0, 0.68);
    ear.position.set(ex, 0.13, 0);
    headGroup.add(ear);
  });

  // Natural layered hair peeking from under helmet + sideburns
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.119, 14, 10, 0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.56), hairMat);
  hairBack.position.set(0, 0.146, -0.018);
  hairBack.scale.set(0.96, 1.02, 0.96);
  headGroup.add(hairBack);

  const frontBang = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.055), hairMat);
  frontBang.position.set(0, 0.194, 0.095);
  frontBang.rotation.x = 0.3;
  headGroup.add(frontBang);

  [-0.092, 0.092].forEach((sx) => {
    const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.032), hairMat);
    sideburn.position.set(sx, 0.135, 0.036);
    headGroup.add(sideburn);
  });

  // Sleek lightly-tinted wraparound ballistic glasses (face & eyes stay clearly visible!)
  const visorLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.117, 0.114, 0.044, 18, 1, true, -0.92, 1.84),
    visorMat
  );
  visorLens.position.set(0, 0.148, 0.014);
  headGroup.add(visorLens);

  const visorFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(0.119, 0.119, 0.01, 18, 1, true, -0.95, 1.9),
    armorShellMat
  );
  visorFrame.position.set(0, 0.171, 0.014);
  headGroup.add(visorFrame);

  // Sleek Tactical FAST Helmet with NVG Mount, Rear Counterweight Pouch & Accent Stripe
  const helmetGeo = new THREE.SphereGeometry(0.136, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
  helmetGeo.scale(1.0, 0.95, 1.08);
  const helmet = new THREE.Mesh(helmetGeo, vestMat);
  helmet.position.set(0, 0.174, -0.008);
  helmet.castShadow = true;
  headGroup.add(helmet);

  const helmetBand = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.011, 8, 22), accentMat);
  helmetBand.rotation.x = Math.PI / 2 - 0.06;
  helmetBand.position.set(0, 0.2, -0.005);
  helmetBand.scale.set(0.98, 1.08, 1);
  headGroup.add(helmetBand);

  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.056, 0.032), armorShellMat);
  nvgMount.position.set(0, 0.232, 0.13);
  const rearPack = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.052, 0.038), armorShellMat);
  rearPack.position.set(0, 0.205, -0.145);
  headGroup.add(nvgMount, rearPack);

  // FAST Helmet Side ARC Rails & Chin Strap
  [-0.132, 0.132].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.125), armorShellMat);
    rail.position.set(rx, 0.185, 0.005);
    rail.rotation.x = 0.12;
    const chinStrap = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.135, 0.022), strapMat);
    chinStrap.position.set(rx * 0.72, 0.082, 0.025);
    chinStrap.rotation.z = rx > 0 ? 0.36 : -0.36;
    chinStrap.rotation.x = -0.18;
    headGroup.add(rail, chinStrap);
  });
  const chinCup = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.02, 0.034), strapMat);
  chinCup.position.set(0, 0.02, 0.052);
  headGroup.add(chinCup);

  // Padded Comms Headset Earcups & Boom Microphone
  [-0.125, 0.125].forEach((hx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.036, 12), armorShellMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(hx, 0.135, -0.005);
    const cupTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.042, 10), accentMat);
    cupTrim.rotation.z = Math.PI / 2;
    cupTrim.position.set(hx, 0.135, -0.005);
    headGroup.add(cup, cupTrim);
  });
  const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), steelMat);
  micBoom.rotation.z = Math.PI / 2.2;
  micBoom.rotation.y = 0.7;
  micBoom.position.set(-0.08, 0.092, 0.078);
  const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), armorShellMat);
  micTip.position.set(-0.03, 0.078, 0.112);
  headGroup.add(micBoom, micTip);

  // --- Articulated Two-Segment Arms with Shoulder Pauldrons, Elbows, Watch & Gloves ---
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.268, 0.44, 0);

    // Sculpted deltoid shoulder cap / pauldron
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 10), shirtMat);
    deltoid.scale.set(1.0, 1.1, 0.96);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.055, 0.055), accentMat);
    patch.position.set(side * 0.082, -0.03, 0);
    shoulder.add(patch);

    // Upper arm (tapered sleeve)
    const upperArm = new THREE.Mesh(makeTaperedLimb(0.074, 0.062, 0.27, 12), shirtMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Elbow joint
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), shirtMat);
    elbow.add(elbowBall);

    // Rolled tactical sleeve forearm (skin + glove cuff)
    const forearm = new THREE.Mesh(makeTaperedLimb(0.058, 0.044, 0.24, 10), skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Tactical Wristwatch on left arm
    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 10), armorShellMat);
      watch.position.y = -0.19;
      elbow.add(watch);
    }

    // Sculpted Tactical Armored Glove with palm, curled fingers, thumb & knuckle guard
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.088, 0.048), leatherMat);
    glove.position.set(0, -0.258, 0.008);
    glove.castShadow = true;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.036, 4, 6), leatherMat);
    thumb.position.set(side * -0.04, -0.252, 0.025);
    thumb.rotation.z = side * 0.6;
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.022, 0.024), armorShellMat);
    knuckle.position.set(0, -0.264, 0.034);
    [-0.024, -0.008, 0.008, 0.024].forEach((fx) => {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.028, 4, 6), leatherMat);
      finger.position.set(fx, -0.308, 0.016);
      finger.rotation.x = 0.42;
      elbow.add(finger);
    });
    elbow.add(glove, thumb, knuckle);

    return { shoulder, elbow };
  };

  const lArm = buildArm(-1);
  const rArm = buildArm(1);
  torsoGroup.add(lArm.shoulder, rArm.shoulder);

  // Weapon Mount attached to right forearm hand
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.04, -0.24, 0.06);
  weaponMount.rotation.x = Math.PI / 2;
  rArm.elbow.add(weaponMount);

  const weaponMeshes = {} as Record<WeaponId, THREE.Group>;
  ALL_WEAPONS.forEach((id) => {
    const wm = createWeaponModel(id);
    weaponMeshes[id] = wm;
    weaponMount.add(wm);
  });

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.03, 0.72);
  weaponMount.add(muzzlePoint);

  // Natural rifle-ready two-handed aim posture
  rArm.shoulder.rotation.x = -Math.PI / 2 + 0.28;
  rArm.elbow.rotation.x = -0.25;
  lArm.shoulder.rotation.x = -Math.PI / 2 + 0.42;
  lArm.shoulder.rotation.z = -0.34;
  lArm.elbow.rotation.x = -0.52;

  // Parachute canopy for aerial drop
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
  root.add(parachuteGroup);

  const setActiveWeapon = (weapon: WeaponId) => {
    ALL_WEAPONS.forEach((k) => {
      weaponMeshes[k].visible = k === weapon;
    });
    muzzlePoint.position.set(0, 0.03, weapon === 'awm' ? 1.0 : weapon === 'mp40' || weapon === 'ump' ? 0.5 : 0.72);
  };
  setActiveWeapon('m4a1');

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
    weaponMeshes,
    weaponMount,
    muzzlePoint,
    parachuteGroup,
    contactShadow,
    hitFlashMats: [shirtMat, vestMat],
    setOutfit: (newVest, newShirt, newAccent) => {
      vestMat.color.setHex(newVest);
      shirtMat.color.setHex(newShirt);
      accentMat.color.setHex(newAccent);
      canopyMat.color.setHex(newAccent);
    },
    setSkinTone: (skinHex, hairHex) => {
      skinMat.color.setHex(skinHex);
      if (hairHex !== undefined) hairMat.color.setHex(hairHex);
    },
    setActiveWeapon,
  };
}
