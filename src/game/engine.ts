import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SoundEngine } from './audio';
import {
  createAirdropModel,
  createBarrelModel,
  createBridgeModel,
  createBroadleafTreeModel,
  createClockTowerModel,
  createContainerModel,
  createCrateStackModel,
  createGlooWallModel,
  createHouseModel,
  createLootPickupModel,
  createPalmTreeModel,
  createPineTreeModel,
  createRiverDockModel,
  createSandbagModel,
  createSiloModel,
  createSkyClouds,
  createSkyDome,
  createVehicleModel,
  createWarehouseModel,
  createWatchtowerModel,
  createWeaponModel,
  OperatorRig,
  VehicleRig,
} from './models';
import { createCharacterModel } from './characterModels';
import { CharacterTextureSet, createCharacterTextures } from './characterTextures';
import {
  COLOR_GRADE_SHADER,
  createAtmosphericParticles,
  createGoldenHourHDRI,
  createPlanarReflectionPool,
  createVolumetricGodRays,
  GOLDEN_SUN_DIR,
  PlanarPoolResult,
  VolumetricSystem,
} from './rendering';
import { recordMatchResult } from './storage';
import {
  addHollowBuildingColliders,
  BRIDGE_SPECS,
  bridgeHeightAt,
  createOceanMesh,
  createTerrainMesh,
  getBarrelPositions,
  getForestPlacements,
  getIslandLayout,
  getNearestPoi,
  getRiverDocks,
  getVehicleSpawns,
  groundHeightAt,
  intersectRayCollider,
  ISLAND_POIS,
  ISLAND_RADIUS,
  isInRiver,
  makeCollider,
  resolveCircleCollider,
  RIVER_HALF_WIDTH,
  riverChannelOffset,
  roadFactorAt,
  StaticCollider,
  surfaceHeightAt,
  WATER_LEVEL,
} from './terrain';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ALL_WEAPONS,
  CHARACTER_OPTIONS,
  CharacterId,
  DamagePopup,
  EMOTE_OPTIONS,
  EmoteId,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InteractPrompt,
  KillFeedItem,
  LootType,
  MinimapBuilding,
  TouchInputState,
  VEHICLE_SPECS,
  VehicleType,
  WeaponId,
  WEAPONS,
} from './types';

const BOT_NAMES = [
  'Viper', 'Kairo', 'Nova', 'Blaze', 'Riku', 'Sora', 'Tango', 'Ghost', 'Ash', 'Jett',
  'Orion', 'Drift', 'Rex', 'Kira', 'Zane', 'Mako', 'Flux', 'Lynx', 'Bane', 'Dax',
  'Echo', 'Fury', 'Hawk', 'Iris', 'Juno', 'Koda', 'Lumen', 'Nyx', 'Pyro',
];

const ZONE_PHASES = [
  { wait: 34, shrink: 38, radius: 270, dps: 1.5 },
  { wait: 26, shrink: 34, radius: 150, dps: 3.0 },
  { wait: 22, shrink: 28, radius: 68, dps: 5.5 },
  { wait: 18, shrink: 24, radius: 18, dps: 9.0 },
  { wait: 14, shrink: 20, radius: 0.1, dps: 14.0 },
];

const TOTAL_COMBATANTS = 30;

// Zero-GC pre-allocated math vectors
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _proj = new THREE.Vector3();

interface GlooInstance {
  id: string;
  mesh: THREE.Group;
  collider: StaticCollider;
  hp: number;
  maxHp: number;
  life: number;
}

interface VehicleEntity {
  id: string;
  type: VehicleType;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  driverId: string | null;
  rig: VehicleRig;
  smokeTimer: number;
}

interface BarrelEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  exploded: boolean;
  mesh: THREE.Group;
}

interface GrenadeEntity {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  ownerId: string;
}

interface LootItem {
  id: number;
  type: LootType;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  active: boolean;
}

interface Tracer {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface Particle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
}

interface Combatant {
  id: string;
  name: string;
  isPlayer: boolean;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  armorLevel: number;
  slots: (WeaponId | null)[]; // 3 slots like Free Fire
  activeSlot: number;
  ammo: Record<WeaponId, number>;
  reserve: Record<WeaponId, number>;
  fireCooldown: number;
  reloading: boolean;
  reloadTimer: number;
  medkits: number;
  healing: boolean;
  healTimer: number;
  glooWalls: number;
  grenades: number;
  crouching: boolean;
  sprinting: boolean;
  onGround: boolean;
  walkCycle: number;
  hitFlashTimer: number;
  lastFireTime: number;
  vehicleId: string | null;
  rig: OperatorRig;
  // AI fields
  aiGoalX: number;
  aiGoalZ: number;
  aiDecisionTimer: number;
  aiStrafeDir: number;
  aiStrafeTimer: number;
  aiBurstTimer: number;
}

interface AirdropState {
  active: boolean;
  landed: boolean;
  opened: boolean;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
}

function makeFreshAmmo(): Record<WeaponId, number> {
  const out = {} as Record<WeaponId, number>;
  ALL_WEAPONS.forEach((w) => { out[w] = WEAPONS[w].magSize; });
  return out;
}

function makeFreshReserve(): Record<WeaponId, number> {
  return {
    m4a1: 90,
    ak47: 75,
    scar: 75,
    mp40: 84,
    ump: 96,
    m1887: 16,
    awm: 10,
  };
}

function isWeaponLoot(type: LootType): type is WeaponId {
  return (ALL_WEAPONS as string[]).includes(type);
}

