import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const GOLDEN_SUN_DIR = new THREE.Vector3(0.55, 0.42, 0.68).normalize();

/**
 * Generates a procedural High-Dynamic-Range (FloatType) equirectangular sky & sun
 * environment map and bakes it through PMREMGenerator for authentic metallic, glass,
 * clearcoat, and water reflections of the golden-hour sky and blazing sun disc.
 */
export function createGoldenHourHDRI(
  renderer: THREE.WebGLRenderer,
  sunDir: THREE.Vector3 = GOLDEN_SUN_DIR
): THREE.Texture {
  const width = 256;
  const height = 128;
  const data = new Float32Array(width * height * 4);

  const dir = sunDir.clone().normalize();
  const zenith = new THREE.Color(0.11, 0.34, 0.72);
  const midSky = new THREE.Color(0.38, 0.62, 0.88);
  const horizon = new THREE.Color(1.05, 0.78, 0.52);
  const groundBounce = new THREE.Color(0.24, 0.22, 0.16);
  const sandBounce = new THREE.Color(0.36, 0.31, 0.22);
  const sunTint = new THREE.Color(1.0, 0.9, 0.7);
  const tmp = new THREE.Color();

  for (let y = 0; y < height; y++) {
    // v = 0 at bottom (-Y), 1 at top (+Y)
    const v = (y + 0.5) / height;
    const phi = (1.0 - v) * Math.PI; // 0 = +Y, PI = -Y
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const theta = u * Math.PI * 2.0;

      const dx = -sinPhi * Math.cos(theta);
      const dy = cosPhi;
      const dz = sinPhi * Math.sin(theta);

      if (dy >= 0) {
        const h = Math.min(1, dy);
        tmp.copy(horizon).lerp(midSky, smoothstep(0.0, 0.28, h));
        tmp.lerp(zenith, smoothstep(0.22, 0.88, h));
      } else {
        const g = Math.min(1, -dy);
        tmp.copy(horizon).lerp(sandBounce, smoothstep(0.0, 0.2, g));
        tmp.lerp(groundBounce, smoothstep(0.18, 0.85, g));
      }

      // Soft atmospheric Mie scattering halo & blazing HDR sun peak for crisp specular highlights
      const dotSun = Math.max(0, dx * dir.x + dy * dir.y + dz * dir.z);
      const mie = Math.pow(dotSun, 10.0) * 1.15;
      const core = Math.pow(dotSun, 260.0) * 12.0;
      const glow = mie + core;

      // Subtle golden cloud wisps baked into upper sky reflection
      if (dy > 0.08) {
        const wave = Math.sin(theta * 5.0 + dy * 9.0) * Math.cos(theta * 3.0 - dy * 7.0);
        const cloud = Math.max(0, wave - 0.18) * (1.0 - Math.min(1, dy * 1.15)) * 0.48;
        tmp.r += cloud * 0.9;
        tmp.g += cloud * 0.78;
        tmp.b += cloud * 0.62;
      }

      const idx = (y * width + x) * 4;
      data[idx] = tmp.r + sunTint.r * glow;
      data[idx + 1] = tmp.g + sunTint.g * glow;
      data[idx + 2] = tmp.b + sunTint.b * glow;
      data[idx + 3] = 1.0;
    }
  }

  const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.colorSpace = THREE.LinearSRGBColorSpace;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(hdrTex);
  hdrTex.dispose();
  pmrem.dispose();

  return envRT.texture;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export interface PlanarPoolResult {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Scenic Clock Tower plaza reflection pool featuring a real planar Three.js Reflector
 * beneath a translucent animated Fresnel water ripple overlay & carved stone coping.
 */
export function createPlanarReflectionPool(
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  isSoftwareGl: boolean
): PlanarPoolResult {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Carved stone basin rim
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x625a4f,
    roughness: 0.78,
    metalness: 0.08,
  });
  const basinFloorMat = new THREE.MeshStandardMaterial({
    color: 0x16414f,
    roughness: 0.65,
    metalness: 0.05,
  });

  const rimThick = 0.65;
  const rimH = 0.36;
  const north = new THREE.Mesh(new THREE.BoxGeometry(width + rimThick * 2, rimH, rimThick), rimMat);
  north.position.set(0, rimH * 0.5, -depth * 0.5 - rimThick * 0.5);
  north.castShadow = true; north.receiveShadow = true;
  const south = north.clone();
  south.position.z = depth * 0.5 + rimThick * 0.5;
  const west = new THREE.Mesh(new THREE.BoxGeometry(rimThick, rimH, depth), rimMat);
  west.position.set(-width * 0.5 - rimThick * 0.5, rimH * 0.5, 0);
  west.castShadow = true; west.receiveShadow = true;
  const east = west.clone();
  east.position.x = width * 0.5 + rimThick * 0.5;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.24, depth + 0.4), basinFloorMat);
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(north, south, west, east, floor);

  const waterGeo = new THREE.PlaneGeometry(width, depth);
  let reflector: Reflector | null = null;
  if (!isSoftwareGl) {
    reflector = new Reflector(waterGeo, {
      clipBias: 0.004,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x9ac6d4,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = 0.19;
    group.add(reflector);
  }

  // Translucent rippled Fresnel film layered slightly above planar reflection
  const filmMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: GOLDEN_SUN_DIR.clone() },
      uOpacity: { value: isSoftwareGl ? 0.82 : 0.34 },
      uDeep: { value: new THREE.Color('#0f5973') },
      uSky: { value: new THREE.Color('#9ad0ef') },
      uSun: { value: new THREE.Color('#ffefc4') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uSun;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        float r1 = sin(p.x * 2.8 + uTime * 1.9) * cos(p.y * 2.5 - uTime * 1.4);
        float r2 = sin((p.x - p.y) * 4.2 + uTime * 2.6) * 0.5;
        vec3 n = normalize(vec3((r1 + r2) * 0.06, 1.0, (r1 - r2) * 0.06));
        vec3 v = normalize(cameraPosition - vWorldPos);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 halfVec = normalize(normalize(uSunDir) + v);
        float spec = pow(max(dot(n, halfVec), 0.0), 110.0) * 1.4;
        vec3 col = mix(uDeep, uSky, 0.35 + fres * 0.65) + uSun * spec;
        // Subtle foam edge near carved rim
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        col += vec3(0.28) * (1.0 - smoothstep(0.0, 0.07, edge));
        gl_FragColor = vec4(col, uOpacity + fres * 0.18);
      }
    `,
  });
  const film = new THREE.Mesh(waterGeo.clone(), filmMat);
  film.rotation.x = -Math.PI / 2;
  film.position.y = 0.21;
  group.add(film);

  return {
    group,
    update: (time: number) => {
      filmMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      waterGeo.dispose();
      film.geometry.dispose();
      filmMat.dispose();
      rimMat.dispose();
      basinFloorMat.dispose();
      reflector?.dispose();
    },
  };
}

export interface VolumetricSystem {
  group: THREE.Group;
  update: (time: number, focusX: number, focusY: number, focusZ: number) => void;
  dispose: () => void;
}

/**
 * Volumetric sun god-ray shafts slanting from the golden-hour sun across the island.
 */
export function createVolumetricGodRays(sunDir: THREE.Vector3 = GOLDEN_SUN_DIR): VolumetricSystem {
  const group = new THREE.Group();
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffdfa0') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float vertical = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(uTime * 0.55 + vUv.y * 5.0 + vUv.x * 6.28);
        float alpha = fres * vertical * shimmer * 0.055;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });

  const shaftGeo = new THREE.CylinderGeometry(5.5, 22.0, 145, 16, 1, true);
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, sunDir.clone().normalize());

  const spots: Array<[number, number, number, number]> = [
    [-10, 42, -16, 1.0],
    [42, 48, 22, 1.15],
    [-64, 46, -42, 1.2],
    [138, 52, -120, 1.25],
    [-150, 48, -12, 1.15],
    [22, 44, 152, 1.2],
    [172, 48, 52, 1.1],
  ];
  spots.forEach(([x, y, z, s]) => {
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(x, y, z);
    shaft.quaternion.copy(quat);
    shaft.scale.set(s, 1.0, s);
    group.add(shaft);
  });

  return {
    group,
    update: (time: number) => {
      shaftMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      shaftGeo.dispose();
      shaftMat.dispose();
    },
  };
}

/**
 * Dual-layer GPU particle system:
 * 1) Drifting sunlit golden pollen / dust motes around the camera/player
 * 2) Low volumetric coastal mist wisps rolling gently across the terrain
 */
export function createAtmosphericParticles(isSoftwareGl: boolean): VolumetricSystem {
  const group = new THREE.Group();

  // Layer 1: Golden sunlit dust motes
  const moteCount = isSoftwareGl ? 140 : 380;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const moteSize = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 90;
    motePos[i * 3 + 1] = Math.random() * 18;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    motePhase[i] = Math.random() * Math.PI * 2;
    moteSize[i] = 1.6 + Math.random() * 2.8;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(motePhase, 1));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(moteSize, 1));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffe9b5') },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.35 + aPhase) * 2.2;
        p.y += mod(uTime * 0.45 + aPhase * 3.0, 16.0) - 8.0;
        p.z += cos(uTime * 0.3 + aPhase * 1.4) * 2.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (135.0 / max(4.0, -mv.z)), 1.5, 10.0);
        float distFade = 1.0 - smoothstep(22.0, 52.0, length(p.xz));
        float twinkle = 0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 4.0);
        vAlpha = distFade * twinkle * 0.58;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        float glow = pow(max(0.0, 1.0 - d), 2.2);
        gl_FragColor = vec4(uColor, glow * vAlpha);
      }
    `,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;

  // Layer 2: Volumetric drifting ground mist wisps
  const mistCount = isSoftwareGl ? 32 : 84;
  const mistPos = new Float32Array(mistCount * 3);
  const mistPhase = new Float32Array(mistCount);
  const mistSize = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 45 + Math.sqrt(Math.random()) * 320;
    mistPos[i * 3] = Math.cos(a) * r;
    mistPos[i * 3 + 1] = 2.8 + Math.random() * 14;
    mistPos[i * 3 + 2] = Math.sin(a) * r;
    mistPhase[i] = Math.random() * Math.PI * 2;
    mistSize[i] = 28 + Math.random() * 44;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('aPhase', new THREE.BufferAttribute(mistPhase, 1));
  mistGeo.setAttribute('aSize', new THREE.BufferAttribute(mistSize, 1));

  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#f1dfc2') },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.14 + aPhase) * 14.0;
        p.z += cos(uTime * 0.11 + aPhase * 1.7) * 14.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (520.0 / dist), 16.0, 260.0);
        float nearFade = smoothstep(18.0, 62.0, dist);
        float farFade = 1.0 - smoothstep(320.0, 680.0, dist);
        vAlpha = nearFade * farFade * 0.085;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        float soft = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(uColor, soft * soft * vAlpha);
      }
    `,
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  mist.frustumCulled = false;

  group.add(motes, mist);

  return {
    group,
    update: (time: number, focusX: number, focusY: number, focusZ: number) => {
      motes.position.set(focusX, focusY + 5, focusZ);
      moteMat.uniforms.uTime.value = time;
      mistMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      moteGeo.dispose();
      moteMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
    },
  };
}

/**
 * Filmic display-referred color grading ShaderPass placed after OutputPass (ACES Filmic + sRGB)
 * for subtle teal-shadow / golden-highlight split tone, S-curve contrast, vibrance, chromatic
 * edge depth, and soft cinematic vignette.
 */
export const COLOR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.14 },
    uSaturation: { value: 1.24 },
    uWarmth: { value: 0.042 },
    uVignette: { value: 0.34 },
    uChromatic: { value: 0.0008 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uWarmth;
    uniform float uVignette;
    uniform float uChromatic;
    varying vec2 vUv;
    void main() {
      vec2 dir = vUv - 0.5;
      float edgeDist = length(dir);
      // Subtle lens chromatic depth at screen edges only
      vec2 off = dir * edgeDist * uChromatic;
      vec3 col = vec3(
        texture2D(tDiffuse, vUv + off).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - off).b
      );
      // Deep filmic S-curve contrast around mid-grey (rich shadows, controlled highlights)
      col = max(vec3(0.0), (col - 0.48) * uContrast + 0.48);
      col = col / (col * 0.14 + 0.9);
      // Split toning: cool coastal-teal shadows, warm golden-hour highlights
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(-0.028, -0.006, 0.036);
      vec3 highlightTint = vec3(uWarmth, uWarmth * 0.42, -uWarmth * 0.48);
      col += mix(shadowTint, highlightTint, smoothstep(0.14, 0.82, lum));
      // Natural vibrance / saturation boost (protects already saturated colors)
      lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      col = mix(vec3(lum), col, mix(uSaturation, 1.0, sat * 0.4));
      // Soft cinematic vignette framing the center hero
      float vig = 1.0 - smoothstep(0.32, 0.82, edgeDist) * uVignette;
      col *= vig;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
