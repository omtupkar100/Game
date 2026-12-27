import * as THREE from 'three';
import { MinimapPoi, VehicleType } from './types';

export const ISLAND_RADIUS = 500;
export const TERRAIN_SIZE = 1220;
export const RING_ROAD_RADIUS = 248;
export const RIVER_RADIUS = 110;
export const RIVER_HALF_WIDTH = 22;
export const CENTER_ISLAND_RADIUS = 82;
export const WATER_LEVEL = 0.0;

export interface BridgeSpec {
  id: string;
  name: string;
  /** Angle in radians from origin: 0 = +X (East), PI/2 = +Z (South), PI = -X (West), -PI/2 = -Z (North) */
  angle: number;
  startR: number;
  endR: number;
  width: number;
  baseY: number;
  archRise: number;
}

export const BRIDGE_SPECS: BridgeSpec[] = [
  { id: 'bridge_north', name: 'North Bridge', angle: -Math.PI / 2, startR: 79, endR: 141, width: 12.2, baseY: 4.5, archRise: 3.1 },
  { id: 'bridge_east', name: 'East Bridge', angle: 0, startR: 79, endR: 141, width: 12.2, baseY: 4.5, archRise: 3.1 },
  { id: 'bridge_south', name: 'South Bridge', angle: Math.PI / 2, startR: 79, endR: 141, width: 12.2, baseY: 4.5, archRise: 3.1 },
  { id: 'bridge_west', name: 'West Bridge', angle: Math.PI, startR: 79, endR: 141, width: 12.2, baseY: 4.5, archRise: 3.1 },
];

export interface RiverDockSpec {
  x: number;
  z: number;
  rot: number;
}

export function getRiverDocks(): RiverDockSpec[] {
  return [
    { x: Math.cos(Math.PI * 0.25) * (RIVER_RADIUS - RIVER_HALF_WIDTH - 2.5), z: Math.sin(Math.PI * 0.25) * (RIVER_RADIUS - RIVER_HALF_WIDTH - 2.5), rot: -Math.PI * 0.25 + Math.PI / 2 },
    { x: Math.cos(-Math.PI * 0.75) * (RIVER_RADIUS - RIVER_HALF_WIDTH - 2.5), z: Math.sin(-Math.PI * 0.75) * (RIVER_RADIUS - RIVER_HALF_WIDTH - 2.5), rot: Math.PI * 0.75 + Math.PI / 2 },
    { x: Math.cos(Math.PI * 0.75) * (RIVER_RADIUS + RIVER_HALF_WIDTH + 3.0), z: Math.sin(Math.PI * 0.75) * (RIVER_RADIUS + RIVER_HALF_WIDTH + 3.0), rot: -Math.PI * 0.25 + Math.PI / 2 },
  ];
}

export interface StaticCollider {
  id: string;
  x: number;
  z: number;
  hw: number;
  hd: number;
  rot: number;
  cos: number;
  sin: number;
  bottomY: number;
  topY: number;
  blocksBullets: boolean;
  isBuilding?: boolean;
  tag: 'building' | 'container' | 'silo' | 'crate' | 'sandbag' | 'rock' | 'tree' | 'furniture';
}

export interface BuildingPlacement {
  type:
    | 'clocktower'
    | 'house'
    | 'warehouse'
    | 'container_red'
    | 'container_teal'
    | 'container_yellow'
    | 'silo'
    | 'watchtower'
    | 'crate'
    | 'sandbag';
  x: number;
  z: number;
  rot: number;
}

export interface VehicleSpawn {
  type: VehicleType;
  x: number;
  z: number;
  rot: number;
}

export interface ForestPlacement {
  kind: 'palm' | 'broadleaf' | 'pine';
  x: number;
  z: number;
  scale: number;
  rot: number;
}

export const ISLAND_POIS: MinimapPoi[] = [
  { name: 'Center Isle', x: 0, z: 0 },
  { name: 'Shipyard', x: 0, z: -268 },
  { name: 'Peak', x: 232, z: -206 },
  { name: 'Factory', x: -272, z: -24 },
  { name: 'Village', x: 264, z: 62 },
  { name: 'Beach Camp', x: 0, z: 288 },
  { name: 'Mill', x: -214, z: -212 },
  { name: 'Observatory', x: 186, z: 248 },
  { name: 'Harbor', x: -222, z: 218 },
  { name: 'Outpost', x: 342, z: -84 },
  { name: 'Airfield', x: -326, z: -162 },
  { name: 'Ruins', x: 92, z: -332 },
];

export function getNearestPoi(x: number, z: number): string {
  const dCenter = Math.hypot(x, z);
  if (dCenter < CENTER_ISLAND_RADIUS + 4) return 'Center Isle';
  if (isInRiver(x, z) && bridgeHeightAt(x, z) === null) return 'Central River';
  for (const b of BRIDGE_SPECS) {
    if (isOnBridge(x, z, b)) return b.name;
  }
  let best = ISLAND_POIS[0].name;
  let bestD = Infinity;
  for (const p of ISLAND_POIS) {
    if (p.x === 0 && p.z === 0) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < bestD) {
      bestD = d;
      best = p.name;
    }
  }
  return bestD < 145 ? best : 'Main Island';
}

/** Smooth meander centerline radius of the circular moat river separating the center small island from the big island. */
export function riverRadiusAtAngle(theta: number): number {
  // Keep cardinal bridge corridors (0, PI/2, PI, -PI/2) pinned tightly to RIVER_RADIUS
  const cardinalMask = Math.pow(Math.abs(Math.sin(theta * 2)), 1.6);
  const wobble = Math.sin(theta * 3 + 0.4) * 5.0 + Math.cos(theta * 5 - 0.7) * 2.8;
  return RIVER_RADIUS + wobble * cardinalMask;
}

/** Signed distance from the river centerline in meters. */
export function riverChannelOffset(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  if (dist < 1) return RIVER_RADIUS;
  const theta = Math.atan2(z, x);
  return Math.abs(dist - riverRadiusAtAngle(theta));
}