export class StrikeZoneEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMatchFinished: (result: { won: boolean; rank: number; kills: number; headshots: number; damage: number }) => void;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private lobbyKeyLight!: THREE.DirectionalLight;
  private lobbyFillLight!: THREE.PointLight;
  private lobbyRimLight!: THREE.DirectionalLight;
  private lobbyPedestal!: THREE.Group;
  private textures!: ProceduralTextureSet;
  private characterTextures!: CharacterTextureSet;
  private sound = new SoundEngine();
  private cloudsGroup!: THREE.Group;
  private oceanMesh: THREE.Mesh | null = null;
  private hdriTexture: THREE.Texture | null = null;
  private reflectionPool: PlanarPoolResult | null = null;
  private godRays: VolumetricSystem | null = null;
  private atmosphericParticles: VolumetricSystem | null = null;
  private treeCrowns: Array<{ obj: THREE.Object3D; phase: number; amp: number }> = [];
  private interiorLootSpots: Array<{ x: number; y: number; z: number }> = [];

  private colliders: StaticCollider[] = [];
  private buildingMinimap: MinimapBuilding[] = [];
  private glooWalls: GlooInstance[] = [];
  private vehicles: VehicleEntity[] = [];
  private barrels: BarrelEntity[] = [];
  private grenades: GrenadeEntity[] = [];
  private lootItems: LootItem[] = [];
  private tracers: Tracer[] = [];
  private particles: Particle[] = [];
  private grenadeGeo = new THREE.SphereGeometry(0.22, 8, 6);
  private grenadeMat = new THREE.MeshStandardMaterial({ color: 0x3b4836, roughness: 0.5, metalness: 0.45 });

  private zoneMesh!: THREE.Mesh;
  private muzzleLight!: THREE.PointLight;
  private muzzleLightTimer = 0;

  private combatants: Combatant[] = [];
  private player!: Combatant;
  private airdrop: AirdropState | null = null;
  private airdropSpawned = false;

  private phase: GamePhase = 'lobby';
  private settings: GameSettings;
  private frameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private hudTimer = 0;
  private survivalSeconds = 0;

  private kills = 0;
  private headshots = 0;
  private damageDealt = 0;
  private rank = TOTAL_COMBATANTS;
  private hitMarkerTimer = 0;
  private hitMarkerHeadshot = false;
  private damageFlash = 0;
  private pickupToast: string | null = null;
  private pickupToastTimer = 0;
  private killFeed: KillFeedItem[] = [];
  private damagePopups: DamagePopup[] = [];
  private popupSeq = 1;
  private killSeq = 1;
  private lootSeq = 1;
  private glooSeq = 1;

  // Safe zone state
  private zonePhase = 0;
  private zoneCenterX = 0;
  private zoneCenterZ = 0;
  private zoneRadius = 212;
  private zoneTargetX = 0;
  private zoneTargetZ = 0;
  private zoneTargetRadius = 132;
  private zoneStartX = 0;
  private zoneStartZ = 0;
  private zoneStartRadius = 212;
  private zoneTimer = 22;
  private zoneShrinking = false;

  // Camera state
  private camYaw = Math.PI;
  private camPitch = -0.12;
  private camCurrentPos = new THREE.Vector3(0, 14, 30);
  private camFov = 62;
  private recoilPitch = 0;
  private screenShake = 0;
  private lobbyAngle = 0.25;
  private lobbyYawOffset = 0;
  private isDraggingLobby = false;
  private lastTouchLobbyX = 0;
  private activeEmote: EmoteId | null = null;
  private emoteTimer = 0;
  private emoteDuration = 0;
  private emoteVfxTimer = 0;
  private fastDive = false;
  private waypoint: { x: number; z: number } | null = null;

  // Nearby interact targets
  private nearbyVehicle: VehicleEntity | null = null;
  private nearbyWeaponLoot: LootItem | null = null;

  // Input state
  private keys = new Set<string>();
  private mouseFire = false;
  private mouseAds = false;
  private isDraggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private isPointerLocked = false;
  private wantAds = false;
  private touch: TouchInputState = {
    moveX: 0,
    moveY: 0,
    sprintLock: false,
    firing: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
    steer: 0,
    throttle: 0,
    boost: false,
  };
  private disposed = false;

  private onResizeBound = () => this.handleResize();
  private onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUpBound = (e: KeyboardEvent) => this.handleKeyUp(e);
  private onMouseDownBound = (e: MouseEvent) => this.handleMouseDown(e);
  private onMouseUpBound = (e: MouseEvent) => this.handleMouseUp(e);
  private onMouseMoveBound = (e: MouseEvent) => this.handleMouseMove(e);
  private onTouchStartBound = (e: TouchEvent) => this.handleTouchStart(e);
  private onTouchMoveBound = (e: TouchEvent) => this.handleTouchMove(e);
  private onTouchEndBound = () => { this.isDraggingLobby = false; };
  private onContextMenuBound = (e: MouseEvent) => { if (this.phase === 'playing') e.preventDefault(); };
  private onPointerLockChangeBound = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
  };
  private onContextLostBound = (e: Event) => { e.preventDefault(); };

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onMatchFinished: (result: { won: boolean; rank: number; kills: number; headshots: number; damage: number }) => void
  ) {
    this.container = container;
    this.settings = { ...settings };
    this.sound.setEnabled(settings.soundEnabled);
    this.onHudUpdate = onHudUpdate;
    this.onMatchFinished = onMatchFinished;

    this.initRenderer();
    this.initScene();
    this.buildWorld();
    this.resetDynamicMatchEntities();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRenderer(): void {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);
  }

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdccbb0);
    // Exponential volumetric-feeling horizon haze matching golden-hour sky scatter
    this.scene.fog = new THREE.FogExp2(0xe8d5b8, 0.00145);

    // True procedural HDRI equirectangular lighting baked via PMREMGenerator
    this.hdriTexture = createGoldenHourHDRI(this.renderer, GOLDEN_SUN_DIR);
    this.scene.environment = this.hdriTexture;
    this.scene.environmentIntensity = 1.08;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / Math.max(1, h), 0.2, 1650);

    // Golden-hour coastal sky dome with HDR sun halo & horizon scattering
    this.scene.add(createSkyDome());

    // Golden-hour sunlit tropical island 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xaad1f4, 0x6b5c43, 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 2.15);
    this.sunLight.position.set(GOLDEN_SUN_DIR.x * 130, GOLDEN_SUN_DIR.y * 130, GOLDEN_SUN_DIR.z * 130);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.radius = 3.2; // Calibrated PCFSoftShadowMap softness
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sd = 74;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rim = new THREE.DirectionalLight(0x82b7e8, 0.45);
    rim.position.set(-90, 44, -76);
    this.scene.add(rim);

    // Calibrated Lobby-only 3-point studio portrait rig (crisp skin/leather/hair contrast, ZERO whiteout!)
    this.lobbyKeyLight = new THREE.DirectionalLight(0xffe9d6, 1.12);
    this.lobbyKeyLight.visible = false;
    this.scene.add(this.lobbyKeyLight);
    this.scene.add(this.lobbyKeyLight.target);

    this.lobbyFillLight = new THREE.PointLight(0xcfe3ff, 1.05, 14, 1.6);
    this.lobbyFillLight.visible = false;
    this.scene.add(this.lobbyFillLight);

    this.lobbyRimLight = new THREE.DirectionalLight(0xffcce4, 0.95);
    this.lobbyRimLight.visible = false;
    this.scene.add(this.lobbyRimLight);
    this.scene.add(this.lobbyRimLight.target);

    // Sleek circular brushed-slate Lobby showcase pedestal grounded beneath the hero
    this.lobbyPedestal = new THREE.Group();
    const pedBaseMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.48, metalness: 0.65 });
    const pedTopMat = new THREE.MeshStandardMaterial({ color: 0x222633, roughness: 0.34, metalness: 0.42 });
    const pedRingMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.85,
    });
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.14, 48), pedBaseMat);
    pedBase.position.y = -0.07;
    pedBase.receiveShadow = true;
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 0.04, 48), pedTopMat);
    pedTop.position.y = 0.0;
    pedTop.receiveShadow = true;
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.018, 10, 64), pedRingMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.01;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.008, 8, 48), pedBaseMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.022;
    this.lobbyPedestal.add(pedBase, pedTop, pedRing, innerRing);
    this.scene.add(this.lobbyPedestal);

    this.muzzleLight = new THREE.PointLight(0xffcf6b, 0, 18, 2);
    this.scene.add(this.muzzleLight);

    this.textures = createProceduralTextures(this.renderer);
    this.characterTextures = createCharacterTextures(this.renderer);

    this.cloudsGroup = createSkyClouds();
    this.cloudsGroup.scale.setScalar(1.8);
    this.scene.add(this.cloudsGroup);

    // Volumetric sun god rays & dual-layer atmospheric particle system (dust motes + sea mist)
    this.godRays = createVolumetricGodRays(GOLDEN_SUN_DIR);
    this.scene.add(this.godRays.group);
    this.atmosphericParticles = createAtmosphericParticles(this.isSoftwareGl);
    this.scene.add(this.atmosphericParticles.group);

    // Hardware-only HDR bloom (high threshold so skin/hair NEVER glow white!) + ACES OutputPass + filmic grading
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
        0.1,
        0.3,
        1.18
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.composer.addPass(new ShaderPass(COLOR_GRADE_SHADER));
      this.composer.setSize(w, h);
    }
  }

  private buildWorld(): void {
    this.scene.add(createTerrainMesh(this.textures.terrainDetail, this.textures.terrainNormal));
    this.oceanMesh = createOceanMesh();
    this.scene.add(this.oceanMesh);

    // Live planar Reflector mirror pool right in front of Clock Tower plaza
    const poolY = groundHeightAt(0, -13);
    this.reflectionPool = createPlanarReflectionPool(0, poolY, -13, 8.4, 5.4, this.isSoftwareGl);
    this.scene.add(this.reflectionPool.group);

    // 4 concrete-and-steel suspension arch bridges connecting Big Island to Central Small Island
    BRIDGE_SPECS.forEach((spec) => {
      this.scene.add(createBridgeModel(spec, this.textures));
    });

    // Weathered timber river docks with moored rowboats along the circular river banks
    getRiverDocks().forEach((dock) => {
      const mesh = createRiverDockModel(this.textures);
      mesh.position.set(dock.x, WATER_LEVEL, dock.z);
      mesh.rotation.y = dock.rot;
      this.scene.add(mesh);
    });

    this.interiorLootSpots = [];
    this.treeCrowns = [];

    const layout = getIslandLayout();
    layout.forEach((b, idx) => {
      const y = groundHeightAt(b.x, b.z);
      let mesh: THREE.Group;
      let hw = 2; let hd = 2; let height = 3.5;
      let tag: StaticCollider['tag'] = 'building';
      let isBuilding = false;

      if (b.type === 'clocktower') {
        mesh = createClockTowerModel(this.textures);
        hw = 4.5; hd = 4.5; height = 22; tag = 'building'; isBuilding = true;
      } else if (b.type === 'house') {
        mesh = createHouseModel(this.textures);
        hw = 4.6; hd = 3.5; height = 5.4; tag = 'building'; isBuilding = true;
      } else if (b.type === 'warehouse') {
        mesh = createWarehouseModel(this.textures);
        hw = 7.0; hd = 4.6; height = 5.6; tag = 'building'; isBuilding = true;
      } else if (b.type === 'container_red') {
        mesh = createContainerModel(this.textures, 'red');
        hw = 3.35; hd = 1.35; height = 2.8; tag = 'container'; isBuilding = true;
      } else if (b.type === 'container_teal') {
        mesh = createContainerModel(this.textures, 'teal');
        hw = 3.35; hd = 1.35; height = 2.8; tag = 'container'; isBuilding = true;
      } else if (b.type === 'container_yellow') {
        mesh = createContainerModel(this.textures, 'yellow');
        hw = 3.35; hd = 1.35; height = 2.8; tag = 'container'; isBuilding = true;
      } else if (b.type === 'silo') {
        mesh = createSiloModel();
        hw = 2.3; hd = 2.3; height = 6.4; tag = 'silo'; isBuilding = true;
      } else if (b.type === 'watchtower') {
        mesh = createWatchtowerModel(this.textures);
        hw = 1.65; hd = 1.65; height = 7.2; tag = 'building'; isBuilding = true;
      } else if (b.type === 'crate') {
        mesh = createCrateStackModel(this.textures);
        hw = 1.5; hd = 1.05; height = 2.3; tag = 'crate';
      } else {
        mesh = createSandbagModel();
        hw = 2.2; hd = 0.45; height = 0.92; tag = 'sandbag';
      }

      mesh.position.set(b.x, y, b.z);
      mesh.rotation.y = b.rot;
      this.scene.add(mesh);

      if (b.type === 'house' || b.type === 'warehouse') {
        // Hollow enterable building walls with open doorways & interior loot spots
        const spots = addHollowBuildingColliders(`b_${idx}`, b.type, b.x, b.z, y, b.rot, this.colliders);
        this.interiorLootSpots.push(...spots);
        this.buildingMinimap.push({ x: b.x, z: b.z, w: hw * 2, d: hd * 2, rot: b.rot });
      } else {
        this.colliders.push(makeCollider(`b_${idx}`, b.x, b.z, hw, hd, b.rot, y - 1, y + height, tag, isBuilding));
        if (isBuilding) {
          this.buildingMinimap.push({ x: b.x, z: b.z, w: hw * 2, d: hd * 2, rot: b.rot });
        }
      }
    });

    // Instanced sculpted boulders scattered across both island rims, riverbanks and highlands
    const rockGeo = new THREE.IcosahedronGeometry(2.25, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8172, roughness: 0.9, metalness: 0.05 });
    const rockCount = this.isSoftwareGl ? 130 : 220;
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rockInst.castShadow = !this.isSoftwareGl;
    rockInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const rockColor = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.22;
      const r = i < 72
        ? 382 + (i % 9) * 12
        : i < 104
          ? 70 + (i % 5) * 2.2
          : 142 + ((i * 73) % 280);
      const rx = Math.cos(ang) * r;
      const rz = Math.sin(ang) * r;
      if (this.isPointInsideBuilding(rx, rz, 7.0) || roadFactorAt(rx, rz) > 0.12 || riverChannelOffset(rx, rz) < RIVER_HALF_WIDTH + 5) {
        dummy.position.set(0, -80, 0);
        dummy.scale.setScalar(0.01);
      } else {
        const ry = groundHeightAt(rx, rz);
        const s = 0.72 + (i % 6) * 0.34;
        dummy.position.set(rx, ry + s * 0.38, rz);
        dummy.rotation.set(i * 0.4, i * 1.1, i * 0.25);
        dummy.scale.set(s * 1.35, s * 0.72, s * 1.12);
        this.colliders.push(makeCollider(`r_${i}`, rx, rz, s * 1.48, s * 1.48, 0, ry - 0.5, ry + s * 1.6, 'rock'));
      }
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
      rockColor.setHSL(0.08 + (i % 3) * 0.01, 0.09, 0.38 + (i % 5) * 0.06);
      rockInst.setColorAt(i, rockColor);
    }
    rockInst.computeBoundingSphere();
    this.scene.add(rockInst);

    // Realistic sculpted curved palms, broadleaf canopy trees & layered conifers across the 900m island
    const placements = getForestPlacements(layout);
    placements.forEach((fp, i) => {
      const ty = groundHeightAt(fp.x, fp.z);
      const tree = fp.kind === 'palm'
        ? createPalmTreeModel(this.textures, fp.scale)
        : fp.kind === 'broadleaf'
          ? createBroadleafTreeModel(this.textures, fp.scale)
          : createPineTreeModel(this.textures, fp.scale);
      tree.position.set(fp.x, ty, fp.z);
      tree.rotation.y = fp.rot;
      this.scene.add(tree);

      const crown = tree.getObjectByName('crown');
      if (crown) {
        this.treeCrowns.push({ obj: crown, phase: i * 1.13, amp: fp.kind === 'palm' ? 0.032 : 0.016 });
      }
      this.colliders.push(makeCollider(`t_${i}`, fp.x, fp.z, 0.46 * fp.scale, 0.46 * fp.scale, 0, ty, ty + 6.5 * fp.scale, 'tree'));
    });

    // Dense GPU-instanced alpha-cutout wild grass tufts across BOTH Central & Big Islands (3 crossed planes per tuft!)
    const grassCount = this.isSoftwareGl ? 620 : 2500;
    const tuftGeo = new THREE.PlaneGeometry(1.38, 0.96);
    tuftGeo.translate(0, 0.44, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassTuft,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.0,
    });
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount * 3);
    grassInst.receiveShadow = true;
    let gSeed = 1337;
    const gRand = () => {
      gSeed = (gSeed * 16807) % 2147483647;
      return (gSeed - 1) / 2147483646;
    };
    const grassColor = new THREE.Color();
    let placedTufts = 0;
    let tries = 0;
    while (placedTufts < grassCount && tries < grassCount * 7) {
      tries++;
      const a = gRand() * Math.PI * 2;
      // Rich carpet on Central Isle (30%) + lush sprawling meadows across entire Big Island (70%)
      const r = placedTufts < grassCount * 0.28
        ? 14 + Math.sqrt(gRand()) * 64
        : 134 + Math.sqrt(gRand()) * 315;
      const gx = Math.cos(a) * r;
      const gz = Math.sin(a) * r;
      const gy = groundHeightAt(gx, gz);
      if (gy < 2.1 || riverChannelOffset(gx, gz) < RIVER_HALF_WIDTH + 3 || roadFactorAt(gx, gz) > 0.08 || this.isPointInsideBuilding(gx, gz, 2.2)) continue;
      const gs = 0.58 + gRand() * 0.95;
      const baseRot = gRand() * Math.PI;
      const tilt = (gRand() - 0.5) * 0.16;
      grassColor.setHSL(0.2 + gRand() * 0.075, 0.36 + gRand() * 0.14, 0.72 + gRand() * 0.28);

      for (let k = 0; k < 3; k++) {
        const idx = placedTufts * 3 + k;
        dummy.position.set(gx, gy - 0.06, gz);
        dummy.rotation.set(tilt, baseRot + (k * Math.PI) / 3, 0);
        dummy.scale.set(gs * (0.9 + (k % 2) * 0.18), gs * (0.85 + gRand() * 0.35), gs);
        dummy.updateMatrix();
        grassInst.setMatrixAt(idx, dummy.matrix);
        grassInst.setColorAt(idx, grassColor);
      }
      placedTufts++;
    }
    grassInst.count = placedTufts * 3;
    grassInst.computeBoundingSphere();
    this.scene.add(grassInst);

    // GPU-instanced lush leafy shrubs & coastal bushes along riverbanks, forest rims & yards
    const bushCount = this.isSoftwareGl ? 110 : 380;
    const bushGeo = new THREE.PlaneGeometry(2.15, 1.75);
    bushGeo.translate(0, 0.72, 0);
    const bushMat = new THREE.MeshStandardMaterial({
      map: this.textures.leafCluster,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.0,
    });
    const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushCount * 3);
    bushInst.receiveShadow = true;
    const bushColor = new THREE.Color();
    let placedBushes = 0;
    let bTries = 0;
    while (placedBushes < bushCount && bTries < bushCount * 8) {
      bTries++;
      const a = gRand() * Math.PI * 2;
      const r = placedBushes < bushCount * 0.22
        ? 24 + gRand() * 54
        : 136 + Math.sqrt(gRand()) * 290;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const by = groundHeightAt(bx, bz);
      if (by < 2.2 || riverChannelOffset(bx, bz) < RIVER_HALF_WIDTH + 4 || roadFactorAt(bx, bz) > 0.12 || this.isPointInsideBuilding(bx, bz, 3.6)) continue;
      const bs = 0.7 + gRand() * 0.85;
      const baseRot = gRand() * Math.PI;
      bushColor.setHSL(0.22 + gRand() * 0.05, 0.32, 0.68 + gRand() * 0.26);
      for (let k = 0; k < 3; k++) {
        const idx = placedBushes * 3 + k;
        dummy.position.set(bx, by - 0.1, bz);
        dummy.rotation.set((k - 1) * 0.18, baseRot + (k * Math.PI) / 3, 0);
        dummy.scale.setScalar(bs);
        dummy.updateMatrix();
        bushInst.setMatrixAt(idx, dummy.matrix);
        bushInst.setColorAt(idx, bushColor);
      }
      placedBushes++;
    }
    bushInst.count = placedBushes * 3;
    bushInst.computeBoundingSphere();
    this.scene.add(bushInst);

    // Subtle sunlit meadow wildflowers nestled in the grass across both islands
    const flowerCount = this.isSoftwareGl ? 60 : 220;
    const flowerGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.0 });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const flowerColor = new THREE.Color();
    const palette = [0xfef08a, 0xfde047, 0xffffff, 0xfca5a5, 0xfbcfe8];
    let placedFlowers = 0;
    let fTries = 0;
    while (placedFlowers < flowerCount && fTries < flowerCount * 8) {
      fTries++;
      const a = gRand() * Math.PI * 2;
      const r = placedFlowers < flowerCount * 0.3 ? 18 + gRand() * 58 : 138 + Math.sqrt(gRand()) * 270;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      const fy = groundHeightAt(fx, fz);
      if (fy < 2.6 || riverChannelOffset(fx, fz) < RIVER_HALF_WIDTH + 5 || roadFactorAt(fx, fz) > 0.08 || this.isPointInsideBuilding(fx, fz, 2.8)) continue;
      dummy.position.set(fx, fy + 0.38 + gRand() * 0.14, fz);
      dummy.rotation.set(gRand(), gRand(), gRand());
      dummy.scale.set(0.85 + gRand() * 0.6, 0.55 + gRand() * 0.3, 0.85 + gRand() * 0.6);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(placedFlowers, dummy.matrix);
      flowerColor.setHex(palette[placedFlowers % palette.length]);
      flowerInst.setColorAt(placedFlowers, flowerColor);
      placedFlowers++;
    }
    flowerInst.count = placedFlowers;
    flowerInst.computeBoundingSphere();
    this.scene.add(flowerInst);

    // Glowing translucent safe zone storm dome
    const zoneGeo = new THREE.CylinderGeometry(1, 1, 125, 72, 1, true);
    const zoneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
    this.zoneMesh.position.y = 48;
    this.scene.add(this.zoneMesh);

    const ringGeo = new THREE.RingGeometry(0.992, 1.0, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    const zoneRing = new THREE.Mesh(ringGeo, ringMat);
    zoneRing.position.y = -43;
    this.zoneMesh.add(zoneRing);
  }

  private isPointInsideBuilding(x: number, z: number, margin: number): boolean {
    for (const c of this.colliders) {
      if (!c.isBuilding) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      if (Math.abs(lx) < c.hw + margin && Math.abs(lz) < c.hd + margin) return true;
    }
    return false;
  }

  private findSafeGroundSpawn(minDist: number, maxDist: number): { x: number; z: number } {
    for (let attempt = 0; attempt < 45; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const r = minDist + Math.random() * (maxDist - minDist);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (groundHeightAt(x, z) > 1.8 && !isInRiver(x, z) && !this.isPointInsideBuilding(x, z, 2.8)) {
        return { x, z };
      }
    }
    return { x: 18, z: -26 };
  }

  private getActiveWeapon(c: Combatant): WeaponId {
    return c.slots[c.activeSlot] || c.slots[0] || c.slots[1] || c.slots[2] || 'm4a1';
  }

  private clearDynamicEntities(): void {
    this.sound.stopEngine();
    this.combatants.forEach((c) => this.scene.remove(c.rig.root));
    this.combatants = [];
    this.vehicles.forEach((v) => this.scene.remove(v.rig.root));
    this.vehicles = [];
    this.barrels.forEach((b) => this.scene.remove(b.mesh));
    this.barrels = [];
    this.grenades.forEach((g) => this.scene.remove(g.mesh));
    this.grenades = [];
    this.glooWalls.forEach((g) => this.scene.remove(g.mesh));
    this.glooWalls = [];
    this.lootItems.forEach((l) => this.scene.remove(l.mesh));
    this.lootItems = [];
    this.tracers.forEach((t) => this.scene.remove(t.line));
    this.tracers = [];
    this.particles.forEach((p) => {
      this.scene.remove(p.sprite);
      (p.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.particles = [];
    if (this.airdrop) {
      this.scene.remove(this.airdrop.mesh);
      this.airdrop = null;
    }
    this.airdropSpawned = false;
  }

  private resetDynamicMatchEntities(): void {
    this.clearDynamicEntities();

    // Spawn 10 drivable vehicles along roads & compounds
    getVehicleSpawns().forEach((vs, idx) => {
      const rig = createVehicleModel(vs.type);
      const y = groundHeightAt(vs.x, vs.z);
      rig.root.position.set(vs.x, y, vs.z);
      rig.root.rotation.y = vs.rot;
      this.scene.add(rig.root);
      const spec = VEHICLE_SPECS[vs.type];
      this.vehicles.push({
        id: `veh_${idx}`,
        type: vs.type,
        name: spec.name,
        x: vs.x,
        y,
        z: vs.z,
        yaw: vs.rot,
        speed: 0,
        steerAngle: 0,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        destroyed: false,
        driverId: null,
        rig,
        smokeTimer: 0,
      });
    });

    // Spawn shootable red explosive fuel barrels
    getBarrelPositions().forEach(([bx, bz], idx) => {
      const mesh = createBarrelModel();
      const by = groundHeightAt(bx, bz);
      mesh.position.set(bx, by, bz);
      this.scene.add(mesh);
      this.barrels.push({ id: `bar_${idx}`, x: bx, y: by, z: bz, hp: 50, exploded: false, mesh });
    });

    // Spawn Player on scenic Clock Tower plaza facing toward the Lobby camera (so Clock Tower, pool, palms & sky frame her!)
    const px = 0;
    const pz = -28;
    this.player = this.makeCombatant('player', this.settings.callsign || 'Striker', true, px, pz, 0);
    this.player.yaw = Math.PI;
    this.combatants.push(this.player);

    // Spawn 29 AI Combatants spaced widely across the 900m island (min 52m apart)
    const botOutfits = [
      { v: 0x3f2e3e, s: 0x991b1b, a: 0xf87171 },
      { v: 0x1e293b, s: 0x334155, a: 0xe2e8f0 },
      { v: 0x363628, s: 0x4d7c0f, a: 0xfde047 },
      { v: 0x2e1065, s: 0x4338ca, a: 0x67e8f9 },
    ];
    const placed: Array<{ x: number; z: number }> = [{ x: px, z: pz }];
    for (let i = 0; i < TOTAL_COMBATANTS - 1; i++) {
      let chosen = this.findSafeGroundSpawn(146, 425);
      for (let attempt = 0; attempt < 36; attempt++) {
        const cand = this.findSafeGroundSpawn(attempt < 8 ? 146 : 44, 435);
        const minSpacing = attempt < 22 ? 58 : 40;
        if (placed.every((pt) => Math.hypot(cand.x - pt.x, cand.z - pt.z) >= minSpacing)) {
          chosen = cand;
          break;
        }
      }
      placed.push(chosen);
      const bot = this.makeCombatant(`bot_${i}`, BOT_NAMES[i % BOT_NAMES.length], false, chosen.x, chosen.z, i);
      const o = botOutfits[i % botOutfits.length];
      bot.rig.setOutfit(o.v, o.s, o.a);
      const botGun = ALL_WEAPONS[i % 5];
      bot.slots = [botGun, null, null];
      bot.activeSlot = 0;
      bot.rig.setActiveWeapon(botGun);
      bot.aiBurstTimer = 1.4 + Math.random() * 1.4;
      this.combatants.push(bot);
    }

    // Spawn rich Free Fire-style ground & indoor loot across the entire 900m island
    this.spawnInitialLoot();
  }

  private makeCombatant(id: string, name: string, isPlayer: boolean, x: number, z: number, outfitIdx: number): Combatant {
    const botChars: CharacterId[] = ['stella', 'iris', 'notora'];
    const charId: CharacterId = isPlayer ? (this.settings.characterId || 'stella') : botChars[outfitIdx % botChars.length];
    const rig = createCharacterModel(charId, this.characterTextures, this.textures, createWeaponModel);
    const charOpt = CHARACTER_OPTIONS.find((c) => c.id === charId);
    if (charOpt) rig.setOutfit(charOpt.vestHex, charOpt.shirtHex, charOpt.parachuteHex);
    const y = groundHeightAt(x, z);
    rig.root.position.set(x, y, z);
    this.scene.add(rig.root);

    return {
      id,
      name,
      isPlayer,
      alive: true,
      x,
      y,
      z,
      vy: 0,
      yaw: 0,
      pitch: 0,
      hp: 200,
      maxHp: 200,
      ep: isPlayer ? 50 : 40,
      maxEp: 200,
      armorLevel: 1,
      slots: isPlayer ? ['m4a1', 'mp40', null] : ['m4a1', null, null],
      activeSlot: 0,
      ammo: makeFreshAmmo(),
      reserve: makeFreshReserve(),
      fireCooldown: 0,
      reloading: false,
      reloadTimer: 0,
      medkits: 2,
      healing: false,
      healTimer: 0,
      glooWalls: isPlayer ? 3 : 1,
      grenades: isPlayer ? 2 : 0,
      crouching: false,
      sprinting: false,
      onGround: true,
      walkCycle: 0,
      hitFlashTimer: 0,
      lastFireTime: -10,
      vehicleId: null,
      rig,
      aiGoalX: 0,
      aiGoalZ: 0,
      aiDecisionTimer: Math.random() * 2,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiStrafeTimer: 1.5,
      aiBurstTimer: 0,
    };
  }

  private spawnLootAt(type: LootType, x: number, z: number, yOverride?: number): void {
    const y = yOverride !== undefined ? yOverride : groundHeightAt(x, z);
    const mesh = createLootPickupModel(type);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.lootItems.push({ id: this.lootSeq++, type, x, y, z, mesh, active: true });
  }

  private spawnInitialLoot(): void {
    // Guaranteed rich showcase near Clock Tower & across all 10 POIs
    const curated: [number, number, LootType][] = [
      [-8, -22, 'ak47'],
      [8, -22, 'm1887'],
      [12, -32, 'scar'],
      [-14, -32, 'awm'],
      [6, -18, 'ump'],
      [4, -20, 'grenade'],
      [-4, -20, 'armor3'],
      [10, -28, 'medkit'],
      [-10, -28, 'gloo'],
      // Shipyard
      [-14, -206, 'ak47'], [10, -214, 'm1887'], [22, -224, 'awm'], [0, -218, 'armor3'],
      // Peak
      [204, -158, 'scar'], [216, -166, 'awm'], [196, -154, 'grenade'], [212, -150, 'armor3'],
      // Factory
      [-218, -14, 'ak47'], [-204, -22, 'm1887'], [-228, 12, 'ump'], [-210, 14, 'gloo'],
      // Village
      [208, 22, 'scar'], [222, 34, 'm1887'], [198, 36, 'medkit'], [228, 20, 'grenade'],
      // Beach Camp
      [-14, 218, 'ak47'], [14, 222, 'ump'], [0, 228, 'awm'], [-22, 214, 'armor2'],
      // Mill / Observatory / Harbor / Outpost
      [-164, -178, 'scar'], [-156, -172, 'armor3'],
      [154, 206, 'awm'], [146, 198, 'medkit'],
      [-172, 178, 'ak47'], [-162, 168, 'gloo'],
      [284, -64, 'scar'], [274, -72, 'armor2'],
    ];
    curated.forEach(([x, z, type]) => this.spawnLootAt(type, x, z));

    const pool: LootType[] = [
      'medkit', 'ammo', 'armor2', 'armor3', 'gloo', 'grenade',
      'ak47', 'scar', 'mp40', 'ump', 'm1887', 'awm', 'm4a1',
    ];
    // Place weapons & gear right inside enterable houses and warehouses!
    this.interiorLootSpots.forEach((spot, idx) => {
      const t = pool[(idx * 3 + 2) % pool.length];
      this.spawnLootAt(t, spot.x, spot.z, spot.y);
    });

    // Scatter wide ground loot across the entire 900m island
    for (let i = 0; i < 108; i++) {
      const pos = this.findSafeGroundSpawn(40, 365);
      const t = pool[i % pool.length];
      this.spawnLootAt(t, pos.x, pos.z);
    }
  }

  public startMatch(): void {
    this.sound.unlock();
    this.resetDynamicMatchEntities();

    this.kills = 0;
    this.headshots = 0;
    this.damageDealt = 0;
    this.rank = TOTAL_COMBATANTS;
    this.survivalSeconds = 0;
    this.hitMarkerTimer = 0;
    this.damageFlash = 0;
    this.pickupToast = null;
    this.pickupToastTimer = 0;
    this.killFeed = [];
    this.damagePopups = [];

    const zAng = Math.random() * Math.PI * 2;
    const zDist = Math.random() * 88;
    this.zonePhase = 0;
    this.zoneCenterX = 0;
    this.zoneCenterZ = 0;
    this.zoneRadius = 492;
    this.zoneStartX = 0;
    this.zoneStartZ = 0;
    this.zoneStartRadius = 492;
    this.zoneTargetX = Math.cos(zAng) * zDist;
    this.zoneTargetZ = Math.sin(zAng) * zDist;
    this.zoneTargetRadius = ZONE_PHASES[0].radius;
    this.zoneTimer = ZONE_PHASES[0].wait;
    this.zoneShrinking = false;
    this.waypoint = null;
    this.updateZoneVisual();

    // Start player right above Clock Tower Plaza so they can see the whole big island, cars & weapons!
    this.player.x = 6;
    this.player.z = -34;
    this.player.y = groundHeightAt(6, -34) + 56;
    this.player.rig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.player.rig.parachuteGroup.visible = true;
    this.player.rig.contactShadow.visible = false;
    this.fastDive = false;

    this.combatants.forEach((c) => {
      if (c.isPlayer) return;
      c.y = groundHeightAt(c.x, c.z) + 18 + Math.random() * 42;
      c.rig.parachuteGroup.visible = true;
      c.rig.contactShadow.visible = false;
      c.rig.root.position.set(c.x, c.y, c.z);
    });

    this.camYaw = Math.atan2(-this.player.x, -this.player.z);
    this.camPitch = -0.34;
    this.cancelEmote();
    this.phase = 'drop';
    this.emitHud();
  }

  public returnToLobby(): void {
    this.releasePointerLock();
    this.sound.stopEngine();
    this.mouseFire = false;
    this.mouseAds = false;
    this.wantAds = false;
    this.touch.firing = false;
    this.cancelEmote();
    this.lobbyYawOffset = 0;
    this.phase = 'lobby';
    this.resetDynamicMatchEntities();
    this.zoneRadius = 492;
    this.zoneCenterX = 0;
    this.zoneCenterZ = 0;
    this.waypoint = null;
    this.updateZoneVisual();
    this.emitHud();
  }

  public setWaypoint(pt: { x: number; z: number } | null): void {
    this.waypoint = pt;
    this.emitHud();
  }

  public releaseLock(): void {
    this.releasePointerLock();
  }

  public updateSettings(next: GameSettings): void {
    const prevChar = this.settings.characterId;
    this.settings = { ...next };
    this.sound.setEnabled(next.soundEnabled);
    if (this.player) {
      this.player.name = next.callsign || 'Striker';
      if (next.characterId && next.characterId !== prevChar) {
        this.swapPlayerCharacter(next.characterId);
      }
    }
  }

  private swapPlayerCharacter(characterId: CharacterId): void {
    if (!this.player) return;
    const oldRig = this.player.rig;
    const pos = oldRig.root.position.clone();
    const rotY = oldRig.root.rotation.y;
    const activeWep = this.getActiveWeapon(this.player);
    this.scene.remove(oldRig.root);

    const newRig = createCharacterModel(characterId, this.characterTextures, this.textures, createWeaponModel);
    const charOpt = CHARACTER_OPTIONS.find((c) => c.id === characterId);
    if (charOpt) newRig.setOutfit(charOpt.vestHex, charOpt.shirtHex, charOpt.parachuteHex);
    newRig.setActiveWeapon(activeWep);
    newRig.root.position.copy(pos);
    newRig.root.rotation.y = rotY;
    this.scene.add(newRig.root);
    this.player.rig = newRig;
    if (this.activeEmote) {
      newRig.weaponMount.visible = false;
    }
    this.spawnEmoteVfx(this.player.x, this.player.y + 1.15, this.player.z, 'star', 8);
  }

  public triggerEmote(emoteId: EmoteId): void {
    if (!this.player || !this.player.alive) return;
    if (this.phase === 'drop' || this.player.vehicleId) return;
    const spec = EMOTE_OPTIONS.find((e) => e.id === emoteId);
    if (!spec) return;
    this.sound.unlock();
    this.wantAds = false;
    this.mouseAds = false;
    this.player.crouching = false;
    this.activeEmote = emoteId;
    this.emoteTimer = 0;
    this.emoteDuration = spec.duration;
    this.emoteVfxTimer = 0.05;
    this.player.rig.weaponMount.visible = false;
    if (emoteId === 'heart') {
      this.spawnEmoteVfx(this.player.x, this.player.y + 1.65, this.player.z, 'heart', 8);
    } else if (emoteId === 'backflip' || emoteId === 'dance' || emoteId === 'point') {
      this.spawnEmoteVfx(this.player.x, this.player.y + 1.2, this.player.z, 'star', 10);
    }
    this.emitHud();
  }

  public cancelEmote(): void {
    if (!this.activeEmote) return;
    this.activeEmote = null;
    this.emoteTimer = 0;
    if (this.player && !this.player.vehicleId) {
      this.player.rig.weaponMount.visible = true;
    }
  }

  private spawnEmoteVfx(x: number, y: number, z: number, kind: 'heart' | 'star', count: number): void {
    const tex = kind === 'heart' ? this.characterTextures.heartSprite : this.characterTextures.starSprite;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: kind === 'star' ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const sprite = new THREE.Sprite(mat);
      const a = Math.random() * Math.PI * 2;
      const r = 0.15 + Math.random() * 0.45;
      sprite.position.set(x + Math.cos(a) * r, y + (Math.random() - 0.3) * 0.4, z + Math.sin(a) * r);
      const baseScale = kind === 'heart' ? 0.24 + Math.random() * 0.16 : 0.28 + Math.random() * 0.22;
      sprite.scale.setScalar(baseScale);
      this.scene.add(sprite);
      const maxLife = 0.85 + Math.random() * 0.55;
      this.particles.push({
        sprite,
        vx: Math.cos(a) * (0.45 + Math.random() * 0.7),
        vy: kind === 'heart' ? 1.15 + Math.random() * 0.95 : 1.0 + Math.random() * 1.4,
        vz: Math.sin(a) * (0.45 + Math.random() * 0.7),
        life: maxLife,
        maxLife,
        gravity: kind === 'heart' ? -0.35 : 0.9,
        startScale: baseScale,
        endScale: kind === 'heart' ? baseScale * 1.35 : baseScale * 0.18,
        startOpacity: 0.96,
      });
    }
  }

  // --- Touch & Action APIs ---
  public setTouchMove(x: number, y: number, sprintLock = false): void {
    this.touch.moveX = Math.max(-1, Math.min(1, x));
    this.touch.moveY = Math.max(-1, Math.min(1, y));
    this.touch.sprintLock = sprintLock;
  }

  public setTouchDrive(steer: number, throttle: number, boost = false): void {
    this.touch.steer = steer;
    this.touch.throttle = throttle;
    this.touch.boost = boost;
  }

  public addTouchLook(dx: number, dy: number): void {
    this.touch.lookDeltaX += dx;
    this.touch.lookDeltaY += dy;
  }

  public setTouchFire(active: boolean): void {
    this.sound.unlock();
    if (active) this.cancelEmote();
    this.touch.firing = active;
  }

  public setFastDive(active: boolean): void {
    this.fastDive = active;
  }

  public toggleAds(): void {
    this.sound.unlock();
    if (this.player.vehicleId) return;
    this.cancelEmote();
    this.wantAds = !this.wantAds;
  }

  public triggerJump(): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    this.sound.unlock();
    this.cancelEmote();
    if (this.player.onGround) {
      this.player.crouching = false;
      this.player.vy = 8.4;
      this.player.onGround = false;
    }
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    this.player.crouching = !this.player.crouching;
  }

  public triggerReload(): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    this.sound.unlock();
    this.startReload(this.player);
  }

  public triggerMedkit(): void {
    if (this.phase !== 'playing' || !this.player.alive) return;
    this.sound.unlock();
    if (this.player.healing || this.player.medkits <= 0 || this.player.hp >= this.player.maxHp) return;
    this.player.healing = true;
    this.player.healTimer = 2.5;
    this.showToast('Using Medkit...');
  }

  public triggerGlooWall(): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    this.sound.unlock();
    if (this.player.glooWalls <= 0) {
      this.showToast('No Gloo Walls');
      return;
    }
    this.player.glooWalls -= 1;
    const gx = this.player.x + Math.sin(this.camYaw) * 3.1;
    const gz = this.player.z + Math.cos(this.camYaw) * 3.1;
    const gy = groundHeightAt(gx, gz);
    this.deployGlooWall(gx, gy, gz, this.camYaw);
    this.sound.playGlooDeploy();
  }

  public triggerGrenade(): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    this.sound.unlock();
    if (this.player.grenades <= 0) {
      this.showToast('No Grenades');
      return;
    }
    this.player.grenades -= 1;
    this.camera.getWorldDirection(_v3);
    const mesh = new THREE.Mesh(this.grenadeGeo, this.grenadeMat);
    const sx = this.player.x + _v3.x * 0.9;
    const sy = this.player.y + 1.65;
    const sz = this.player.z + _v3.z * 0.9;
    mesh.position.set(sx, sy, sz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.grenades.push({
      mesh,
      x: sx, y: sy, z: sz,
      vx: _v3.x * 24,
      vy: Math.max(5.5, _v3.y * 18 + 7.5),
      vz: _v3.z * 24,
      fuse: 2.1,
      ownerId: this.player.id,
    });
    this.showToast('Grenade out');
  }

  public triggerHorn(): void {
    if (this.player.vehicleId) this.sound.playHorn();
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || !this.player.alive) return;
    this.sound.unlock();

    // Exit current vehicle
    if (this.player.vehicleId) {
      const v = this.vehicles.find((veh) => veh.id === this.player.vehicleId);
      if (v) {
        v.driverId = null;
        this.sound.stopEngine();
        const sideAng = v.yaw + Math.PI / 2;
        this.player.x = v.x + Math.sin(sideAng) * 2.4;
        this.player.z = v.z + Math.cos(sideAng) * 2.4;
        this.player.y = groundHeightAt(this.player.x, this.player.z);
        this.player.vehicleId = null;
        this.player.rig.root.visible = true;
        this.player.rig.weaponMount.visible = true;
        this.player.rig.contactShadow.visible = true;
      }
      return;
    }

    // Enter nearby vehicle — operator remains VISIBLE sitting in the driver seat!
    if (this.nearbyVehicle && !this.nearbyVehicle.destroyed) {
      this.cancelEmote();
      this.player.vehicleId = this.nearbyVehicle.id;
      this.nearbyVehicle.driverId = this.player.id;
      this.player.rig.root.visible = true;
      this.player.rig.weaponMount.visible = false;
      this.player.rig.contactShadow.visible = false;
      this.wantAds = false;
      this.mouseAds = false;
      this.showToast(`Driving ${this.nearbyVehicle.name}`);
      return;
    }

    // Pick up / swap nearby weapon loot
    if (this.nearbyWeaponLoot && this.nearbyWeaponLoot.active && isWeaponLoot(this.nearbyWeaponLoot.type)) {
      this.equipLootWeapon(this.player, this.nearbyWeaponLoot);
    }
  }

  public selectSlot(slotIndex: number): void {
    if (this.phase !== 'playing' || !this.player.alive || this.player.vehicleId) return;
    if (slotIndex < 0 || slotIndex > 2) return;
    const wid = this.player.slots[slotIndex];
    if (!wid) return;
    this.sound.unlock();
    this.player.activeSlot = slotIndex;
    this.player.reloading = false;
    this.player.rig.setActiveWeapon(wid);
    if (wid !== 'awm' && this.wantAds && !this.mouseAds) this.wantAds = false;
  }

  private equipLootWeapon(p: Combatant, item: LootItem): void {
    if (!isWeaponLoot(item.type)) return;
    const wid = item.type;
    item.active = false;
    item.mesh.visible = false;
    p.reserve[wid] += WEAPONS[wid].magSize * 2;

    // If already carrying in a slot, just top up ammo
    const existing = p.slots.indexOf(wid);
    if (existing !== -1) {
      if (p.isPlayer) {
        this.sound.playPickup();
        this.showToast(`+${WEAPONS[wid].shortName} Ammo`);
      }
      return;
    }

    // Put into first empty slot, or replace active slot
    const emptyIdx = p.slots.indexOf(null);
    const targetSlot = emptyIdx !== -1 ? emptyIdx : p.activeSlot;
    p.slots[targetSlot] = wid;
    p.activeSlot = targetSlot;
    p.ammo[wid] = WEAPONS[wid].magSize;
    p.reloading = false;
    p.rig.setActiveWeapon(wid);

    if (p.isPlayer) {
      this.sound.playPickup();
      this.showToast(`Equipped ${WEAPONS[wid].name}`);
    }
  }

  private deployGlooWall(x: number, y: number, z: number, yaw: number): void {
    const mesh = createGlooWallModel(this.textures);
    mesh.position.set(x, y - 0.15, z);
    mesh.rotation.y = yaw;
    mesh.scale.set(0.1, 0.1, 0.1);
    this.scene.add(mesh);
    const id = `gloo_${this.glooSeq++}`;
    const col = makeCollider(id, x, z, 2.25, 0.38, yaw, y - 0.2, y + 2.55, 'sandbag', false);
    this.glooWalls.push({ id, mesh, collider: col, hp: 180, maxHp: 180, life: 0 });
    this.spawnBurst(x, y + 1.2, z, 0x7dd3fc, 8, 4.5);
  }

  private startReload(c: Combatant): void {
    if (c.reloading) return;
    const wid = this.getActiveWeapon(c);
    const spec = WEAPONS[wid];
    if (c.ammo[wid] >= spec.magSize || c.reserve[wid] <= 0) return;
    c.reloading = true;
    c.reloadTimer = spec.reloadTime;
    if (c.isPlayer) this.sound.playReload();
  }

  private showToast(msg: string): void {
    this.pickupToast = msg;
    this.pickupToastTimer = 2.0;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStartBound, { passive: true });
    window.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    window.addEventListener('touchend', this.onTouchEndBound);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenuBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (this.phase === 'playing' || this.phase === 'drop') e.preventDefault();
    }
    this.keys.add(e.code);

    if (this.phase === 'playing') {
      if (e.code === 'KeyF') this.triggerInteract();
      else if (e.code === 'KeyG') this.triggerGrenade();
      else if (e.code === 'Space') this.triggerJump();
      else if (e.code === 'KeyC' || e.code === 'ControlLeft') this.toggleCrouch();
      else if (e.code === 'KeyR') this.triggerReload();
      else if (e.code === 'KeyQ') this.triggerGlooWall();
      else if (e.code === 'KeyE') this.triggerMedkit();
      else if (e.code === 'KeyH') this.triggerHorn();
      else if (e.code === 'Digit1') this.selectSlot(0);
      else if (e.code === 'Digit2') this.selectSlot(1);
      else if (e.code === 'Digit3') this.selectSlot(2);
    } else if (this.phase === 'drop') {
      if (e.code === 'Space') this.fastDive = true;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    if (e.code === 'Space' && this.phase === 'drop') this.fastDive = false;
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase === 'lobby' && e.button === 0) {
      this.isDraggingLobby = true;
      this.lastMouseX = e.clientX;
      return;
    }
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (e.button === 0) {
      this.cancelEmote();
      if (!this.player.vehicleId) this.mouseFire = true;
      this.isDraggingLook = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    } else if (e.button === 2 && !this.player.vehicleId) {
      this.cancelEmote();
      this.mouseAds = true;
      this.wantAds = true;
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseFire = false;
      this.isDraggingLook = false;
      this.isDraggingLobby = false;
    } else if (e.button === 2) {
      this.mouseAds = false;
      this.wantAds = false;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.phase === 'lobby' && this.isDraggingLobby) {
      const dx = e.clientX - this.lastMouseX;
      this.lastMouseX = e.clientX;
      this.lobbyYawOffset -= dx * 0.0095;
      return;
    }
    if (this.phase !== 'playing' && this.phase !== 'drop') return;
    const sens = 0.0024 * this.settings.sensitivity;
    if (this.isPointerLocked) {
      this.camYaw -= e.movementX * sens;
      this.camPitch = Math.max(-0.82, Math.min(0.66, this.camPitch - e.movementY * sens));
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.camYaw -= dx * sens * 1.45;
      this.camPitch = Math.max(-0.82, Math.min(0.66, this.camPitch - dy * sens * 1.45));
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.phase !== 'lobby' || e.touches.length !== 1) return;
    this.isDraggingLobby = true;
    this.lastTouchLobbyX = e.touches[0].clientX;
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.phase !== 'lobby' || !this.isDraggingLobby || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - this.lastTouchLobbyX;
    this.lastTouchLobbyX = e.touches[0].clientX;
    this.lobbyYawOffset -= dx * 0.011;
  }

  private releasePointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch { /* ignore */ }
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: number): void {
    const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.085, maxLife: 0.085 });
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed: number, gravity = 14): void {
    const isSmoke = gravity < 0 || colorHex === 0x374151 || colorHex === 0x4b5563 || colorHex === 0xd6c39c;
    const isBright = !isSmoke && (colorHex === 0xffa94d || colorHex === 0xef4444 || colorHex === 0xfbbf24 || colorHex === 0xfde047 || colorHex === 0x7dd3fc || colorHex === 0xbae6fd || colorHex === 0xf97316);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.softParticleSprite,
        color: colorHex,
        transparent: true,
        opacity: isSmoke ? 0.56 : 0.92,
        depthWrite: false,
        blending: isBright ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      const baseScale = isSmoke ? 0.85 + Math.random() * 0.75 : 0.42 + Math.random() * 0.48;
      sprite.scale.setScalar(baseScale);
      this.scene.add(sprite);
      const maxLife = isSmoke ? 0.72 + Math.random() * 0.55 : 0.28 + Math.random() * 0.26;
      this.particles.push({
        sprite,
        vx: (Math.random() - 0.5) * speed,
        vy: isSmoke ? 1.4 + Math.random() * 2.4 : 1.5 + Math.random() * speed * 0.85,
        vz: (Math.random() - 0.5) * speed,
        life: maxLife,
        maxLife,
        gravity,
        startScale: baseScale,
        endScale: isSmoke ? baseScale * 3.1 : baseScale * 0.28,
        startOpacity: isSmoke ? 0.56 : 0.92,
      });
    }
  }

  private triggerExplosion(x: number, y: number, z: number, radius: number, maxDmg: number, ownerId: string, weaponLabel: string): void {
    this.sound.playExplosion(0.45);
    this.spawnBurst(x, y + 0.6, z, 0xffa94d, 18, 12, 6);
    this.spawnBurst(x, y + 0.8, z, 0xef4444, 14, 10, 8);
    this.spawnBurst(x, y + 1.1, z, 0x374151, 12, 7, -1.5);
    this.muzzleLight.position.set(x, y + 2.5, z);
    this.muzzleLight.intensity = 16;
    this.muzzleLightTimer = 0.2;

    const dPlayer = Math.hypot(x - this.player.x, z - this.player.z);
    if (dPlayer < 45) {
      this.screenShake = Math.max(this.screenShake, 0.55 * (1 - dPlayer / 45));
    }

    const attacker = this.combatants.find((c) => c.id === ownerId) || null;
    for (const c of this.combatants) {
      if (!c.alive) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= radius) {
        const dmg = maxDmg * (1 - (d / radius) * 0.65);
        this.applyDamage(c, attacker, dmg, false, weaponLabel);
      }
    }
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d <= radius) {
        this.damageVehicle(v, maxDmg * 1.4, attacker);
      }
    }
    for (const b of this.barrels) {
      if (b.exploded) continue;
      if (Math.hypot(b.x - x, b.z - z) <= radius) {
        b.exploded = true;
        b.mesh.visible = false;
        this.triggerExplosion(b.x, b.y, b.z, 10.5, 115, ownerId, 'Barrel');
      }
    }
  }

  private damageVehicle(v: VehicleEntity, amount: number, attacker: Combatant | null): void {
    if (v.destroyed) return;
    v.hp -= amount;
    if (v.hp <= 0) {
      v.destroyed = true;
      v.hp = 0;
      // Eject driver with blast damage
      if (v.driverId) {
        const driver = this.combatants.find((c) => c.id === v.driverId);
        if (driver) {
          driver.vehicleId = null;
          driver.rig.root.visible = true;
          driver.rig.weaponMount.visible = true;
          driver.rig.contactShadow.visible = true;
          this.sound.stopEngine();
        }
        v.driverId = null;
      }
      // Darken wreck
      v.rig.bodyGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = (obj as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
            m.color.setHex(0x262626);
          }
        }
      });
      this.triggerExplosion(v.x, v.y + 0.8, v.z, 11, 120, attacker?.id || '', v.name);
    }
  }

  private addDamagePopup(worldX: number, worldY: number, worldZ: number, amount: number, headshot: boolean, armorHit: boolean): void {
    _proj.set(worldX, worldY, worldZ).project(this.camera);
    if (_proj.z > 1) return;
    const x = (_proj.x * 0.5 + 0.5) * 100 + (Math.random() - 0.5) * 2.5;
    const y = (-_proj.y * 0.5 + 0.5) * 100 - 2;
    this.damagePopups.push({ id: this.popupSeq++, x, y, amount: Math.round(amount), headshot, armorHit, age: 0 });
    if (this.damagePopups.length > 9) this.damagePopups.shift();
  }

  private fireWeapon(shooter: Combatant, aimOrigin: THREE.Vector3, aimDir: THREE.Vector3): void {
    const wid = this.getActiveWeapon(shooter);
    const spec = WEAPONS[wid];
    if (shooter.reloading || shooter.fireCooldown > 0) return;
    if (shooter.ammo[wid] <= 0) {
      this.startReload(shooter);
      return;
    }

    shooter.healing = false;
    shooter.ammo[wid] -= 1;
    shooter.fireCooldown = 1 / spec.fireRate;
    shooter.lastFireTime = this.elapsedTime;

    const isAds = shooter.isPlayer && (this.wantAds || this.mouseAds);
    let spread = isAds ? spec.adsSpread : spec.spread;
    if (!shooter.isPlayer) spread = Math.max(0.058, spec.spread * 2.1);

    shooter.rig.muzzlePoint.getWorldPosition(_v1);

    for (let pellet = 0; pellet < spec.pellets; pellet++) {
      const dx = aimDir.x + (Math.random() - 0.5) * spread * 2;
      const dy = aimDir.y + (Math.random() - 0.5) * spread * 2;
      const dz = aimDir.z + (Math.random() - 0.5) * spread * 2;
      const len = Math.hypot(dx, dy, dz) || 1;
      let rx = dx / len; let ry = dy / len; let rz = dz / len;

      // Subtle mobile aim assist
      if (shooter.isPlayer && this.settings.autoFireAssist && spec.pellets === 1) {
        let bestDot = 0.985;
        let assistTarget: Combatant | null = null;
        for (const c of this.combatants) {
          if (!c.alive || c.isPlayer) continue;
          const tx = c.x - aimOrigin.x;
          const ty = c.y + 1.25 - aimOrigin.y;
          const tz = c.z - aimOrigin.z;
          const d = Math.hypot(tx, ty, tz);
          if (d > spec.range || d < 1) continue;
          const dot = (tx * rx + ty * ry + tz * rz) / d;
          if (dot > bestDot) { bestDot = dot; assistTarget = c; }
        }
        if (assistTarget) {
          const tx = assistTarget.x - aimOrigin.x;
          const ty = assistTarget.y + 1.22 - aimOrigin.y;
          const tz = assistTarget.z - aimOrigin.z;
          const td = Math.hypot(tx, ty, tz) || 1;
          rx = THREE.MathUtils.lerp(rx, tx / td, 0.45);
          ry = THREE.MathUtils.lerp(ry, ty / td, 0.45);
          rz = THREE.MathUtils.lerp(rz, tz / td, 0.45);
          const fLen = Math.hypot(rx, ry, rz) || 1;
          rx /= fLen; ry /= fLen; rz /= fLen;
        }
      }

      let hitDist = spec.range;
      let hitType: 'none' | 'world' | 'gloo' | 'actor' | 'barrel' | 'vehicle' = 'none';
      let hitGloo: GlooInstance | null = null;
      let hitBarrel: BarrelEntity | null = null;
      let hitVehicle: VehicleEntity | null = null;
      let hitVictim: Combatant | null = null;
      let isHeadshot = false;

      for (const col of this.colliders) {
        const d = intersectRayCollider(aimOrigin.x, aimOrigin.y, aimOrigin.z, rx, ry, rz, hitDist, col);
        if (d !== null && d < hitDist) { hitDist = d; hitType = 'world'; }
      }

      for (const g of this.glooWalls) {
        const d = intersectRayCollider(aimOrigin.x, aimOrigin.y, aimOrigin.z, rx, ry, rz, hitDist, g.collider);
        if (d !== null && d < hitDist) { hitDist = d; hitGloo = g; hitType = 'gloo'; }
      }

      // Check explosive barrels
      for (const b of this.barrels) {
        if (b.exploded) continue;
        const vx = b.x - aimOrigin.x; const vz = b.z - aimOrigin.z;
        const t = vx * rx + (b.y + 0.72 - aimOrigin.y) * ry + vz * rz;
        if (t < 0 || t > hitDist) continue;
        const hx = aimOrigin.x + rx * t; const hy = aimOrigin.y + ry * t; const hz = aimOrigin.z + rz * t;
        if (Math.hypot(hx - b.x, hz - b.z) < 0.72 && hy >= b.y && hy <= b.y + 1.5) {
          hitDist = t; hitBarrel = b; hitType = 'barrel';
        }
      }

      // Check vehicles
      for (const v of this.vehicles) {
        if (v.destroyed) continue;
        const vx = v.x - aimOrigin.x; const vz = v.z - aimOrigin.z;
        const t = vx * rx + (v.y + 1.0 - aimOrigin.y) * ry + vz * rz;
        if (t < 0 || t > hitDist) continue;
        const hx = aimOrigin.x + rx * t; const hy = aimOrigin.y + ry * t; const hz = aimOrigin.z + rz * t;
        if (Math.hypot(hx - v.x, hz - v.z) < 1.95 && hy >= v.y && hy <= v.y + 2.15) {
          hitDist = t; hitVehicle = v; hitType = 'vehicle';
        }
      }

      // Check combatants
      for (const c of this.combatants) {
        if (!c.alive || c.id === shooter.id || c.vehicleId) continue;
        const vx = c.x - aimOrigin.x; const vz = c.z - aimOrigin.z;
        const t = vx * rx + (c.y + 1.0 - aimOrigin.y) * ry + vz * rz;
        if (t < 0 || t > hitDist) continue;
        const hx = aimOrigin.x + rx * t; const hy = aimOrigin.y + ry * t; const hz = aimOrigin.z + rz * t;
        const headY = c.crouching ? c.y + 1.24 : c.y + 1.68;
        if (Math.hypot(hx - c.x, hy - headY, hz - c.z) <= 0.35) {
          hitDist = t; hitVictim = c; isHeadshot = true; hitType = 'actor';
        } else if (Math.hypot(hx - c.x, hz - c.z) <= (c.isPlayer ? 0.52 : 0.62) && hy >= c.y + 0.05 && hy <= (c.crouching ? c.y + 1.15 : c.y + 1.52)) {
          hitDist = t; hitVictim = c; isHeadshot = false; hitType = 'actor';
        }
      }

      _v2.set(aimOrigin.x + rx * hitDist, aimOrigin.y + ry * hitDist, aimOrigin.z + rz * hitDist);
      this.spawnTracer(_v1, _v2, spec.tracerColor);

      if (hitType === 'gloo' && hitGloo) {
        hitGloo.hp -= spec.damage;
        this.spawnBurst(_v2.x, _v2.y, _v2.z, 0x7dd3fc, 4, 5.5);
        if (hitGloo.hp <= 0) this.destroyGlooWall(hitGloo);
      } else if (hitType === 'barrel' && hitBarrel) {
        hitBarrel.hp -= spec.damage;
        this.spawnBurst(_v2.x, _v2.y, _v2.z, 0xfbbf24, 5, 5);
        if (hitBarrel.hp <= 0) {
          hitBarrel.exploded = true;
          hitBarrel.mesh.visible = false;
          this.triggerExplosion(hitBarrel.x, hitBarrel.y, hitBarrel.z, 10.5, 115, shooter.id, 'Barrel');
        }
      } else if (hitType === 'vehicle' && hitVehicle) {
        this.spawnBurst(_v2.x, _v2.y, _v2.z, 0xfde047, 4, 5);
        this.damageVehicle(hitVehicle, spec.damage * (shooter.isPlayer ? 1 : 0.28), shooter);
      } else if (hitType === 'world') {
        this.spawnBurst(_v2.x, _v2.y, _v2.z, 0xd8c39e, 3, 3.2);
      } else if (hitType === 'actor' && hitVictim) {
        const baseDmg = shooter.isPlayer ? spec.damage : spec.damage * 0.28;
        const dmg = baseDmg * (isHeadshot ? spec.headshotMult : 1);
        this.applyDamage(hitVictim, shooter, dmg, isHeadshot, spec.shortName);
        this.spawnBurst(_v2.x, _v2.y, _v2.z, isHeadshot ? 0xfbbf24 : 0xef4444, isHeadshot ? 6 : 3, 4.8);
      }
    }

    if (shooter.isPlayer) {
      this.sound.playShot(wid, 0.25);
      this.recoilPitch += spec.recoilKick * (isAds ? 0.62 : 1.0);
      this.screenShake = Math.max(this.screenShake, wid === 'awm' || wid === 'm1887' ? 0.19 : 0.048);
      this.muzzleLight.position.copy(_v1);
      this.muzzleLight.intensity = 6.5;
      this.muzzleLightTimer = 0.045;
    } else {
      const d = Math.hypot(shooter.x - this.player.x, shooter.z - this.player.z);
      if (d < 78) this.sound.playShot(wid, Math.max(0.03, 0.18 * (1 - d / 78)));
    }

    if (shooter.ammo[wid] <= 0 && shooter.reserve[wid] > 0) this.startReload(shooter);
  }

  private destroyGlooWall(g: GlooInstance): void {
    this.spawnBurst(g.collider.x, g.collider.bottomY + 1.2, g.collider.z, 0xbae6fd, 14, 7.5);
    this.scene.remove(g.mesh);
    const idx = this.glooWalls.indexOf(g);
    if (idx !== -1) this.glooWalls.splice(idx, 1);
  }

  private applyDamage(victim: Combatant, attacker: Combatant | null, amount: number, headshot: boolean, weaponLabel: string): void {
    if (!victim.alive) return;
    let remaining = amount;
    let armorHit = false;
    if (victim.ep > 0 && !headshot) {
      const absorb = Math.min(victim.ep, remaining * (0.28 + victim.armorLevel * 0.1));
      victim.ep = Math.max(0, victim.ep - absorb);
      remaining -= absorb * 0.72;
      armorHit = absorb > 2;
    }
    victim.hp = Math.max(0, victim.hp - remaining);
    victim.hitFlashTimer = 0.09;

    if (attacker?.isPlayer) {
      this.damageDealt += remaining;
      this.hitMarkerTimer = 0.16;
      this.hitMarkerHeadshot = headshot;
      this.sound.playHit(headshot);
      this.addDamagePopup(victim.x, victim.y + (headshot ? 2.1 : 1.5), victim.z, remaining, headshot, armorHit);
    }
    if (victim.isPlayer) {
      this.damageFlash = Math.min(0.85, this.damageFlash + 0.38);
      this.screenShake = Math.max(this.screenShake, 0.14);
      this.sound.playHurt();
    }
    if (victim.hp <= 0) this.eliminateCombatant(victim, attacker, headshot, weaponLabel);
  }

  private eliminateCombatant(victim: Combatant, attacker: Combatant | null, headshot: boolean, weaponLabel: string): void {
    if (!victim.alive) return;
    victim.alive = false;
    victim.rig.root.visible = false;
    if (victim.vehicleId) {
      const v = this.vehicles.find((veh) => veh.id === victim.vehicleId);
      if (v) v.driverId = null;
      victim.vehicleId = null;
    }

    const aliveCount = this.combatants.filter((c) => c.alive).length;
    this.spawnLootAt('medkit', victim.x - 0.8, victim.z);
    this.spawnLootAt('ammo', victim.x + 0.8, victim.z);
    if (Math.random() > 0.45) this.spawnLootAt(Math.random() > 0.5 ? 'gloo' : 'grenade', victim.x, victim.z + 0.8);
    this.spawnBurst(victim.x, victim.y + 1.0, victim.z, 0xf97316, 10, 6);

    this.killFeed.unshift({
      id: this.killSeq++,
      killer: attacker ? attacker.name : 'Safe Zone',
      victim: victim.name,
      weapon: weaponLabel,
      headshot,
      isPlayer: Boolean(victim.isPlayer || attacker?.isPlayer),
      timestamp: this.elapsedTime,
    });
    if (this.killFeed.length > 4) this.killFeed.pop();

    if (attacker?.isPlayer) {
      this.kills += 1;
      if (headshot) this.headshots += 1;
      this.sound.playElimination();
      this.showToast(headshot ? `Headshot · ${victim.name}` : `Eliminated ${victim.name}`);
    }

    if (victim.isPlayer) {
      this.rank = aliveCount + 1;
      this.phase = 'eliminated';
      this.sound.stopEngine();
      this.releasePointerLock();
      const result = { won: false, rank: this.rank, kills: this.kills, headshots: this.headshots, damage: this.damageDealt };
      recordMatchResult(result);
      this.onMatchFinished(result);
      this.emitHud();
    } else if (aliveCount === 1 && this.player.alive && this.phase === 'playing') {
      this.rank = 1;
      this.phase = 'victory';
      this.sound.stopEngine();
      this.sound.playVictory();
      this.releasePointerLock();
      const result = { won: true, rank: 1, kills: this.kills, headshots: this.headshots, damage: this.damageDealt };
      recordMatchResult(result);
      this.onMatchFinished(result);
      this.emitHud();
    }
  }

  private moveWithCollision(c: Combatant, dx: number, dz: number, rad = 0.48): void {
    let nx = c.x + dx;
    let nz = c.z + dz;
    const dist = Math.hypot(nx, nz);
    if (dist > ISLAND_RADIUS - 4) {
      const s = (ISLAND_RADIUS - 4) / dist;
      nx *= s; nz *= s;
    }
    for (const col of this.colliders) {
      const res = resolveCircleCollider(nx, nz, c.y, rad, col);
      nx = res.x; nz = res.z;
    }
    for (const g of this.glooWalls) {
      const res = resolveCircleCollider(nx, nz, c.y, rad, g.collider);
      nx = res.x; nz = res.z;
    }
    c.x = nx; c.z = nz;
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (!p.alive) return;

    if (this.touch.lookDeltaX !== 0 || this.touch.lookDeltaY !== 0) {
      const sens = 0.0046 * this.settings.sensitivity;
      this.camYaw -= this.touch.lookDeltaX * sens;
      this.camPitch = Math.max(-0.82, Math.min(0.66, this.camPitch - this.touch.lookDeltaY * sens));
      this.touch.lookDeltaX = 0;
      this.touch.lookDeltaY = 0;
    }

    // Driving mode!
    if (p.vehicleId) {
      const v = this.vehicles.find((veh) => veh.id === p.vehicleId);
      if (v && !v.destroyed) {
        this.updateDrivenVehicle(v, dt);
        p.x = v.x; p.y = v.y; p.z = v.z; p.yaw = v.yaw;
        this.nearbyVehicle = null;
        this.nearbyWeaponLoot = null;
        // Heal timer can finish while seated
        if (p.healing) {
          p.healTimer -= dt;
          if (p.healTimer <= 0) {
            p.healing = false; p.medkits = Math.max(0, p.medkits - 1);
            p.hp = Math.min(p.maxHp, p.hp + 95);
            this.sound.playHealComplete(); this.showToast('Health restored');
          }
        }
        return;
      }
      p.vehicleId = null;
      p.rig.root.visible = true;
      p.rig.weaponMount.visible = true;
      p.rig.contactShadow.visible = true;
    }
    this.sound.stopEngine();

    let inX = this.touch.moveX;
    let inY = this.touch.moveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inY -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    const len = Math.hypot(inX, inY);
    if (len > 1) { inX /= len; inY /= len; }
    if (len > 0.14 && this.activeEmote) this.cancelEmote();

    const isAds = this.wantAds || this.mouseAds;
    const sprinting = (this.keys.has('ShiftLeft') || this.touch.sprintLock || (this.touch.moveY > 0.8 && !isAds)) && len > 0.25 && !p.crouching && !isAds;
    p.sprinting = sprinting;

    let speed = 8.8;
    if (this.phase === 'drop') speed = 22.0;
    else if (p.healing) speed = 3.2;
    else if (p.crouching) speed = 4.6;
    else if (isAds) speed = 5.5;
    else if (sprinting) speed = 12.2;

    const onBridge = bridgeHeightAt(p.x, p.z) !== null;
    const wading = !onBridge && isInRiver(p.x, p.z);
    if (wading) speed *= 0.62;

    _fwd.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    _right.set(-Math.cos(this.camYaw), 0, Math.sin(this.camYaw));
    this.moveWithCollision(p, (_fwd.x * inY + _right.x * inX) * speed * dt, (_fwd.z * inY + _right.z * inX) * speed * dt);

    const rawSurfaceY = surfaceHeightAt(p.x, p.z);
    const groundY = !onBridge && isInRiver(p.x, p.z) ? Math.max(WATER_LEVEL - 0.92, rawSurfaceY) : rawSurfaceY;
    if (this.phase === 'drop') {
      p.y -= (this.fastDive ? 20 : 8.5) * dt;
      p.yaw = this.camYaw;
      if (p.y <= groundY + 0.1) {
        p.y = groundY; p.vy = 0; p.onGround = true;
        p.rig.parachuteGroup.visible = false; p.rig.contactShadow.visible = true;
        this.phase = 'playing';
        this.camPitch = -0.1;
        this.showToast('Loot guns, cross bridges & grab a car!');
      }
      this.updateOperatorAnimation(p, dt, len);
      return;
    }

    p.vy -= 21 * dt;
    p.y += p.vy * dt;
    if (p.y <= groundY) { p.y = groundY; p.vy = 0; p.onGround = true; }
    if (p.onGround && len > 0.2) {
      if (wading && Math.random() < dt * 8) {
        this.spawnBurst(p.x, WATER_LEVEL + 0.08, p.z, 0xc9f2ff, 1, 2.5, 2);
      } else if (!wading) {
        this.sound.playFootstep(sprinting);
      }
    }
    p.yaw = this.camYaw;

    const wid = this.getActiveWeapon(p);
    if (p.reloading) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        const spec = WEAPONS[wid];
        const taken = Math.min(spec.magSize - p.ammo[wid], p.reserve[wid]);
        p.ammo[wid] += taken; p.reserve[wid] -= taken; p.reloading = false;
      }
    }
    if (p.healing) {
      p.healTimer -= dt;
      if (p.healTimer <= 0) {
        p.healing = false; p.medkits = Math.max(0, p.medkits - 1);
        p.hp = Math.min(p.maxHp, p.hp + 95);
        this.sound.playHealComplete(); this.showToast('Health restored');
      }
    }
    if (p.fireCooldown > 0) p.fireCooldown -= dt;

    if (this.mouseFire || this.touch.firing) {
      this.camera.getWorldDirection(_v3);
      this.fireWeapon(p, this.camera.position, _v3);
    }

    // Check nearby loot (auto-pickup supplies + empty slot guns; prompt for swapping guns!)
    let bestGun: LootItem | null = null;
    let bestGunD = 3.2;
    for (const item of this.lootItems) {
      if (!item.active) continue;
      const d = Math.hypot(p.x - item.x, p.z - item.z);
      if (d < 2.25 && Math.abs(p.y - item.y) < 2.5) {
        if (isWeaponLoot(item.type)) {
          if (p.slots.includes(item.type) || p.slots.includes(null)) {
            this.equipLootWeapon(p, item);
          } else if (d < bestGunD) {
            bestGunD = d; bestGun = item;
          }
        } else {
          this.collectSupplyLoot(p, item);
        }
      } else if (isWeaponLoot(item.type) && d < bestGunD && Math.abs(p.y - item.y) < 2.5) {
        bestGunD = d; bestGun = item;
      }
    }
    this.nearbyWeaponLoot = bestGun;

    // Check nearby vehicle for Drive prompt
    let bestVeh: VehicleEntity | null = null;
    let bestVehD = 5.4;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(p.x - v.x, p.z - v.z);
      if (d < bestVehD) { bestVehD = d; bestVeh = v; }
    }
    this.nearbyVehicle = bestVeh;

    // Open landed airdrop
    if (this.airdrop && this.airdrop.landed && !this.airdrop.opened) {
      if (Math.hypot(p.x - this.airdrop.x, p.z - this.airdrop.z) < 3.5) {
        this.airdrop.opened = true;
        const beacon = this.airdrop.mesh.getObjectByName('beacon');
        if (beacon) beacon.visible = false;
        p.reserve.awm += 12; p.reserve.ak47 += 60;
        if (!p.slots.includes('awm')) { p.slots[2] = 'awm'; p.ammo.awm = WEAPONS.awm.magSize; }
        p.ep = p.maxEp; p.armorLevel = 3;
        p.medkits += 2; p.glooWalls += 3; p.grenades += 2;
        this.sound.playHealComplete();
        this.showToast('Airdrop · AWM & Lv.3 Vest');
      }
    }

    this.updateOperatorAnimation(p, dt, len);
  }

  private updateDrivenVehicle(v: VehicleEntity, dt: number): void {
    const spec = VEHICLE_SPECS[v.type];
    let throttle = this.touch.throttle;
    let steer = this.touch.steer;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;
    throttle = Math.max(-1, Math.min(1, throttle));
    steer = Math.max(-1, Math.min(1, steer));

    const boosting = (this.keys.has('ShiftLeft') || this.touch.boost) && throttle > 0.1;
    const maxSpd = spec.maxSpeed * (boosting ? 1.38 : 1.0);
    const accel = spec.accel * (boosting ? 1.55 : 1.0);

    if (throttle > 0.05) {
      v.speed = Math.min(maxSpd, v.speed + throttle * accel * dt);
    } else if (throttle < -0.05) {
      v.speed = Math.max(-spec.reverseSpeed, v.speed + throttle * accel * 1.15 * dt);
    } else {
      v.speed = THREE.MathUtils.damp(v.speed, 0, 2.2, dt);
    }

    const speedFactor = Math.min(1, Math.abs(v.speed) / 7);
    const revSign = v.speed >= -0.1 ? 1 : -1;
    v.yaw -= steer * spec.turnRate * speedFactor * revSign * dt;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, -steer * 0.45, 10, dt);

    let nx = v.x + Math.sin(v.yaw) * v.speed * dt;
    let nz = v.z + Math.cos(v.yaw) * v.speed * dt;
    const dist = Math.hypot(nx, nz);
    if (dist > ISLAND_RADIUS - 6) {
      const s = (ISLAND_RADIUS - 6) / dist;
      nx *= s; nz *= s; v.speed *= 0.5;
    }

    // Collide vehicle against solid buildings & rocks
    for (const col of this.colliders) {
      const res = resolveCircleCollider(nx, nz, v.y, 1.85, col);
      if (res.hit) {
        nx = res.x; nz = res.z;
        if (Math.abs(v.speed) > 9) {
          this.spawnBurst(nx, v.y + 1, nz, 0xfbbf24, 5, 6);
          this.screenShake = Math.max(this.screenShake, 0.16);
        }
        v.speed *= 0.35;
      }
    }

    v.x = nx; v.z = nz;
    const vehOnBridge = bridgeHeightAt(v.x, v.z) !== null;
    const vehInRiver = !vehOnBridge && isInRiver(v.x, v.z);
    if (vehInRiver) {
      v.speed *= Math.max(0.3, 1 - dt * 1.4);
      if (Math.abs(v.speed) > 2 && Math.random() < dt * 14) {
        this.spawnBurst(v.x, WATER_LEVEL + 0.15, v.z, 0xd8f3ff, 2, 3.2, 2);
      }
    }
    v.y = vehInRiver ? Math.max(WATER_LEVEL - 0.5, surfaceHeightAt(v.x, v.z)) : surfaceHeightAt(v.x, v.z);

    // Roadkill / Ramming enemy bots!
    if (Math.abs(v.speed) > 8) {
      for (const c of this.combatants) {
        if (!c.alive || c.isPlayer || c.vehicleId) continue;
        if (Math.hypot(c.x - v.x, c.z - v.z) < 2.6) {
          const hitDmg = 65 + Math.abs(v.speed) * 4.2;
          this.applyDamage(c, this.player, hitDmg, false, v.name);
          this.spawnBurst(c.x, c.y + 1, c.z, 0xef4444, 10, 7);
          this.screenShake = Math.max(this.screenShake, 0.25);
          // Knock bot away
          c.x += Math.sin(v.yaw) * 2.5;
          c.z += Math.cos(v.yaw) * 2.5;
        }
      }
      // Smash explosive barrels on impact!
      for (const b of this.barrels) {
        if (b.exploded) continue;
        if (Math.hypot(b.x - v.x, b.z - v.z) < 2.4) {
          b.exploded = true; b.mesh.visible = false;
          this.triggerExplosion(b.x, b.y, b.z, 10.5, 115, this.player.id, 'Barrel');
        }
      }
    }

    // Tire dust puffs
    if (Math.abs(v.speed) > 10 && Math.random() < dt * 14) {
      this.spawnBurst(v.x - Math.sin(v.yaw) * 2, v.y + 0.25, v.z - Math.cos(v.yaw) * 2, boosting ? 0xfbbf24 : 0xd6c39c, 1, 2.2, 2);
    }

    // Follow camera smoothly behind car yaw while driving forward
    if (!this.isDraggingLook && !this.isPointerLocked && Math.abs(v.speed) > 2) {
      const diff = Math.atan2(Math.sin(v.yaw - this.camYaw), Math.cos(v.yaw - this.camYaw));
      this.camYaw += diff * Math.min(1, dt * 4.5);
    }

    // Update sound engine
    this.sound.updateEngine(true, Math.abs(v.speed) / spec.maxSpeed, boosting);
  }

  private collectSupplyLoot(p: Combatant, item: LootItem): void {
    item.active = false;
    item.mesh.visible = false;
    if (p.isPlayer) this.sound.playPickup();

    if (item.type === 'medkit') {
      p.medkits += 1; if (p.isPlayer) this.showToast('+1 Medkit');
    } else if (item.type === 'ammo') {
      ALL_WEAPONS.forEach((w) => { p.reserve[w] += w === 'awm' ? 5 : w === 'm1887' ? 6 : 30; });
      if (p.isPlayer) this.showToast('+Ammo Pack');
    } else if (item.type === 'armor2') {
      p.armorLevel = Math.max(p.armorLevel, 2); p.ep = Math.min(p.maxEp, p.ep + 70);
      if (p.isPlayer) this.showToast('Lv.2 Armor Vest');
    } else if (item.type === 'armor3') {
      p.armorLevel = 3; p.ep = Math.min(p.maxEp, p.ep + 120);
      if (p.isPlayer) this.showToast('Lv.3 Armor Vest');
    } else if (item.type === 'gloo') {
      p.glooWalls += 2; if (p.isPlayer) this.showToast('+2 Gloo Walls');
    } else if (item.type === 'grenade') {
      p.grenades += 2; if (p.isPlayer) this.showToast('+2 Grenades');
    }
  }

  private updateVehicles(dt: number): void {
    for (const v of this.vehicles) {
      if (!v.driverId && Math.abs(v.speed) > 0.1) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 3.0, dt);
        v.x += Math.sin(v.yaw) * v.speed * dt;
        v.z += Math.cos(v.yaw) * v.speed * dt;
        v.y = Math.max(WATER_LEVEL - 0.5, surfaceHeightAt(v.x, v.z));
      }

      // Compute terrain / bridge slope normal so cars hug hills and arched bridges realistically
      const fx = Math.sin(v.yaw); const fz = Math.cos(v.yaw);
      const rx = Math.cos(v.yaw); const rz = -Math.sin(v.yaw);
      const hF = surfaceHeightAt(v.x + fx * 1.8, v.z + fz * 1.8);
      const hB = surfaceHeightAt(v.x - fx * 1.8, v.z - fz * 1.8);
      const hR = surfaceHeightAt(v.x + rx * 1.1, v.z + rz * 1.1);
      const hL = surfaceHeightAt(v.x - rx * 1.1, v.z - rz * 1.1);
      const pitchSlope = Math.atan2(hB - hF, 3.6);
      const rollSlope = Math.atan2(hR - hL, 2.2);

      v.rig.root.position.set(v.x, v.y, v.z);
      v.rig.root.rotation.order = 'YXZ';
      v.rig.root.rotation.y = v.yaw;
      v.rig.root.rotation.x = THREE.MathUtils.damp(v.rig.root.rotation.x, pitchSlope, 10, dt);
      v.rig.root.rotation.z = THREE.MathUtils.damp(v.rig.root.rotation.z, rollSlope, 10, dt);

      const wheelSpin = v.speed * dt * 2.1;
      v.rig.wheels.forEach((w) => { w.rotation.x += wheelSpin; });
      v.rig.frontSteerPivots.forEach((pv) => { pv.rotation.y = v.steerAngle; });
      v.rig.steeringWheel.rotation.z = v.steerAngle * 2.5;

      // Seat active driver visibly right inside the cabin on driverSeat anchor
      if (v.driverId) {
        const driver = this.combatants.find((c) => c.id === v.driverId);
        if (driver && driver.alive) {
          v.rig.root.updateMatrixWorld(true);
          v.rig.driverSeat.getWorldPosition(_v3);
          driver.rig.root.position.copy(_v3);
          driver.rig.root.rotation.order = 'YXZ';
          driver.rig.root.rotation.y = v.yaw;
          driver.rig.root.rotation.x = v.rig.root.rotation.x * 0.6;
          driver.rig.root.rotation.z = v.rig.root.rotation.z * 0.6;
          this.updateOperatorAnimation(driver, dt, 0, true, v.steerAngle);
        }
      }

      // Smoke when heavily damaged
      if (!v.destroyed && v.hp < v.maxHp * 0.45) {
        v.smokeTimer -= dt;
        if (v.smokeTimer <= 0) {
          v.smokeTimer = 0.14;
          this.spawnBurst(v.x + fx * 1.3, v.y + 1.4, v.z + fz * 1.3, 0x4b5563, 1, 2.0, -2.5);
        }
      }
    }
  }

  private hasLineOfSight(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.5) return true;
    const rx = dx / dist;
    const ry = dy / dist;
    const rz = dz / dist;
    for (const col of this.colliders) {
      const hit = intersectRayCollider(x1, y1, z1, rx, ry, rz, dist - 0.6, col);
      if (hit !== null) return false;
    }
    return true;
  }

  private updateGrenades(dt: number): void {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= 18 * dt;
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      const gy = groundHeightAt(g.x, g.z) + 0.22;
      if (g.y < gy) {
        g.y = gy;
        g.vy = -g.vy * 0.42;
        g.vx *= 0.65; g.vz *= 0.65;
      }
      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += dt * 8;
      if (g.fuse <= 0) {
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
        this.triggerExplosion(g.x, g.y, g.z, 11, 130, g.ownerId, 'Grenade');
      }
    }
  }

  private updateBots(dt: number): void {
    for (const bot of this.combatants) {
      if (bot.isPlayer || !bot.alive) continue;
      const botBridge = bridgeHeightAt(bot.x, bot.z) !== null;
      const rawBotY = surfaceHeightAt(bot.x, bot.z);
      const groundY = !botBridge && isInRiver(bot.x, bot.z) ? Math.max(WATER_LEVEL - 0.92, rawBotY) : rawBotY;
      if (bot.y > groundY + 0.15) {
        bot.y -= 10.5 * dt;
        if (bot.y <= groundY) {
          bot.y = groundY;
          bot.rig.parachuteGroup.visible = false;
          bot.rig.contactShadow.visible = true;
        }
        bot.rig.root.position.set(bot.x, bot.y, bot.z);
        continue;
      }
      bot.y = groundY;
      if (bot.fireCooldown > 0) bot.fireCooldown -= dt;
      if (bot.reloading) {
        bot.reloadTimer -= dt;
        if (bot.reloadTimer <= 0) {
          const w = this.getActiveWeapon(bot);
          bot.ammo[w] = WEAPONS[w].magSize;
          bot.reloading = false;
        }
      }

      let bestTarget: Combatant | null = null;
      let bestDist = 62;
      for (const other of this.combatants) {
        if (!other.alive || other.id === bot.id) continue;
        if (other.y > groundHeightAt(other.x, other.z) + 6) continue;
        const d = Math.hypot(other.x - bot.x, other.z - bot.z);
        if (d < bestDist && this.hasLineOfSight(bot.x, bot.y + 1.45, bot.z, other.x, other.y + 1.25, other.z)) {
          bestDist = d;
          bestTarget = other;
        }
      }

      const distFromZone = Math.hypot(bot.x - this.zoneTargetX, bot.z - this.zoneTargetZ);
      const outsideNext = distFromZone > Math.max(18, this.zoneTargetRadius * 0.85);
      let moveX = 0; let moveZ = 0;

      if (outsideNext) {
        const ang = Math.atan2(this.zoneTargetX - bot.x, this.zoneTargetZ - bot.z);
        moveX = Math.sin(ang) * 6.4; moveZ = Math.cos(ang) * 6.4; bot.yaw = ang;
      } else if (bestTarget && bestDist < 58) {
        const ang = Math.atan2(bestTarget.x - bot.x, bestTarget.z - bot.z);
        bot.yaw = ang;
        bot.aiStrafeTimer -= dt;
        if (bot.aiStrafeTimer <= 0) {
          bot.aiStrafeDir = -bot.aiStrafeDir; bot.aiStrafeTimer = 1.4 + Math.random() * 1.6;
        }
        const sa = ang + (Math.PI / 2) * bot.aiStrafeDir;
        moveX = Math.sin(sa) * 3.5; moveZ = Math.cos(sa) * 3.5;
        if (bestDist > 28) { moveX += Math.sin(ang) * 2.4; moveZ += Math.cos(ang) * 2.4; }

        if (bot.hp < 85 && bot.glooWalls > 0 && Math.random() < dt * 0.28) {
          bot.glooWalls -= 1;
          this.deployGlooWall(bot.x + Math.sin(ang) * 2.6, bot.y, bot.z + Math.cos(ang) * 2.6, ang);
        }

        // Calm tactical burst cadence (pause 1.3–2.6s between short bursts instead of nonstop gunfire)
        bot.aiBurstTimer -= dt;
        if (bot.aiBurstTimer <= -0.45) {
          bot.aiBurstTimer = 1.35 + Math.random() * 1.3;
        } else if (bot.aiBurstTimer < 0 && bot.fireCooldown <= 0 && !bot.reloading && bestDist < 54) {
          bot.fireCooldown = Math.max(bot.fireCooldown, 0.22);
          _v1.set(bot.x, bot.y + 1.38, bot.z);
          const ax = bestTarget.x - bot.x; const ay = bestTarget.y + 1.1 - _v1.y; const az = bestTarget.z - bot.z;
          const d = Math.hypot(ax, ay, az) || 1;
          _v2.set(ax / d, ay / d, az / d);
          this.fireWeapon(bot, _v1, _v2);
        }
      } else {
        bot.aiDecisionTimer -= dt;
        if (bot.aiDecisionTimer <= 0) {
          bot.aiDecisionTimer = 4.0 + Math.random() * 4.5;
          const rAng = Math.random() * Math.PI * 2;
          const rDist = Math.random() * Math.max(24, this.zoneRadius * 0.72);
          bot.aiGoalX = this.zoneCenterX + Math.cos(rAng) * rDist;
          bot.aiGoalZ = this.zoneCenterZ + Math.sin(rAng) * rDist;
        }
        const dx = bot.aiGoalX - bot.x; const dz = bot.aiGoalZ - bot.z;
        const d = Math.hypot(dx, dz);
        if (d > 2) {
          const ang = Math.atan2(dx, dz); bot.yaw = ang;
          moveX = Math.sin(ang) * 5.6; moveZ = Math.cos(ang) * 5.6;
        }
      }

      if (bot.hp < 70 && bot.medkits > 0 && Math.random() < dt * 0.2) {
        bot.medkits -= 1; bot.hp = Math.min(bot.maxHp, bot.hp + 70);
      }
      this.moveWithCollision(bot, moveX * dt, moveZ * dt);
      this.updateOperatorAnimation(bot, dt, Math.min(1, Math.hypot(moveX, moveZ) / 7));
    }
  }

  private updateOperatorAnimation(c: Combatant, dt: number, moveAmt: number, seatedInCar = false, steerAmt = 0): void {
    if (!seatedInCar) {
      c.rig.root.position.set(c.x, c.y, c.z);
      c.rig.root.rotation.order = 'YXZ';
      c.rig.root.rotation.x = 0;
      c.rig.root.rotation.z = 0;
      c.rig.root.rotation.y = c.yaw;
    }

    const flinch = c.hitFlashTimer > 0 ? Math.min(1, c.hitFlashTimer / 0.09) : 0;
    if (c.hitFlashTimer > 0) {
      c.hitFlashTimer -= dt;
      c.rig.hitFlashMats.forEach((m) => m.emissive.setHex(0xffffff));
    } else {
      c.rig.hitFlashMats.forEach((m) => m.emissive.setHex(0x000000));
    }

    const seed = c.rig.root.id * 1.37;
    const t = this.elapsedTime;
    const breath = Math.sin(t * (c.sprinting ? 4.8 : 2.15) + seed);
    const inAirChute = !seatedInCar && c.rig.parachuteGroup.visible;

    let bodyY = 0;
    let bodySpinY = 0;
    let torsoPitch = 0.02 + breath * 0.012;
    let torsoYaw = 0;
    let torsoRoll = 0;
    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0;
    let rKneeX = 0;
    let lArmX = -Math.PI / 2 + 0.42;
    let lArmZ = -0.34;
    let rArmX = -Math.PI / 2 + 0.28;
    let rArmZ = 0.0;
    let lElbowX = -0.52;
    let rElbowX = -0.25;
    let headPitch = breath * 0.018;
    let headYaw = 0;
    let headRoll = 0;

    const isEmoting = c.isPlayer && this.activeEmote !== null && !seatedInCar && !inAirChute;
    if (isEmoting && this.activeEmote) {
      this.emoteTimer += dt;
      this.emoteVfxTimer -= dt;
      const eTime = this.emoteTimer;
      const prog = Math.min(1, eTime / Math.max(0.1, this.emoteDuration));
      const em = this.activeEmote;

      if (em === 'point') {
        // Iconic Commander Pose (matches Stella image: left arm raised pointing, right hand on hip!)
        const s = Math.sin(eTime * 2.2);
        bodyY = 0.0;
        torsoYaw = -0.18;
        torsoRoll = -0.05;
        torsoPitch = -0.04;
        lHipX = -0.08;
        rHipX = 0.1;
        lKneeX = 0.1;
        rKneeX = 0.04;
        // Character LEFT arm (+X) raised pointing sharply forward/outward
        lArmX = -1.42 + s * 0.06;
        lArmZ = 0.55;
        lElbowX = -0.12;
        // Character RIGHT arm (-X) hand resting confidently on hip
        rArmX = -0.36;
        rArmZ = -0.68;
        rElbowX = -1.18;
        headYaw = 0.16;
        headPitch = -0.06;
        headRoll = 0.06;
      } else if (em === 'wave') {
        // Cheerful raised right-hand wave!
        const w = Math.sin(eTime * 11.5);
        bodyY = Math.abs(Math.sin(eTime * 3.8)) * 0.025;
        torsoYaw = 0.08 * Math.sin(eTime * 2.5);
        torsoRoll = 0.06 * Math.sin(eTime * 2.5);
        lArmX = -0.08;
        lArmZ = 0.18;
        lElbowX = -0.25;
        rArmX = -2.35;
        rArmZ = -0.58 + w * 0.34;
        rElbowX = -0.45 + w * 0.22;
        headRoll = 0.12 * Math.sin(eTime * 2.5);
        headPitch = -0.05;
      } else if (em === 'dance') {
        // Energetic Shuffle Dance with bouncing knees, arm pumps & torso twist!
        const beat = eTime * 9.6;
        const b = Math.sin(beat);
        const bc = Math.cos(beat);
        bodyY = Math.abs(b) * 0.095 - 0.03;
        torsoYaw = b * 0.34;
        torsoRoll = bc * 0.14;
        torsoPitch = 0.08 + Math.abs(bc) * 0.08;
        lHipX = Math.max(0, b) * -0.58 + 0.08;
        rHipX = Math.max(0, -b) * -0.58 + 0.08;
        lKneeX = Math.max(0, b) * 0.72 + 0.18;
        rKneeX = Math.max(0, -b) * 0.72 + 0.18;
        lArmX = -1.15 - bc * 0.75;
        rArmX = -1.15 + bc * 0.75;
        lArmZ = 0.42 + b * 0.22;
        rArmZ = -0.42 + b * 0.22;
        lElbowX = -0.95;
        rElbowX = -0.95;
        headYaw = -b * 0.22;
        headRoll = -bc * 0.12;
        if (this.emoteVfxTimer <= 0) {
          this.emoteVfxTimer = 0.45;
          this.spawnEmoteVfx(c.x, c.y + 1.45, c.z, 'star', 3);
        }
      } else if (em === 'salute') {
        // Crisp Victory Salute
        bodyY = 0;
        torsoPitch = -0.05;
        lHipX = 0;
        rHipX = 0;
        lKneeX = 0.02;
        rKneeX = 0.02;
        lArmX = -0.06;
        lArmZ = 0.14;
        lElbowX = -0.22;
        rArmX = -1.95;
        rArmZ = -0.42;
        rElbowX = -1.48;
        headPitch = -0.08;
      } else if (em === 'backflip') {
        // Acrobatic Star Spin Jump (360° air twist + heroic crouch landing!)
        const jumpArc = Math.sin(prog * Math.PI);
        bodyY = jumpArc * 1.15;
        bodySpinY = prog * Math.PI * 2;
        if (prog < 0.8) {
          torsoPitch = 0.22;
          lHipX = -0.45;
          rHipX = -0.15;
          lKneeX = 0.95;
          rKneeX = 0.75;
          lArmX = -2.2;
          rArmX = -2.2;
          lArmZ = 0.65;
          rArmZ = -0.65;
          lElbowX = -0.35;
          rElbowX = -0.35;
        } else {
          // Heroic knee bend landing
          const land = (prog - 0.8) / 0.2;
          bodyY = Math.sin(land * Math.PI) * -0.18;
          torsoPitch = 0.28;
          lHipX = -0.58;
          rHipX = -0.45;
          lKneeX = 0.88;
          rKneeX = 0.78;
          lArmX = -0.4;
          rArmX = -0.4;
          lArmZ = 0.45;
          rArmZ = -0.45;
        }
        if (this.emoteVfxTimer <= 0) {
          this.emoteVfxTimer = 0.2;
          this.spawnEmoteVfx(c.x, c.y + 1.0 + bodyY * 0.6, c.z, 'star', 4);
        }
      } else if (em === 'heart') {
        // Arms curved overhead forming giant heart + gentle warm sway + rising heart particles!
        const sw = Math.sin(eTime * 3.1);
        bodyY = Math.abs(sw) * 0.03;
        torsoRoll = sw * 0.07;
        torsoPitch = -0.06;
        lArmX = -2.62;
        rArmX = -2.62;
        lArmZ = 0.56;
        rArmZ = -0.56;
        lElbowX = -0.92;
        rElbowX = -0.92;
        headPitch = -0.08;
        headRoll = -sw * 0.08;
        if (this.emoteVfxTimer <= 0) {
          this.emoteVfxTimer = 0.32;
          this.spawnEmoteVfx(c.x, c.y + 1.78, c.z, 'heart', 3);
        }
      }

      if (this.emoteTimer >= this.emoteDuration) {
        this.cancelEmote();
      }
    } else if (seatedInCar) {
      // Natural seated driver pose — hips bent forward, knees folded down, both hands gripping wheel
      bodyY = -0.44;
      torsoPitch = -0.06 + breath * 0.008;
      torsoYaw = steerAmt * 0.14;
      lHipX = -1.42;
      rHipX = -1.42;
      lKneeX = 1.48;
      rKneeX = 1.48;
      lArmX = -1.16 - steerAmt * 0.18;
      rArmX = -1.16 + steerAmt * 0.18;
      lArmZ = 0.18;
      lElbowX = -0.46;
      rElbowX = -0.46;
      headYaw = steerAmt * 0.35;
      headPitch = 0.04;
    } else if (inAirChute) {
      // Dynamic sky-diving hang posture under parachute risers
      const sway = Math.sin(t * 2.2 + seed) * 0.08;
      bodyY = 0.06;
      torsoPitch = 0.14;
      torsoYaw = sway * 0.5;
      lHipX = 0.32 + sway;
      rHipX = 0.2 - sway;
      lKneeX = 0.46;
      rKneeX = 0.56;
      lArmX = -2.25;
      lArmZ = -0.22;
      rArmX = -2.05;
      lElbowX = -0.3;
      rElbowX = -0.35;
      headPitch = -0.18;
    } else if (c.crouching) {
      // Athletic tactical crouch with knees folded backward
      bodyY = -0.27;
      torsoPitch = 0.24 + breath * 0.015;
      if (moveAmt > 0.08 && c.onGround) {
        c.walkCycle += dt * 7.8;
        const s = Math.sin(c.walkCycle);
        const bob = Math.abs(Math.cos(c.walkCycle)) * 0.035;
        bodyY += bob;
        lHipX = -0.56 + s * 0.36;
        rHipX = -0.56 - s * 0.36;
        lKneeX = 0.92 + Math.max(0, -s) * 0.35;
        rKneeX = 0.92 + Math.max(0, s) * 0.35;
        torsoYaw = -s * 0.11;
      } else {
        lHipX = -0.62;
        rHipX = -0.44;
        lKneeX = 1.02;
        rKneeX = 0.84;
      }
      headPitch = -0.16;
    } else if (moveAmt > 0.08 && c.onGround) {
      // Two-joint athletic jog / sprint cycle with knee lift & bounce
      c.walkCycle += dt * (c.sprinting ? 13.8 : 9.4);
      const phase = c.walkCycle;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      const amp = (c.sprinting ? 0.72 : 0.46) * Math.min(1, moveAmt);
      const liftL = Math.max(0, cosP);
      const liftR = Math.max(0, -cosP);

      lHipX = -sinP * amp;
      rHipX = sinP * amp;
      // Knees bend backward (>= 0) more strongly on swing/recovery leg
      lKneeX = 0.12 + (c.sprinting ? 0.78 : 0.48) * liftL + Math.max(0, sinP) * 0.18;
      rKneeX = 0.12 + (c.sprinting ? 0.78 : 0.48) * liftR + Math.max(0, -sinP) * 0.18;

      bodyY = Math.abs(sinP) * (c.sprinting ? 0.068 : 0.036) - (c.sprinting ? 0.025 : 0.01);
      torsoPitch = (c.sprinting ? 0.17 : 0.08) + Math.abs(cosP) * 0.025;
      torsoYaw = sinP * (c.sprinting ? 0.13 : 0.08);
      headPitch = -torsoPitch * 0.72;
      headYaw = -torsoYaw * 0.55;

      const armPump = sinP * (c.sprinting ? 0.11 : 0.06);
      rArmX += armPump * 0.6;
      lArmX -= armPump * 0.5;
      rElbowX -= (c.sprinting ? 0.08 : 0.03);
    } else if (this.phase === 'lobby' && c.isPlayer) {
      // Natural confident hero showcase idle — arms relaxed cleanly along torso/hips (no floating stick A-pose!)
      const sway = Math.sin(t * 1.1) * 0.025;
      bodyY = 0;
      torsoYaw = -0.14 + sway;
      torsoRoll = 0.025 + sway * 0.4;
      lHipX = -0.04;
      rHipX = 0.06;
      lKneeX = 0.06;
      rKneeX = 0.02;
      lArmX = -0.06 + breath * 0.015;
      lArmZ = 0.09;
      lElbowX = -0.34;
      rArmX = -0.16 + breath * 0.015;
      rArmZ = -0.11;
      rElbowX = -0.52;
      headYaw = 0.1 + Math.sin(t * 0.72) * 0.08;
      headPitch = 0.02 + Math.sin(t * 0.48) * 0.02;
    } else {
      // Relaxed athletic combat ready idle
      lHipX = -0.05;
      rHipX = 0.06;
      lKneeX = 0.08;
      rKneeX = 0.06;
      torsoYaw = Math.sin(t * 0.55 + seed) * 0.035;
      headYaw = Math.sin(t * 0.78 + seed) * 0.11;
      headPitch = Math.sin(t * 0.48 + seed) * 0.032;
      rArmX += breath * 0.014;
      lArmX += breath * 0.012;
    }

    // Brief backward recoil kick on hit
    if (flinch > 0) {
      torsoPitch -= flinch * 0.22;
      headPitch -= flinch * 0.15;
    }

    // Crisp weapon firing recoil kick (suppressed during emotes)
    if (!isEmoting) {
      const sinceShot = t - c.lastFireTime;
      const kick = sinceShot < 0.1 ? (1 - sinceShot / 0.1) * 0.16 : 0;
      rArmX += kick;
      rElbowX -= kick * 0.62;
      lArmX += kick * 0.42;
      lElbowX -= kick * 0.38;
    }

    const damp = isEmoting ? 12 : 14;
    c.rig.bodyGroup.position.y = THREE.MathUtils.damp(c.rig.bodyGroup.position.y, bodyY, damp, dt);
    c.rig.bodyGroup.rotation.y = isEmoting && this.activeEmote === 'backflip'
      ? bodySpinY
      : THREE.MathUtils.damp(c.rig.bodyGroup.rotation.y, 0, damp, dt);
    c.rig.torsoGroup.rotation.x = THREE.MathUtils.damp(c.rig.torsoGroup.rotation.x, torsoPitch, damp, dt);
    c.rig.torsoGroup.rotation.y = THREE.MathUtils.damp(c.rig.torsoGroup.rotation.y, torsoYaw, damp, dt);
    c.rig.torsoGroup.rotation.z = THREE.MathUtils.damp(c.rig.torsoGroup.rotation.z, torsoRoll, damp, dt);
    c.rig.torsoGroup.position.y = 0.96 + breath * 0.008;
    c.rig.torsoGroup.scale.y = 1 + breath * 0.014;
    c.rig.torsoGroup.scale.z = 1 + breath * 0.02;

    c.rig.leftLeg.rotation.x = THREE.MathUtils.damp(c.rig.leftLeg.rotation.x, lHipX, damp, dt);
    c.rig.rightLeg.rotation.x = THREE.MathUtils.damp(c.rig.rightLeg.rotation.x, rHipX, damp, dt);
    c.rig.leftKnee.rotation.x = THREE.MathUtils.damp(c.rig.leftKnee.rotation.x, lKneeX, damp, dt);
    c.rig.rightKnee.rotation.x = THREE.MathUtils.damp(c.rig.rightKnee.rotation.x, rKneeX, damp, dt);

    c.rig.headGroup.rotation.x = THREE.MathUtils.damp(c.rig.headGroup.rotation.x, headPitch, 10, dt);
    c.rig.headGroup.rotation.y = THREE.MathUtils.damp(c.rig.headGroup.rotation.y, headYaw, 6, dt);
    c.rig.headGroup.rotation.z = THREE.MathUtils.damp(c.rig.headGroup.rotation.z, headRoll, 10, dt);

    c.rig.rightArm.rotation.x = THREE.MathUtils.damp(c.rig.rightArm.rotation.x, rArmX, 16, dt);
    c.rig.rightArm.rotation.z = THREE.MathUtils.damp(c.rig.rightArm.rotation.z, rArmZ, 16, dt);
    c.rig.rightElbow.rotation.x = THREE.MathUtils.damp(c.rig.rightElbow.rotation.x, rElbowX, 16, dt);
    c.rig.leftArm.rotation.x = THREE.MathUtils.damp(c.rig.leftArm.rotation.x, lArmX, 16, dt);
    c.rig.leftArm.rotation.z = THREE.MathUtils.damp(c.rig.leftArm.rotation.z, lArmZ, 16, dt);
    c.rig.leftElbow.rotation.x = THREE.MathUtils.damp(c.rig.leftElbow.rotation.x, lElbowX, 16, dt);

    // Secondary motion for hair ponytail, pleated skirt, bandana scarf, and dangling belt tails!
    const energy = isEmoting ? 1.2 : Math.min(1.4, moveAmt * (c.sprinting ? 1.4 : 0.85));
    const swayA = Math.sin(t * (3.2 + energy * 5.2) + seed);
    if (c.rig.ponytail) {
      c.rig.ponytail.rotation.z = swayA * (0.06 + energy * 0.14);
      c.rig.ponytail.rotation.x = Math.abs(swayA) * energy * 0.12;
    }
    if (c.rig.skirt) {
      c.rig.skirt.rotation.z = swayA * (0.02 + energy * 0.08);
      c.rig.skirt.rotation.x = moveAmt * 0.08;
    }
    if (c.rig.scarf) {
      c.rig.scarf.rotation.x = swayA * (0.02 + energy * 0.08) + moveAmt * 0.12;
    }
    if (c.rig.beltTail) {
      c.rig.beltTail.rotation.z = swayA * (0.04 + energy * 0.14);
    }

    // Keep player's weapon tucked away cleanly during Lobby showcase, emotes & driving!
    if (c.isPlayer) {
      c.rig.weaponMount.visible = this.phase !== 'lobby' && !isEmoting && !seatedInCar;
    }
  }

  private updateZone(dt: number): void {
    if (this.phase !== 'playing' && this.phase !== 'drop') return;
    const cfg = ZONE_PHASES[Math.min(this.zonePhase, ZONE_PHASES.length - 1)];
    this.zoneTimer -= dt;
    if (!this.zoneShrinking) {
      if (this.zoneTimer <= 0) {
        this.zoneShrinking = true;
        this.zoneStartX = this.zoneCenterX; this.zoneStartZ = this.zoneCenterZ; this.zoneStartRadius = this.zoneRadius;
        this.zoneTimer = cfg.shrink;
        this.showToast('Safe Zone is shrinking');
      }
    } else {
      const t = 1 - Math.max(0, this.zoneTimer / cfg.shrink);
      this.zoneCenterX = THREE.MathUtils.lerp(this.zoneStartX, this.zoneTargetX, t);
      this.zoneCenterZ = THREE.MathUtils.lerp(this.zoneStartZ, this.zoneTargetZ, t);
      this.zoneRadius = THREE.MathUtils.lerp(this.zoneStartRadius, this.zoneTargetRadius, t);
      if (this.zoneTimer <= 0) {
        this.zoneShrinking = false;
        this.zonePhase = Math.min(ZONE_PHASES.length - 1, this.zonePhase + 1);
        const nextCfg = ZONE_PHASES[this.zonePhase];
        this.zoneTargetRadius = nextCfg.radius;
        const sa = Math.random() * Math.PI * 2;
        const sm = Math.max(0, (this.zoneRadius - this.zoneTargetRadius) * 0.45);
        this.zoneTargetX = this.zoneCenterX + Math.cos(sa) * (Math.random() * sm);
        this.zoneTargetZ = this.zoneCenterZ + Math.sin(sa) * (Math.random() * sm);
        this.zoneTimer = nextCfg.wait;
      }
    }
    this.updateZoneVisual();

    const dps = cfg.dps;
    for (const c of this.combatants) {
      if (!c.alive) continue;
      if (Math.hypot(c.x - this.zoneCenterX, c.z - this.zoneCenterZ) > this.zoneRadius) {
        if (c.isPlayer && this.phase === 'drop') continue;
        this.applyDamage(c, null, dps * dt, false, 'Storm');
      }
    }
  }

  private updateZoneVisual(): void {
    this.zoneMesh.position.x = this.zoneCenterX;
    this.zoneMesh.position.z = this.zoneCenterZ;
    const s = Math.max(0.1, this.zoneRadius);
    this.zoneMesh.scale.set(s, 1, s);
  }

  private updateAirdrop(dt: number): void {
    if (this.phase !== 'playing') return;
    if (!this.airdropSpawned && this.survivalSeconds > 18) {
      this.airdropSpawned = true;
      const ax = this.zoneTargetX + (Math.random() - 0.5) * 26;
      const az = this.zoneTargetZ + (Math.random() - 0.5) * 26;
      const ay = groundHeightAt(ax, az) + 64;
      const mesh = createAirdropModel();
      mesh.position.set(ax, ay, az);
      this.scene.add(mesh);
      this.airdrop = { active: true, landed: false, opened: false, x: ax, y: ay, z: az, mesh };
      this.showToast('Airdrop incoming');
    }
    if (this.airdrop && !this.airdrop.landed) {
      const gy = groundHeightAt(this.airdrop.x, this.airdrop.z);
      this.airdrop.y -= 8.5 * dt;
      if (this.airdrop.y <= gy) { this.airdrop.y = gy; this.airdrop.landed = true; }
      this.airdrop.mesh.position.y = this.airdrop.y;
    }
  }

  private updateCamera(dt: number): void {
    const isPortrait = this.camera.aspect < 0.92;
    const portraitFovBoost = isPortrait ? Math.min(18, (0.92 - this.camera.aspect) * 34) : 0;

    const inLobby = this.phase === 'lobby';
    if (this.lobbyKeyLight.visible !== inLobby) {
      this.lobbyKeyLight.visible = inLobby;
      this.lobbyFillLight.visible = inLobby;
      this.lobbyRimLight.visible = inLobby;
      this.lobbyPedestal.visible = inLobby;
      this.sunLight.intensity = inLobby ? 0.55 : 2.15;
      this.hemiLight.intensity = inLobby ? 0.52 : 0.78;
      this.scene.environmentIntensity = inLobby ? 0.56 : 0.88;
      this.renderer.toneMappingExposure = inLobby ? 0.94 : 1.0;
      if (this.bloomPass) {
        this.bloomPass.strength = inLobby ? 0.04 : 0.1;
      }
    }

    if (this.phase === 'lobby' || this.phase === 'victory' || this.phase === 'eliminated') {
      const px = this.player.x; const pz = this.player.z; const py = this.player.y;
      if (this.phase === 'lobby') {
        this.lobbyPedestal.position.set(px, py - 0.02, pz);
        // Hero full-body 360° inspectable showcase framing (head-to-boots crisp on vertical mobile screens!)
        if (!this.isDraggingLobby) {
          this.lobbyAngle += dt * 0.22;
        }
        const showcaseYaw = this.player.yaw + this.lobbyYawOffset + Math.sin(this.lobbyAngle) * 0.14;
        const dist = isPortrait ? 3.55 : 2.95;
        const camX = px + Math.sin(showcaseYaw) * dist;
        const camZ = pz + Math.cos(showcaseYaw) * dist;
        this.camera.position.set(camX, py + (isPortrait ? 1.2 : 1.24), camZ);
        this.camera.lookAt(px, py + (isPortrait ? 0.92 : 0.98), pz);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, isPortrait ? 48 : 40, 6, dt);
        this.sunLight.position.set(px + 20, py + 32, pz + 26);
        this.sunLight.target.position.set(px, py + 0.95, pz);

        // Calibrated 3-point portrait rig relative to showcase orbit (sculpted contrast, ZERO whiteout!)
        const keyAng = showcaseYaw + 0.62;
        const rimAng = showcaseYaw + Math.PI - 0.52;
        this.lobbyKeyLight.position.set(px + Math.sin(keyAng) * 5.2, py + 2.45, pz + Math.cos(keyAng) * 5.2);
        this.lobbyKeyLight.target.position.set(px, py + 1.05, pz);
        this.lobbyFillLight.position.set(px + Math.sin(showcaseYaw - 0.55) * 4.2, py + 1.25, pz + Math.cos(showcaseYaw - 0.55) * 4.2);
        this.lobbyRimLight.position.set(px + Math.sin(rimAng) * 4.8, py + 2.25, pz + Math.cos(rimAng) * 4.8);
        this.lobbyRimLight.target.position.set(px, py + 1.15, pz);
      } else {
        this.lobbyAngle += dt * 0.18;
        this.camera.position.set(px + Math.sin(this.lobbyAngle) * 4.8, py + 2.0, pz + Math.cos(this.lobbyAngle) * 4.8);
        this.camera.lookAt(px, py + 1.15, pz);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, isPortrait ? 58 : 50, 6, dt);
      }
      this.camera.updateProjectionMatrix();
      return;
    }

    const p = this.player;
    const isDriving = Boolean(p.vehicleId);
    const activeVeh = isDriving ? this.vehicles.find((v) => v.id === p.vehicleId) : null;
    const isAds = !isDriving && (this.wantAds || this.mouseAds);
    const wid = this.getActiveWeapon(p);
    const activeSpec = WEAPONS[wid];

    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 14, dt);
    this.screenShake = THREE.MathUtils.damp(this.screenShake, 0, 16, dt);

    const effPitch = isDriving ? Math.min(-0.18, this.camPitch) : this.camPitch + this.recoilPitch;
    const targetFov = isDriving
      ? 68 + portraitFovBoost + Math.min(16, Math.abs(activeVeh?.speed || 0) * 0.45)
      : this.phase === 'drop'
        ? 72 + portraitFovBoost
        : isAds ? activeSpec.adsFov : (p.sprinting ? 68 : 62) + portraitFovBoost;
    this.camFov = THREE.MathUtils.damp(this.camFov, targetFov, 10, dt);
    this.camera.fov = this.camFov;
    this.camera.updateProjectionMatrix();

    // Keep seated driver VISIBLE inside cars; hide operator only when looking through magnified optic lenses
    const hideForScope = isAds && (activeSpec.optic === '2x' || activeSpec.optic === '4x' || activeSpec.optic === '8x') && this.phase === 'playing';
    p.rig.root.visible = !hideForScope;

    const dist = isDriving ? (isPortrait ? 8.6 : 7.4) : this.phase === 'drop' ? 11.4 : isAds ? (activeSpec.optic === 'red_dot' ? 2.15 : 0.42) : (isPortrait ? 5.9 : 5.2);
    const shoulderOffset = isDriving ? 0 : isAds ? (activeSpec.optic === 'red_dot' ? 0.58 : 0) : (isPortrait ? 0.65 : 0.85);
    const heightOffset = isDriving ? 2.75 : p.crouching ? 1.38 : 1.78;

    const fx = Math.sin(this.camYaw) * Math.cos(effPitch);
    const fy = Math.sin(effPitch);
    const fz = Math.cos(this.camYaw) * Math.cos(effPitch);
    const rx = -Math.cos(this.camYaw);
    const rz = Math.sin(this.camYaw);

    let desiredX = p.x + rx * shoulderOffset - fx * dist;
    let desiredY = p.y + heightOffset - fy * dist + (this.phase === 'drop' ? 2.2 : 0.25);
    let desiredZ = p.z + rz * shoulderOffset - fz * dist;
    const camGround = groundHeightAt(desiredX, desiredZ) + 0.75;
    if (desiredY < camGround) desiredY = camGround;

    const sx = (Math.random() - 0.5) * this.screenShake;
    const sy = (Math.random() - 0.5) * this.screenShake;
    const dampK = isAds ? 24 : isDriving ? 11 : 16;
    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, desiredX + sx, dampK, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, desiredY + sy, dampK, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, desiredZ, dampK, dt);

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(p.x + rx * shoulderOffset * 0.4 + fx * 30, p.y + heightOffset + fy * 30, p.z + rz * shoulderOffset * 0.4 + fz * 30);

    // Texel-snapped directional shadow target eliminates shadow shimmer when moving across the island
    const snap = 0.5;
    const tx = Math.round(p.x / snap) * snap;
    const ty = Math.round(p.y / snap) * snap;
    const tz = Math.round(p.z / snap) * snap;
    this.sunLight.position.set(tx + GOLDEN_SUN_DIR.x * 112, ty + GOLDEN_SUN_DIR.y * 112, tz + GOLDEN_SUN_DIR.z * 112);
    this.sunLight.target.position.set(tx, ty, tz);
  }

  private updateEffects(dt: number): void {
    this.cloudsGroup.rotation.y += dt * 0.005;
    const windT = this.elapsedTime;
    if (this.oceanMesh?.userData.updateTime) {
      this.oceanMesh.userData.updateTime(windT);
    }
    this.reflectionPool?.update(windT);
    this.godRays?.update(windT, this.player.x, this.player.y, this.player.z);
    this.atmosphericParticles?.update(windT, this.player.x, this.player.y, this.player.z);

    // Gentle breeze sway on realistic tree crowns & palm fronds
    for (let i = 0; i < this.treeCrowns.length; i++) {
      const tc = this.treeCrowns[i];
      tc.obj.rotation.z = Math.sin(windT * 1.15 + tc.phase) * tc.amp;
      tc.obj.rotation.x = Math.cos(windT * 0.85 + tc.phase) * tc.amp * 0.55;
    }

    for (const item of this.lootItems) {
      if (!item.active) continue;
      const spin = item.mesh.getObjectByName('spin');
      if (spin) {
        spin.rotation.y += dt * 1.9;
        spin.position.y = 0.62 + Math.sin(this.elapsedTime * 3.1 + item.id) * 0.1;
      }
    }
    for (const g of this.glooWalls) {
      g.life += dt;
      const s = Math.min(1, g.life / 0.12);
      g.mesh.scale.setScalar(1 - Math.pow(1 - s, 3));
    }
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) this.muzzleLight.intensity = 0;
    }
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        (t.line.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      } else {
        (t.line.material as THREE.LineBasicMaterial).opacity = t.life / t.maxLife;
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.sprite);
        (p.sprite.material as THREE.SpriteMaterial).dispose();
        this.particles.splice(i, 1);
      } else {
        const u = 1 - p.life / p.maxLife;
        p.vy -= p.gravity * dt;
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        p.sprite.scale.setScalar(THREE.MathUtils.lerp(p.startScale, p.endScale, u));
        (p.sprite.material as THREE.SpriteMaterial).opacity = p.startOpacity * (1 - u * u);
      }
    }
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.9);
    if (this.pickupToastTimer > 0) {
      this.pickupToastTimer -= dt;
      if (this.pickupToastTimer <= 0) this.pickupToast = null;
    }
    this.damagePopups = this.damagePopups
      .map((dp) => ({ ...dp, age: dp.age + dt, y: dp.y - dt * 14 }))
      .filter((dp) => dp.age < 0.72);
    this.killFeed = this.killFeed.filter((k) => this.elapsedTime - k.timestamp < 5.5);
  }

  private emitHud(): void {
    const p = this.player;
    const activeVeh = p.vehicleId ? this.vehicles.find((v) => v.id === p.vehicleId) || null : null;
    const wid = this.getActiveWeapon(p);
    const spec = WEAPONS[wid];
    const alive = this.combatants.filter((c) => c.alive).length;
    const inStorm = Math.hypot(p.x - this.zoneCenterX, p.z - this.zoneCenterZ) > this.zoneRadius;
    const isAds = !activeVeh && (this.wantAds || this.mouseAds) && this.phase === 'playing';

    let interactPrompt: InteractPrompt | null = null;
    if (!activeVeh && this.phase === 'playing') {
      if (this.nearbyVehicle && !this.nearbyVehicle.destroyed) {
        interactPrompt = { kind: 'vehicle', label: `Drive ${this.nearbyVehicle.name}`, subLabel: 'F' };
      } else if (this.nearbyWeaponLoot && isWeaponLoot(this.nearbyWeaponLoot.type)) {
        const w = WEAPONS[this.nearbyWeaponLoot.type];
        interactPrompt = { kind: 'weapon', label: `Swap ${w.name}`, subLabel: 'F' };
      }
    }

    const enemiesOnMap = this.combatants
      .filter((c) => c.alive && !c.isPlayer)
      .map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, isEnemy: true, firing: this.elapsedTime - c.lastFireTime < 1.4 }))
      .filter((e) => e.firing || Math.hypot(e.x - p.x, e.z - p.z) < 62);

    this.onHudUpdate({
      phase: this.phase,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      ep: Math.round(p.ep),
      maxEp: p.maxEp,
      armorLevel: p.armorLevel,
      alive,
      total: this.combatants.length,
      kills: this.kills,
      headshots: this.headshots,
      damageDealt: Math.round(this.damageDealt),
      rank: this.rank,
      survivalSeconds: Math.round(this.survivalSeconds),
      activeSlot: p.activeSlot,
      activeWeapon: wid,
      activeOptic: spec.optic,
      slots: [0, 1, 2].map((i) => {
        const id = p.slots[i];
        return {
          slotIndex: i,
          id,
          ammo: id ? p.ammo[id] : 0,
          magSize: id ? WEAPONS[id].magSize : 0,
          reserve: id ? p.reserve[id] : 0,
        };
      }),
      reloading: p.reloading,
      reloadProgress: p.reloading ? 1 - Math.max(0, p.reloadTimer / spec.reloadTime) : 0,
      medkits: p.medkits,
      healing: p.healing,
      healProgress: p.healing ? 1 - Math.max(0, p.healTimer / 2.5) : 0,
      glooWalls: p.glooWalls,
      grenades: p.grenades,
      isCrouching: p.crouching,
      isSprinting: p.sprinting,
      isAds,
      isPointerLocked: this.isPointerLocked,
      inVehicle: Boolean(activeVeh),
      vehicleName: activeVeh ? activeVeh.name : '',
      vehicleType: activeVeh ? activeVeh.type : null,
      vehicleSpeedKmh: activeVeh ? Math.round(Math.abs(activeVeh.speed) * 3.6) : 0,
      vehicleHp: activeVeh ? Math.round(activeVeh.hp) : 0,
      vehicleMaxHp: activeVeh ? activeVeh.maxHp : 1,
      vehicleBoostActive: Boolean(activeVeh && (this.keys.has('ShiftLeft') || this.touch.boost)),
      interactPrompt,
      dropAltitude: Math.max(0, Math.round(p.y - groundHeightAt(p.x, p.z))),
      zonePhase: this.zonePhase + 1,
      zoneRadius: this.zoneRadius,
      zoneCenterX: this.zoneCenterX,
      zoneCenterZ: this.zoneCenterZ,
      zoneTargetRadius: this.zoneTargetRadius,
      zoneTargetX: this.zoneTargetX,
      zoneTargetZ: this.zoneTargetZ,
      zoneTimer: Math.max(0, Math.ceil(this.zoneTimer)),
      zoneShrinking: this.zoneShrinking,
      inStorm,
      playerX: p.x,
      playerZ: p.z,
      playerYaw: this.camYaw,
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerHeadshot: this.hitMarkerHeadshot,
      damageFlash: this.damageFlash,
      pickupToast: this.pickupToast,
      killFeed: [...this.killFeed],
      damagePopups: [...this.damagePopups],
      enemiesOnMap,
      buildingsOnMap: this.buildingMinimap,
      vehiclesOnMap: this.vehicles.filter((v) => !v.destroyed).map((v) => ({ x: v.x, z: v.z, type: v.type })),
      poisOnMap: ISLAND_POIS,
      airdrop: this.airdrop && !this.airdrop.opened ? { x: this.airdrop.x, z: this.airdrop.z } : null,
      waypoint: this.waypoint,
      inWater: bridgeHeightAt(p.x, p.z) === null && isInRiver(p.x, p.z),
      compassDegrees: (((-this.camYaw * 180) / Math.PI) % 360 + 360) % 360,
      currentPoi: getNearestPoi(p.x, p.z),
      activeEmote: this.activeEmote,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) { if (sync) gl.deleteSync(sync); return; }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else { if (sync) gl.deleteSync(sync); this.frameId = window.setTimeout(cb, 80); }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;

    if (this.phase === 'playing' || this.phase === 'drop') {
      this.survivalSeconds += dt;
      this.updatePlayer(dt);
      this.updateBots(dt);
      this.updateZone(dt);
      this.updateAirdrop(dt);
    } else if (this.player && this.player.alive) {
      this.updateOperatorAnimation(this.player, dt, 0);
    }
    this.updateVehicles(dt);
    this.updateGrenades(dt);
    this.updateEffects(dt);
    this.updateCamera(dt);

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.055) {
      this.hudTimer = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.releasePointerLock();
    this.sound.dispose();
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStartBound);
    window.removeEventListener('touchmove', this.onTouchMoveBound);
    window.removeEventListener('touchend', this.onTouchEndBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenuBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.textures.dispose();
    this.characterTextures.dispose();
    this.hdriTexture?.dispose();
    this.reflectionPool?.dispose();
    this.godRays?.dispose();
    this.atmosphericParticles?.dispose();
    this.grenadeGeo.dispose();
    this.grenadeMat.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