export function isInRiver(x: number, z: number): boolean {
  return riverChannelOffset(x, z) < RIVER_HALF_WIDTH - 2.5 && groundHeightAt(x, z) < WATER_LEVEL + 0.15;
}

function isOnBridge(x: number, z: number, b: BridgeSpec): boolean {
  const ca = Math.cos(b.angle);
  const sa = Math.sin(b.angle);
  const along = x * ca + z * sa;
  const across = Math.abs(-x * sa + z * ca);
  return along >= b.startR && along <= b.endR && across <= b.width * 0.52;
}

/** Returns road bridge deck elevation at (x, z), or null if not over any bridge deck. */
export function bridgeHeightAt(x: number, z: number): number | null {
  for (const b of BRIDGE_SPECS) {
    const ca = Math.cos(b.angle);
    const sa = Math.sin(b.angle);
    const along = x * ca + z * sa;
    const across = Math.abs(-x * sa + z * ca);
    if (along >= b.startR - 0.8 && along <= b.endR + 0.8 && across <= b.width * 0.5 + 0.4) {
      const t = Math.max(0, Math.min(1, (along - b.startR) / (b.endR - b.startR)));
      return b.baseY + Math.sin(t * Math.PI) * b.archRise;
    }
  }
  return null;
}

/** Returns navigable walking/driving elevation (ground OR bridge deck). */
export function surfaceHeightAt(x: number, z: number): number {
  const gy = groundHeightAt(x, z);
  const by = bridgeHeightAt(x, z);
  if (by !== null && by > gy) return by;
  return gy;
}

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  // Big outer island coastline falloff around r = 385..510
  const edgeT = Math.max(0, Math.min(1, (dist - 372) / 148));
  const falloff = 1 - edgeT * edgeT * (3 - 2 * edgeT);

  // Smooth paved ring highway around r = RING_ROAD_RADIUS
  const ringDist = Math.abs(dist - RING_ROAD_RADIUS);
  const roadSmooth = Math.max(0, Math.min(1, (ringDist - 12) / 24));

  const n1 = Math.sin(x * 0.0085 + 0.6) * Math.cos(z * 0.008 - 0.3) * 7.2;
  const n2 = Math.sin(x * 0.019 - z * 0.016) * 2.2;
  const n3 = Math.cos(x * 0.005 + z * 0.0058) * 4.2;

  // Keep central small island gently flat around Clock Tower plaza & scenic outer rim
  const centerFlat = Math.max(0, Math.min(1, (dist - 44) / 48));
  const hillMask = centerFlat * centerFlat * (3 - 2 * centerFlat) * (0.24 + 0.76 * roadSmooth);

  // Dramatic highlands on the big outer island
  const peak = Math.exp(-((x - 232) ** 2 + (z + 206) ** 2) / 15000) * 21.0;
  const ridgeW = Math.exp(-((x + 255) ** 2 + (z - 122) ** 2) / 13500) * 14.0;
  const millKnoll = Math.exp(-((x + 214) ** 2 + (z + 212) ** 2) / 11500) * 9.5;
  const southBluff = Math.exp(-((x - 95) ** 2 + (z + 332) ** 2) / 14000) * 13.0;

  let baseLand = (4.85 + (n1 + n2 + n3) * hillMask + peak + ridgeW + millKnoll + southBluff) * falloff;

  // Carve the circular moat river channel separating the small central island from the big island
  const rOff = riverChannelOffset(x, z);
  if (rOff < RIVER_HALF_WIDTH + 14) {
    const bankT = Math.max(0, Math.min(1, (rOff - (RIVER_HALF_WIDTH - 9)) / 23));
    const riverCarve = 1 - bankT * bankT * (3 - 2 * bankT);
    const riverbedY = -2.85 + Math.sin(x * 0.06 + z * 0.05) * 0.25;
    baseLand = baseLand * (1 - riverCarve) + riverbedY * riverCarve;
  }

  // Gentle raised terrace for the small central island citadel so riverbanks look crisp
  if (dist < 76) {
    const iso = Math.max(0, Math.min(1, 1 - (dist - 50) / 26));
    baseLand = baseLand * (1 - iso * 0.35) + 4.7 * (iso * 0.35);
  }

  const oceanDip = Math.max(0, dist - 486) * 0.14;
  return baseLand - oceanDip - (1 - falloff) * 4.0;
}

/** Returns road blend factor 0..1 (paved ring highway + straight cardinal approaches across the 4 bridges) */
export function roadFactorAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  // Outer ring highway
  const ring = Math.abs(dist - RING_ROAD_RADIUS);
  let f = Math.max(0, Math.min(1, 1 - (ring - 5.8) / 2.6));

  // Center island circular cobblestone ring road
  if (dist > 34 && dist < 56) {
    const innerRing = Math.abs(dist - 44);
    f = Math.max(f, Math.max(0, Math.min(1, 1 - (innerRing - 3.8) / 2.0)));
  }

  // Cardinal roads connecting Center Isle -> 4 Bridges -> Outer Ring Highway & POIs
  if (dist > 40 && dist < 328) {
    const rNS = Math.abs(x);
    const rEW = Math.abs(z);
    const straight = Math.min(rNS, rEW);
    if (straight < 8.0) {
      f = Math.max(f, Math.max(0, Math.min(1, 1 - (straight - 4.8) / 2.2)));
    }
  }
  return f;
}

export function createTerrainMesh(detailMap: THREE.Texture, normalMap?: THREE.Texture): THREE.Mesh {
  const segs = 220;
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cRiverbed = new THREE.Color('#27545a');
  const cDeepSand = new THREE.Color('#9a7e53');
  const cSand = new THREE.Color('#e2c794');
  const cGrassLow = new THREE.Color('#47702d');
  const cGrassMid = new THREE.Color('#5d8536');
  const cGrassDry = new THREE.Color('#869348');
  const cAsphalt = new THREE.Color('#393d44');
  const cRoadEdge = new THREE.Color('#997d56');
  const cRock = new THREE.Color('#7f7769');
  const cPlaza = new THREE.Color('#c8b89b');
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const rf = roadFactorAt(x, z);
    const rOff = riverChannelOffset(x, z);
    const noise = (Math.sin(x * 0.062 + z * 0.052) + Math.cos(x * 0.032 - z * 0.07)) * 0.5;
    const meadowVar = Math.sin(x * 0.014 - z * 0.011) * 0.5 + 0.5;

    if (y < -0.5) {
      cTmp.copy(cRiverbed);
    } else if (y < 0.45) {
      cTmp.copy(cRiverbed).lerp(cDeepSand, (y + 0.5) / 0.95);
    } else if (y < 2.45) {
      cTmp.copy(cDeepSand).lerp(cSand, (y - 0.45) / 2.0);
    } else if (y < 4.15) {
      cTmp.copy(cSand).lerp(cGrassLow, (y - 2.45) / 1.7);
    } else if (y < 14.5) {
      const t = Math.max(0, Math.min(1, (y - 4.15) / 10.35 + noise * 0.14));
      cTmp.copy(cGrassLow).lerp(cGrassMid, t).lerp(cGrassDry, meadowVar * 0.28);
    } else {
      const t = Math.max(0, Math.min(1, (y - 14.5) / 7.5));
      cTmp.copy(cGrassDry).lerp(cRock, t * 0.85);
    }

    // Subtle sandy pebbles along riverbanks
    if (rOff < RIVER_HALF_WIDTH + 9 && y >= 0.0 && y < 4.3) {
      const st = Math.max(0, Math.min(1, 1 - (rOff - (RIVER_HALF_WIDTH - 2)) / 11));
      cTmp.lerp(cSand, st * 0.65);
    }

    const dCenter = Math.hypot(x, z);
    if (dCenter < 38) {
      const pt = Math.max(0, Math.min(1, 1 - (dCenter - 18) / 20));
      cTmp.lerp(cPlaza, pt * 0.82);
    }

    if (rf > 0.01 && y > 2.2) {
      if (rf < 0.36) {
        cTmp.lerp(cRoadEdge, rf * 1.5);
      } else {
        cTmp.lerp(cAsphalt, Math.min(1, (rf - 0.22) * 1.32));
      }
    }

    const micro = 1 + noise * 0.045;
    colors[i * 3] = Math.min(1, cTmp.r * micro);
    colors[i * 3 + 1] = Math.min(1, cTmp.g * micro);
    colors[i * 3 + 2] = Math.min(1, cTmp.b * micro);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailMap,
    normalMap: normalMap || null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

export function createOceanMesh(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(3800, 3800, 180, 180);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshPhysicalMaterial({
    color: '#0e7d98',
    roughness: 0.05,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    reflectivity: 1.0,
    envMapIntensity: 1.9,
    transparent: true,
    opacity: 0.9,
  });

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.42, 0.68).normalize() },
  };

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSunDir = uniforms.uSunDir;

    shader.vertexShader =
      `uniform float uTime;
varying vec3 vOceanWorld;
varying float vWaveCrest;
` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 oWp = modelMatrix * vec4(transformed, 1.0);
        float dCenter = length(oWp.xz);
        float isRiver = 1.0 - smoothstep(138.0, 174.0, dCenter);
        float waveAmp = mix(1.0, 0.22, isRiver);

        float p1 = oWp.x * 0.068 + oWp.z * 0.022 + uTime * 1.18;
        float p2 = oWp.z * 0.095 - oWp.x * 0.031 - uTime * 0.94;
        float p3 = (oWp.x * 0.145 + oWp.z * 0.125) + uTime * 1.68;
        float p4 = (oWp.x * -0.22 + oWp.z * 0.19) + uTime * 2.15;

        float h1 = sin(p1) * 0.34;
        float h2 = cos(p2) * 0.25;
        float h3 = sin(p3) * 0.14;
        float h4 = cos(p4) * 0.08;
        float crest = smoothstep(0.28, 0.72, h1 + h2 + h3 + h4);

        // Gentle horizontal Gerstner-like chop along primary swells
        transformed.x += cos(p1) * 0.16 * waveAmp;
        transformed.z += sin(p2) * 0.14 * waveAmp;
        transformed.y += (h1 + h2 + h3 + h4) * waveAmp;

        vWaveCrest = crest * waveAmp;
        vOceanWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

    shader.fragmentShader =
      `uniform float uTime;
uniform vec3 uSunDir;
varying vec3 vOceanWorld;
varying float vWaveCrest;

// Analytical multi-octave rotated capillary wave height slope (dx, dz)
vec2 waterSlope(vec2 p, float t) {
  float a = p.x * 0.34 + p.y * 0.18 + t * 1.45;
  float b = -p.x * 0.22 + p.y * 0.39 - t * 1.25;
  float c = p.x * 0.68 - p.y * 0.54 + t * 2.2;
  float d = p.x * 0.92 + p.y * 0.88 - t * 2.65;
  float e = p.x * 1.65 - p.y * 1.25 + t * 3.1;
  float dx = cos(a) * 0.068 - sin(b) * 0.046 + cos(c) * 0.048 - sin(d) * 0.036 + cos(e) * 0.022;
  float dz = cos(a) * 0.036 + sin(b) * 0.082 - cos(c) * 0.038 - sin(d) * 0.034 - cos(e) * 0.017;
  // Cross-flowing subtle secondary ripple layer
  float f = p.x * -0.45 + p.y * 0.58 + t * 1.7;
  dx += cos(f) * -0.028;
  dz += cos(f) * 0.035;
  return vec2(dx, dz);
}
` +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          {
            float distC = length(vOceanWorld.xz);
            float riverMaskN = 1.0 - smoothstep(138.0, 174.0, distC);
            float rippleStrength = mix(1.0, 0.72, riverMaskN);
            vec2 slope = waterSlope(vOceanWorld.xz, uTime) * rippleStrength;
            // Transform world-space wave normal directly into view space so envMap sky & sun reflect on every ripple!
            vec3 worldWaveN = normalize(vec3(-slope.x, 1.0, -slope.y));
            vec3 viewWaveN = normalize(mat3(viewMatrix) * worldWaveN);
            normal = normalize(mix(normal, viewWaveN, 0.92));
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float distFromCenter = length(vOceanWorld.xz);
          float theta = atan(vOceanWorld.z, vOceanWorld.x);
          float cardMask = pow(abs(sin(theta * 2.0)), 1.6);
          float rLine = 110.0 + (sin(theta * 3.0 + 0.4) * 5.0 + cos(theta * 5.0 - 0.7) * 2.8) * cardMask;
          float riverDist = abs(distFromCenter - rLine);
          float inRiverRing = 1.0 - smoothstep(136.0, 162.0, distFromCenter);

          // River bank surf foam + sweeping current ribbons
          float rWaveN = sin(theta * 42.0 - uTime * 3.1 + riverDist * 0.9) * 0.5 + 0.5;
          float riverEdgeFoam = (1.0 - smoothstep(14.0, 21.8, riverDist)) * smoothstep(9.0, 15.8, riverDist) * inRiverRing;
          riverEdgeFoam *= (0.65 + 0.45 * rWaveN);
          float riverFlow = sin(theta * 24.0 - uTime * 2.6 + riverDist * 0.58) * 0.5 + 0.5;
          float riverShimmer = smoothstep(0.56, 0.98, sin(theta * 36.0 - uTime * 3.4) * cos(riverDist * 1.15 + uTime * 1.55));

          // Outer island turquoise shallows + animated pulsing breaking surf lines
          float shore = 1.0 - smoothstep(458.0, 625.0, distFromCenter);
          float innerShallow = 1.0 - smoothstep(455.0, 528.0, distFromCenter);
          float surfPhase = distFromCenter * 0.24 - uTime * 2.05 + sin(theta * 14.0 + uTime * 0.8) * 1.4;
          float surfBand = smoothstep(0.55, 0.92, sin(surfPhase)) * innerShallow * (0.5 + 0.5 * shore);
          float foamNoise = sin(vOceanWorld.x * 0.24 + uTime * 1.85) * cos(vOceanWorld.z * 0.24 - uTime * 1.45);
          float crestFoam = smoothstep(0.56, 0.95, vWaveCrest + foamNoise * 0.28) * (1.0 - inRiverRing);

          // Deep cobalt -> rich Mediterranean turquoise -> crystal shallow aqua
          vec3 deepOcean = vec3(0.015, 0.16, 0.30);
          vec3 midTurq = vec3(0.05, 0.48, 0.62);
          vec3 shallowAqua = vec3(0.16, 0.72, 0.76);
          vec3 oceanCol = mix(deepOcean, midTurq, shore);
          oceanCol = mix(oceanCol, shallowAqua, innerShallow * 0.72);
          oceanCol += vec3(0.68, 0.82, 0.86) * surfBand * 0.52;
          oceanCol += vec3(0.55, 0.70, 0.74) * crestFoam * 0.34;
          oceanCol += vec3(0.22, 0.34, 0.38) * smoothstep(0.52, 0.92, foamNoise) * shore * 0.32;

          // River turquoise gradient + bright foam + flowing highlights
          vec3 riverCol = mix(vec3(0.04, 0.48, 0.62), vec3(0.15, 0.76, 0.80), riverFlow * 0.65 + 0.22);
          riverCol += vec3(0.38, 0.56, 0.58) * riverShimmer * 0.36;
          riverCol += vec3(0.76, 0.88, 0.90) * riverEdgeFoam * 0.68;

          vec3 baseWater = mix(oceanCol, riverCol, inRiverRing);

          // Real Fresnel sky mirror tint & golden sunlit wave sparkle glints
          vec3 viewDirW = normalize(cameraPosition - vOceanWorld);
          vec2 sN = waterSlope(vOceanWorld.xz, uTime) * mix(1.0, 0.72, inRiverRing);
          vec3 wNorm = normalize(vec3(-sN.x, 1.0, -sN.y));
          float fresnel = pow(1.0 - max(dot(viewDirW, wNorm), 0.0), 3.6);
          vec3 skyMirror = mix(vec3(0.46, 0.74, 0.94), vec3(0.98, 0.86, 0.68), 0.28 + 0.2 * max(dot(-viewDirW, uSunDir), 0.0));
          baseWater = mix(baseWater, skyMirror, clamp(fresnel * 0.72, 0.0, 0.68));

          vec3 halfV = normalize(uSunDir + viewDirW);
          float specGlint = pow(max(dot(wNorm, halfV), 0.0), 180.0);
          float specHalo = pow(max(dot(wNorm, halfV), 0.0), 28.0);
          baseWater += vec3(1.0, 0.94, 0.78) * (specGlint * 1.45 + specHalo * 0.16);

          diffuseColor.rgb = baseWater;
          `
        );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_LEVEL;
  mesh.receiveShadow = true;
  mesh.userData.updateTime = (t: number) => {
    uniforms.uTime.value = t;
  };
  return mesh;
}

export function getIslandLayout(): BuildingPlacement[] {
  return [
    // --- 1. Small Central Island (Center Isle Citadel — separated by river!) ---
    { type: 'clocktower', x: 0, z: 0, rot: 0 },
    { type: 'house', x: -24, z: -18, rot: 0.2 },
    { type: 'house', x: 24, z: -18, rot: -Math.PI / 2 + 0.12 },
    { type: 'warehouse', x: 0, z: 32, rot: Math.PI },
    { type: 'watchtower', x: -34, z: 24, rot: 0.7 },
    { type: 'watchtower', x: 34, z: 24, rot: -0.7 },
    { type: 'crate', x: -11, z: -5, rot: 0.3 },
    { type: 'crate', x: 11, z: 6, rot: -0.4 },
    { type: 'sandbag', x: -15, z: 12, rot: 0.5 },
    { type: 'sandbag', x: 15, z: -9, rot: -0.6 },
    { type: 'sandbag', x: 0, z: -58, rot: 0 }, // North bridgehead cover
    { type: 'sandbag', x: 0, z: 58, rot: 0 },  // South bridgehead cover
    { type: 'sandbag', x: -58, z: 0, rot: Math.PI / 2 },
    { type: 'sandbag', x: 58, z: 0, rot: Math.PI / 2 },

    // --- 2. Shipyard Docks (North Outer Island) ---
    { type: 'container_red', x: -28, z: -252, rot: 0.04 },
    { type: 'container_teal', x: -12, z: -262, rot: 0.02 },
    { type: 'container_yellow', x: 10, z: -256, rot: -0.05 },
    { type: 'container_red', x: 28, z: -266, rot: 1.5 },
    { type: 'container_teal', x: 42, z: -252, rot: 0.08 },
    { type: 'warehouse', x: -8, z: -292, rot: 0 },
    { type: 'warehouse', x: 24, z: -292, rot: 0 },
    { type: 'house', x: -48, z: -274, rot: 0.6 },
    { type: 'watchtower', x: -60, z: -252, rot: 0.3 },
    { type: 'crate', x: -6, z: -234, rot: 0.4 },
    { type: 'sandbag', x: -22, z: -232, rot: 0.1 },

    // --- 3. Peak Outpost (NE Highland) ---
    { type: 'house', x: 222, z: -196, rot: 0.4 },
    { type: 'house', x: 248, z: -214, rot: -0.6 },
    { type: 'house', x: 230, z: -226, rot: 2.8 },
    { type: 'watchtower', x: 204, z: -220, rot: -0.6 },
    { type: 'container_red', x: 242, z: -238, rot: 0.9 },
    { type: 'sandbag', x: 206, z: -188, rot: 0.7 },
    { type: 'crate', x: 234, z: -186, rot: 0.2 },

    // --- 4. Factory Yard (West Industrial) ---
    { type: 'silo', x: -258, z: -44, rot: 0 },
    { type: 'silo', x: -258, z: -30, rot: 0 },
    { type: 'silo', x: -258, z: -16, rot: 0 },
    { type: 'warehouse', x: -294, z: -26, rot: Math.PI / 2 },
    { type: 'warehouse', x: -290, z: 16, rot: Math.PI / 2 },
    { type: 'house', x: -242, z: 24, rot: 0.2 },
    { type: 'container_yellow', x: -230, z: 10, rot: 0.2 },
    { type: 'container_red', x: -256, z: 36, rot: -0.15 },
    { type: 'watchtower', x: -226, z: -56, rot: 0.9 },
    { type: 'crate', x: -236, z: -8, rot: 0.6 },

    // --- 5. Riverside Village (East) ---
    { type: 'house', x: 240, z: 32, rot: Math.PI / 2 },
    { type: 'house', x: 268, z: 36, rot: -0.2 },
    { type: 'house', x: 246, z: 78, rot: Math.PI },
    { type: 'house', x: 280, z: 82, rot: 0.3 },
    { type: 'house', x: 296, z: 54, rot: -Math.PI / 2 },
    { type: 'container_teal', x: 262, z: 8, rot: 0.4 },
    { type: 'watchtower', x: 304, z: 28, rot: -Math.PI / 2 },
    { type: 'crate', x: 264, z: 56, rot: 0.1 },
    { type: 'sandbag', x: 222, z: 58, rot: 1.3 },

    // --- 6. Beachfront Camp (South) ---
    { type: 'house', x: -34, z: 282, rot: 0.1 },
    { type: 'house', x: 34, z: 292, rot: -0.2 },
    { type: 'house', x: 0, z: 314, rot: Math.PI },
    { type: 'warehouse', x: 58, z: 268, rot: -0.4 },
    { type: 'container_teal', x: -8, z: 268, rot: 0 },
    { type: 'container_yellow', x: -64, z: 276, rot: 1.1 },
    { type: 'silo', x: 78, z: 298, rot: 0 },
    { type: 'sandbag', x: 16, z: 264, rot: 0.3 },
    { type: 'crate', x: 8, z: 294, rot: 0.4 },

    // --- 7. Mill (North-West) ---
    { type: 'warehouse', x: -214, z: -212, rot: 0.35 },
    { type: 'house', x: -190, z: -192, rot: -0.8 },
    { type: 'house', x: -236, z: -228, rot: 0.5 },
    { type: 'silo', x: -192, z: -228, rot: 0 },
    { type: 'container_yellow', x: -224, z: -186, rot: 0.2 },

    // --- 8. Observatory (South-East) ---
    { type: 'house', x: 180, z: 238, rot: -0.4 },
    { type: 'house', x: 204, z: 256, rot: Math.PI - 0.3 },
    { type: 'watchtower', x: 164, z: 262, rot: 0.5 },
    { type: 'container_teal', x: 192, z: 218, rot: 0.2 },

    // --- 9. Harbor (South-West) ---
    { type: 'warehouse', x: -222, z: 218, rot: 0.4 },
    { type: 'container_red', x: -196, z: 198, rot: 0.3 },
    { type: 'container_teal', x: -244, z: 196, rot: 1.1 },
    { type: 'house', x: -200, z: 242, rot: -0.5 },

    // --- 10. Outpost (Far East) ---
    { type: 'house', x: 342, z: -84, rot: -Math.PI / 2 },
    { type: 'house', x: 362, z: -106, rot: 0.2 },
    { type: 'watchtower', x: 326, z: -104, rot: 0.8 },
    { type: 'sandbag', x: 320, z: -76, rot: 1.1 },

    // --- 11. Airfield (Far NW) ---
    { type: 'warehouse', x: -326, z: -162, rot: 0.2 },
    { type: 'warehouse', x: -348, z: -136, rot: 0.2 },
    { type: 'container_yellow', x: -302, z: -146, rot: 0.2 },
    { type: 'watchtower', x: -298, z: -182, rot: 0.5 },

    // --- 12. Ruins (Far North-East) ---
    { type: 'house', x: 92, z: -332, rot: 0.1 },
    { type: 'house', x: 118, z: -344, rot: -0.4 },
    { type: 'watchtower', x: 76, z: -352, rot: 0.7 },
    { type: 'crate', x: 102, z: -318, rot: 0.2 },

    // --- Outer Riverbank Bridgehead Compounds ---
    { type: 'house', x: -158, z: -120, rot: 0.5 },
    { type: 'house', x: 162, z: -116, rot: -0.4 },
    { type: 'house', x: -160, z: 124, rot: 0.7 },
    { type: 'house', x: 162, z: 126, rot: -0.6 },
    { type: 'container_red', x: -148, z: -104, rot: 0.7 },
    { type: 'container_yellow', x: 148, z: 138, rot: -0.5 },
    { type: 'crate', x: -148, z: 110, rot: 0.25 },
    { type: 'sandbag', x: 150, z: -102, rot: 0.8 },
  ];
}

export function getVehicleSpawns(): VehicleSpawn[] {
  return [
    // On Small Central Island (all 5 models right near Center Isle & bridge entrances!)
    { type: 'sports', x: 18, z: -42, rot: -0.25 },
    { type: 'jeep', x: -24, z: 8, rot: 0.8 },
    { type: 'pickup', x: 16, z: 18, rot: 2.4 },
    { type: 'buggy', x: -16, z: -42, rot: 0.35 },
    { type: 'suv', x: 40, z: -20, rot: -1.1 },
    // Bridgehead corridors across outer island
    { type: 'jeep', x: 0, z: -196, rot: Math.PI / 2 },
    { type: 'suv', x: 14, z: -168, rot: Math.PI },
    { type: 'sports', x: 196, z: -72, rot: 0.3 },
    { type: 'buggy', x: 168, z: 4, rot: -Math.PI / 2 },
    { type: 'jeep', x: -196, z: -70, rot: -0.4 },
    { type: 'suv', x: -166, z: -8, rot: Math.PI / 2 },
    { type: 'pickup', x: -186, z: 148, rot: 0.9 },
    { type: 'sports', x: 186, z: 148, rot: -0.8 },
    { type: 'jeep', x: 16, z: 222, rot: Math.PI / 2 },
    { type: 'buggy', x: -18, z: 178, rot: 0.2 },
    // Ring highway & POI fleet (dense variety of all 5 models!)
    { type: 'pickup', x: 218, z: -164, rot: 0.2 },
    { type: 'suv', x: 256, z: -180, rot: 1.1 },
    { type: 'jeep', x: -248, z: -76, rot: -0.2 },
    { type: 'buggy', x: -222, z: -120, rot: 0.6 },
    { type: 'sports', x: -182, z: -178, rot: 0.5 },
    { type: 'pickup', x: 306, z: -56, rot: 1.4 },
    { type: 'suv', x: 288, z: 18, rot: 0.05 },
    { type: 'sports', x: 170, z: 222, rot: -0.9 },
    { type: 'buggy', x: 226, z: 216, rot: -1.4 },
    { type: 'jeep', x: -190, z: 222, rot: 0.7 },
    { type: 'suv', x: -112, z: 268, rot: 1.25 },
    { type: 'pickup', x: -168, z: 26, rot: 0.1 },
    { type: 'sports', x: 172, z: -20, rot: 1.2 },
    { type: 'jeep', x: 84, z: -226, rot: -0.3 },
    { type: 'buggy', x: 46, z: -318, rot: 0.9 },
    { type: 'sports', x: -286, z: -140, rot: 0.4 },
    { type: 'pickup', x: 96, z: -308, rot: 0.8 },
  ];
}

export function getBarrelPositions(): [number, number][] {
  return [
    [-8, 16], [14, -22], [-18, -246], [18, -266],
    [-248, -32], [-274, 8], [256, 48], [226, -206],
    [-22, 276], [22, 278], [-196, -202], [186, 232],
    [-212, 206], [332, -90], [156, -124], [-156, 126],
    [0, -158], [0, 158], [158, 0], [-158, 0],
  ];
}

/** Deterministic organic grove placements across both the small center island and big outer island */
export function getForestPlacements(buildings: BuildingPlacement[]): ForestPlacement[] {
  const out: ForestPlacement[] = [];
  let s = 48271;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Hero trees framing Clock Tower on the small Central Island
  const heroTrees: ForestPlacement[] = [
    { kind: 'palm', x: -34, z: -44, scale: 1.15, rot: 0.4 },
    { kind: 'palm', x: 34, z: -46, scale: 1.1, rot: 2.1 },
    { kind: 'broadleaf', x: -36, z: -6, scale: 1.05, rot: 1.2 },
    { kind: 'broadleaf', x: 40, z: -6, scale: 1.08, rot: 2.6 },
    { kind: 'palm', x: -54, z: -36, scale: 1.02, rot: 3.1 },
    { kind: 'palm', x: 54, z: 36, scale: 1.05, rot: 0.8 },
    { kind: 'broadleaf', x: -48, z: 42, scale: 0.98, rot: 1.8 },
    { kind: 'palm', x: 48, z: -40, scale: 0.95, rot: 4.1 },
  ];
  out.push(...heroTrees);

  let attempts = 0;
  while (out.length < 245 && attempts < 1800) {
    attempts++;
    const a = rand() * Math.PI * 2;
    const isOuter = rand() > 0.12;
    const r = isOuter
      ? (RIVER_RADIUS + RIVER_HALF_WIDTH + 16) + Math.sqrt(rand()) * (ISLAND_RADIUS - RIVER_RADIUS - RIVER_HALF_WIDTH - 48)
      : 42 + rand() * 30;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const gy = groundHeightAt(x, z);
    if (gy < 1.5) continue;
    if (riverChannelOffset(x, z) < RIVER_HALF_WIDTH + 8) continue;
    if (roadFactorAt(x, z) > 0.14) continue;

    let tooClose = false;
    for (const b of buildings) {
      if (Math.hypot(x - b.x, z - b.z) < (b.type === 'warehouse' ? 16 : 12.5)) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    for (const t of out) {
      if (Math.hypot(x - t.x, z - t.z) < 9.5) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    let kind: ForestPlacement['kind'];
    if (r > 350 || gy < 3.6 || riverChannelOffset(x, z) < RIVER_HALF_WIDTH + 18) kind = 'palm';
    else if (gy > 11.5 || (x > 130 && z < -110)) kind = rand() > 0.25 ? 'pine' : 'broadleaf';
    else kind = rand() > 0.3 ? 'broadleaf' : rand() > 0.5 ? 'palm' : 'pine';

    out.push({
      kind,
      x,
      z,
      scale: 0.85 + rand() * 0.48,
      rot: rand() * Math.PI * 2,
    });
  }
  return out;
}

/**
 * Generates a high-detail satellite topographic canvas of the entire island
 * (big island, circular turquoise river, small central island, sandy beaches,
 * rocky highlands, asphalt roads, and all 4 bridges) shared by Minimap and FullMap.
 */
let cachedMapDataUrl: string | null = null;
export function getIslandSatelliteMapUrl(): string {
  if (cachedMapDataUrl) return cachedMapDataUrl;
  const size = 512;
  const worldSpan = ISLAND_RADIUS + 34;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let py = 0; py < size; py++) {
    const z = ((py / (size - 1)) * 2 - 1) * worldSpan;
    for (let px = 0; px < size; px++) {
      const x = ((px / (size - 1)) * 2 - 1) * worldSpan;
      const y = groundHeightAt(x, z);
      const rf = roadFactorAt(x, z);
      const dist = Math.hypot(x, z);
      const rOff = riverChannelOffset(x, z);

      let r = 14, g = 62, b = 92; // Deep ocean
      if (y <= WATER_LEVEL) {
        if (dist < RIVER_RADIUS + RIVER_HALF_WIDTH + 18) {
          // Turquoise central river separating small island & big island
          const bank = Math.max(0, Math.min(1, rOff / RIVER_HALF_WIDTH));
          r = 22 + bank * 28;
          g = 128 + bank * 42;
          b = 152 + bank * 26;
        } else {
          // Ocean shallow shelf gradient
          const shelf = Math.max(0, Math.min(1, 1 - Math.abs(y) / 4.2));
          r = 12 + shelf * 22;
          g = 58 + shelf * 76;
          b = 88 + shelf * 66;
        }
      } else {
        // Subtle hillshade from NW sunlight
        const hx = groundHeightAt(x + 2.5, z) - y;
        const hz = groundHeightAt(x, z + 2.5) - y;
        const shade = Math.max(0.76, Math.min(1.22, 1.0 - (hx + hz) * 0.14));

        if (y < 2.15) {
          r = 216; g = 190; b = 140; // Beach sand
        } else if (y < 4.0) {
          const t = (y - 2.15) / 1.85;
          r = 216 + (74 - 216) * t;
          g = 190 + (116 - 190) * t;
          b = 140 + (50 - 140) * t;
        } else if (y < 14.0) {
          const t = (y - 4.0) / 10.0;
          r = 68 + t * 34;
          g = 112 + t * 18;
          b = 46 + t * 16;
        } else {
          const t = Math.min(1, (y - 14.0) / 7.0);
          r = 102 + t * 44;
          g = 130 + t * 2;
          b = 62 + t * 42;
        }

        // Center Plaza stone highlight
        if (dist < 32) {
          const pt = Math.max(0, Math.min(1, 1 - (dist - 14) / 18));
          r = r * (1 - pt * 0.65) + 196 * pt * 0.65;
          g = g * (1 - pt * 0.65) + 182 * pt * 0.65;
          b = b * (1 - pt * 0.65) + 154 * pt * 0.65;
        }

        // Roads
        if (rf > 0.2 && y > 2.2) {
          const rt = Math.min(1, (rf - 0.15) * 1.25);
          r = r * (1 - rt) + 64 * rt;
          g = g * (1 - rt) + 68 * rt;
          b = b * (1 - rt) + 74 * rt;
        }

        r = Math.min(255, r * shade);
        g = Math.min(255, g * shade);
        b = Math.min(255, b * shade);
      }

      // Draw crisp concrete bridge decks directly onto satellite map
      if (bridgeHeightAt(x, z) !== null) {
        r = 148; g = 154; b = 160;
      }

      const idx = (py * size + px) * 4;
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle contour grid lines for tactical battle royale polish
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const p = (i / 8) * size;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }

  cachedMapDataUrl = canvas.toDataURL('image/png');
  return cachedMapDataUrl;
}

export function makeCollider(
  id: string,
  x: number,
  z: number,
  hw: number,
  hd: number,
  rot: number,
  bottomY: number,
  topY: number,
  tag: StaticCollider['tag'],
  isBuilding = false
): StaticCollider {
  return {
    id,
    x,
    z,
    hw,
    hd,
    rot,
    cos: Math.cos(-rot),
    sin: Math.sin(-rot),
    bottomY,
    topY,
    blocksBullets: true,
    isBuilding,
    tag,
  };
}

export function localToWorld(bx: number, bz: number, rot: number, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return {
    x: bx + lx * c + lz * s,
    z: bz - lx * s + lz * c,
  };
}

export function addHollowBuildingColliders(
  idPrefix: string,
  type: 'house' | 'warehouse',
  bx: number,
  bz: number,
  gy: number,
  rot: number,
  out: StaticCollider[]
): Array<{ x: number; y: number; z: number }> {
  const floorTop = gy + 0.14;
  const lootSpots: Array<{ x: number; y: number; z: number }> = [];

  if (type === 'house') {
    const wallH = 3.8;
    const t = 0.24;
    const addWall = (name: string, lx: number, lz: number, hw: number, hd: number, top = gy + wallH, bot = gy - 0.5, tag: StaticCollider['tag'] = 'building') => {
      const p = localToWorld(bx, bz, rot, lx, lz);
      out.push(makeCollider(`${idPrefix}_${name}`, p.x, p.z, hw, hd, rot, bot, top, tag, tag === 'building'));
    };
    addWall('back', 0, -3.38, 4.6, t);
    addWall('left', -4.48, 0, t, 3.5);
    addWall('right', 4.48, 0, t, 3.5);
    addWall('frontL', -2.92, 3.38, 1.68, t);
    addWall('frontR', 2.92, 3.38, 1.68, t);
    addWall('lintel', 0, 3.38, 1.3, t, gy + wallH, gy + 2.55);
    addWall('table', -2.2, -1.3, 0.95, 0.55, floorTop + 0.95, floorTop, 'furniture');
    addWall('crate', 2.9, -2.0, 0.72, 0.72, floorTop + 1.15, floorTop, 'furniture');

    const l1 = localToWorld(bx, bz, rot, -1.8, 0.6);
    const l2 = localToWorld(bx, bz, rot, 1.9, -0.4);
    lootSpots.push({ x: l1.x, y: floorTop, z: l1.z }, { x: l2.x, y: floorTop, z: l2.z });
  } else {
    const wallH = 5.0;
    const t = 0.28;
    const addWall = (name: string, lx: number, lz: number, hw: number, hd: number, top = gy + wallH, bot = gy - 0.5, tag: StaticCollider['tag'] = 'building') => {
      const p = localToWorld(bx, bz, rot, lx, lz);
      out.push(makeCollider(`${idPrefix}_${name}`, p.x, p.z, hw, hd, rot, bot, top, tag, tag === 'building'));
    };
    addWall('left', -6.88, 0, t, 4.6);
    addWall('right', 6.88, 0, t, 4.6);
    addWall('frontL', -4.6, 4.48, 2.4, t);
    addWall('frontR', 4.6, 4.48, 2.4, t);
    addWall('backL', -4.6, -4.48, 2.4, t);
    addWall('backR', 4.6, -4.48, 2.4, t);
    addWall('cargoL', -3.9, -0.6, 1.15, 0.88, floorTop + 1.55, floorTop, 'furniture');
    addWall('cargoR', 4.1, 1.1, 1.05, 0.9, floorTop + 1.5, floorTop, 'furniture');

    const l1 = localToWorld(bx, bz, rot, 0, 0);
    const l2 = localToWorld(bx, bz, rot, -3.5, 2.1);
    const l3 = localToWorld(bx, bz, rot, 3.6, -2.0);
    lootSpots.push(
      { x: l1.x, y: floorTop, z: l1.z },
      { x: l2.x, y: floorTop, z: l2.z },
      { x: l3.x, y: floorTop, z: l3.z }
    );
  }

  return lootSpots;
}

export function resolveCircleCollider(
  x: number,
  z: number,
  y: number,
  radius: number,
  col: StaticCollider
): { x: number; z: number; hit: boolean } {
  if (y > col.topY + 0.15 || y + 1.75 < col.bottomY) {
    return { x, z, hit: false };
  }
  const dx = x - col.x;
  const dz = z - col.z;
  const lx = dx * col.cos - dz * col.sin;
  const lz = dx * col.sin + dz * col.cos;

  const cx = Math.max(-col.hw, Math.min(col.hw, lx));
  const cz = Math.max(-col.hd, Math.min(col.hd, lz));
  const px = lx - cx;
  const pz = lz - cz;
  const distSq = px * px + pz * pz;

  if (distSq >= radius * radius) {
    return { x, z, hit: false };
  }

  let pushLx = 0;
  let pushLz = 0;
  if (distSq < 1e-6) {
    const ox = col.hw - Math.abs(lx);
    const oz = col.hd - Math.abs(lz);
    if (ox < oz) pushLx = (lx >= 0 ? 1 : -1) * (ox + radius);
    else pushLz = (lz >= 0 ? 1 : -1) * (oz + radius);
  } else {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    pushLx = (px / dist) * push;
    pushLz = (pz / dist) * push;
  }

  const invCos = col.cos;
  const invSin = -col.sin;
  return {
    x: x + (pushLx * invCos - pushLz * invSin),
    z: z + (pushLx * invSin + pushLz * invCos),
    hit: true,
  };
}

export function intersectRayCollider(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  col: StaticCollider
): number | null {
  if (!col.blocksBullets) return null;

  const rx = ox - col.x;
  const rz = oz - col.z;
  const lox = rx * col.cos - rz * col.sin;
  const loz = rx * col.sin + rz * col.cos;
  const ldx = dx * col.cos - dz * col.sin;
  const ldz = dx * col.sin + dz * col.cos;

  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(ldx) < 1e-6) {
    if (lox < -col.hw || lox > col.hw) return null;
  } else {
    let t1 = (-col.hw - lox) / ldx;
    let t2 = (col.hw - lox) / ldx;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < col.bottomY || oy > col.topY) return null;
  } else {
    let t1 = (col.bottomY - oy) / dy;
    let t2 = (col.topY - oy) / dy;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(ldz) < 1e-6) {
    if (loz < -col.hd || loz > col.hd) return null;
  } else {
    let t1 = (-col.hd - loz) / ldz;
    let t2 = (col.hd - loz) / ldz;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  return tmin >= 0 && tmin <= maxDist ? tmin : null;
}
