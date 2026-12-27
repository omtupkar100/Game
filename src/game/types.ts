export type WeaponId = 'm4a1' | 'ak47' | 'scar' | 'mp40' | 'ump' | 'm1887' | 'awm';

export type OpticType = 'red_dot' | '2x' | '4x' | '8x';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  category: 'AR' | 'SMG' | 'SG' | 'SR';
  optic: OpticType;
  opticLabel: string;
  damage: number;
  pellets: number; // >1 for shotgun
  headshotMult: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  range: number;
  spread: number; // radians hipfire
  adsSpread: number;
  adsFov: number;
  auto: boolean;
  recoilKick: number;
  tracerColor: number;
  accentHex: string;
  rarity: 'common' | 'rare' | 'epic';
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  m4a1: {
    id: 'm4a1',
    name: 'M4A1 Rifle',
    shortName: 'M4A1',
    category: 'AR',
    optic: '2x',
    opticLabel: '2×',
    damage: 25,
    pellets: 1,
    headshotMult: 2.1,
    fireRate: 8.2,
    magSize: 30,
    reloadTime: 1.6,
    range: 190,
    spread: 0.02,
    adsSpread: 0.0045,
    adsFov: 36,
    auto: true,
    recoilKick: 0.01,
    tracerColor: 0xffe49e,
    accentHex: '#f59e0b',
    rarity: 'common',
  },
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    shortName: 'AK',
    category: 'AR',
    optic: '2x',
    opticLabel: '2×',
    damage: 34,
    pellets: 1,
    headshotMult: 2.25,
    fireRate: 6.2,
    magSize: 30,
    reloadTime: 1.85,
    range: 205,
    spread: 0.032,
    adsSpread: 0.01,
    adsFov: 38,
    auto: true,
    recoilKick: 0.018,
    tracerColor: 0xffc066,
    accentHex: '#f97316',
    rarity: 'rare',
  },
  scar: {
    id: 'scar',
    name: 'SCAR-L',
    shortName: 'SCAR',
    category: 'AR',
    optic: '4x',
    opticLabel: '4×',
    damage: 29,
    pellets: 1,
    headshotMult: 2.15,
    fireRate: 7.4,
    magSize: 30,
    reloadTime: 1.55,
    range: 230,
    spread: 0.017,
    adsSpread: 0.0032,
    adsFov: 26,
    auto: true,
    recoilKick: 0.0085,
    tracerColor: 0xfef08a,
    accentHex: '#eab308',
    rarity: 'rare',
  },
  mp40: {
    id: 'mp40',
    name: 'MP40 SMG',
    shortName: 'MP40',
    category: 'SMG',
    optic: 'red_dot',
    opticLabel: 'RD',
    damage: 20,
    pellets: 1,
    headshotMult: 1.9,
    fireRate: 13.6,
    magSize: 28,
    reloadTime: 1.3,
    range: 90,
    spread: 0.034,
    adsSpread: 0.014,
    adsFov: 49,
    auto: true,
    recoilKick: 0.008,
    tracerColor: 0xffd080,
    accentHex: '#38bdf8',
    rarity: 'common',
  },
  ump: {
    id: 'ump',
    name: 'UMP SMG',
    shortName: 'UMP',
    category: 'SMG',
    optic: 'red_dot',
    opticLabel: 'RD',
    damage: 24,
    pellets: 1,
    headshotMult: 2.0,
    fireRate: 9.6,
    magSize: 32,
    reloadTime: 1.45,
    range: 115,
    spread: 0.024,
    adsSpread: 0.0085,
    adsFov: 46,
    auto: true,
    recoilKick: 0.009,
    tracerColor: 0xbae6fd,
    accentHex: '#0ea5e9',
    rarity: 'rare',
  },
  m1887: {
    id: 'm1887',
    name: 'M1887 Shotgun',
    shortName: 'M1887',
    category: 'SG',
    optic: 'red_dot',
    opticLabel: 'RD',
    damage: 22,
    pellets: 6,
    headshotMult: 1.6,
    fireRate: 1.55,
    magSize: 2,
    reloadTime: 1.45,
    range: 38,
    spread: 0.075,
    adsSpread: 0.05,
    adsFov: 52,
    auto: false,
    recoilKick: 0.042,
    tracerColor: 0xffa860,
    accentHex: '#fb7185',
    rarity: 'epic',
  },
  awm: {
    id: 'awm',
    name: 'AWM Sniper',
    shortName: 'AWM',
    category: 'SR',
    optic: '8x',
    opticLabel: '8×',
    damage: 118,
    pellets: 1,
    headshotMult: 2.5,
    fireRate: 0.8,
    magSize: 5,
    reloadTime: 2.2,
    range: 420,
    spread: 0.04,
    adsSpread: 0.0005,
    adsFov: 15,
    auto: false,
    recoilKick: 0.048,
    tracerColor: 0xfff7d6,
    accentHex: '#ef4444',
    rarity: 'epic',
  },
};

export const ALL_WEAPONS: WeaponId[] = ['m4a1', 'ak47', 'scar', 'mp40', 'ump', 'm1887', 'awm'];

export type VehicleType = 'jeep' | 'sports' | 'pickup' | 'buggy' | 'suv';

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  maxSpeed: number; // m/s
  reverseSpeed: number;
  accel: number;
  turnRate: number;
  maxHp: number;
  halfW: number;
  halfL: number;
  colorHex: number;
  swatch: string;
}

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  jeep: {
    type: 'jeep',
    name: 'Jeep 4×4',
    maxSpeed: 29,
    reverseSpeed: 10,
    accel: 19,
    turnRate: 2.08,
    maxHp: 460,
    halfW: 1.28,
    halfL: 2.26,
    colorHex: 0x4b5e3c,
    swatch: '#5d734a',
  },
  sports: {
    type: 'sports',
    name: 'Apex GT',
    maxSpeed: 42,
    reverseSpeed: 12,
    accel: 26,
    turnRate: 2.38,
    maxHp: 320,
    halfW: 1.26,
    halfL: 2.42,
    colorHex: 0xc91f2a,
    swatch: '#ef4444',
  },
  pickup: {
    type: 'pickup',
    name: 'Titan Truck',
    maxSpeed: 26,
    reverseSpeed: 9,
    accel: 16,
    turnRate: 1.78,
    maxHp: 640,
    halfW: 1.38,
    halfL: 2.74,
    colorHex: 0x2c5778,
    swatch: '#38bdf8',
  },
  buggy: {
    type: 'buggy',
    name: 'Dune Buggy',
    maxSpeed: 35,
    reverseSpeed: 11,
    accel: 24,
    turnRate: 2.58,
    maxHp: 290,
    halfW: 1.24,
    halfL: 2.16,
    colorHex: 0xe6881c,
    swatch: '#f59e0b',
  },
  suv: {
    type: 'suv',
    name: 'Apex SUV',
    maxSpeed: 31,
    reverseSpeed: 10,
    accel: 19,
    turnRate: 1.92,
    maxHp: 560,
    halfW: 1.32,
    halfL: 2.52,
    colorHex: 0x2f3b4a,
    swatch: '#cbd5e1',
  },
};

export interface OutfitOption {
  id: string;
  name: string;
  vestHex: number;
  shirtHex: number;
  accentHex: number;
  swatch: string;
}

export const OUTFIT_OPTIONS: OutfitOption[] = [
  { id: 'amber', name: 'Solar Viper', vestHex: 0x1f2937, shirtHex: 0xea580c, accentHex: 0xfbbf24, swatch: '#ea580c' },
  { id: 'cobalt', name: 'Storm Recon', vestHex: 0x1e293b, shirtHex: 0x0284c7, accentHex: 0x7dd3fc, swatch: '#0284c7' },
  { id: 'jade', name: 'Jungle Ghost', vestHex: 0x262626, shirtHex: 0x15803d, accentHex: 0xa3e635, swatch: '#15803d' },
  { id: 'crimson', name: 'Red Fang', vestHex: 0x18181b, shirtHex: 0xb91c1c, accentHex: 0xfca5a5, swatch: '#b91c1c' },
];

export type CharacterId = 'stella' | 'iris' | 'notora';

export interface CharacterOption {
  id: CharacterId;
  name: string;
  role: string;
  accentHex: string;
  portraitUrl: string;
  vestHex: number;
  shirtHex: number;
  parachuteHex: number;
}

export const CHARACTER_OPTIONS: CharacterOption[] = [
  {
    id: 'stella',
    name: 'Stella',
    role: 'Commander',
    accentHex: '#ec4899',
    portraitUrl: '/assets/chars/card_stella.png',
    vestHex: 0x141218,
    shirtHex: 0xec4899,
    parachuteHex: 0xec4899,
  },
  {
    id: 'iris',
    name: 'Iris',
    role: 'Tracker',
    accentHex: '#f43f8e',
    portraitUrl: '/assets/chars/card_iris.png',
    vestHex: 0x1d4ed8,
    shirtHex: 0xf43f8e,
    parachuteHex: 0x2563eb,
  },
  {
    id: 'notora',
    name: 'Notora',
    role: 'Racer',
    accentHex: '#dc2626',
    portraitUrl: '/assets/chars/card_notora.png',
    vestHex: 0x17171a,
    shirtHex: 0xdc2626,
    parachuteHex: 0xdc2626,
  },
];

export type EmoteId = 'wave' | 'point' | 'dance' | 'salute' | 'backflip' | 'heart';

export interface EmoteOption {
  id: EmoteId;
  name: string;
  duration: number; // seconds
  accentHex: string;
}

export const EMOTE_OPTIONS: EmoteOption[] = [
  { id: 'point', name: 'Command', duration: 2.6, accentHex: '#ec4899' },
  { id: 'wave', name: 'Wave', duration: 2.5, accentHex: '#38bdf8' },
  { id: 'dance', name: 'Shuffle', duration: 4.2, accentHex: '#fbbf24' },
  { id: 'salute', name: 'Salute', duration: 2.4, accentHex: '#34d399' },
  { id: 'backflip', name: 'Star Spin', duration: 1.5, accentHex: '#a78bfa' },
  { id: 'heart', name: 'Heart', duration: 2.8, accentHex: '#fb7185' },
];

export type GamePhase = 'lobby' | 'drop' | 'playing' | 'victory' | 'eliminated';

export type LootType =
  | 'medkit'
  | 'ammo'
  | 'armor2'
  | 'armor3'
  | 'gloo'
  | 'grenade'
  | 'm4a1'
  | 'ak47'
  | 'scar'
  | 'mp40'
  | 'ump'
  | 'm1887'
  | 'awm';

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  isPlayer: boolean;
  timestamp: number;
}

export interface DamagePopup {
  id: number;
  x: number; // viewport %
  y: number; // viewport %
  amount: number;
  headshot: boolean;
  armorHit: boolean;
  age: number;
}

export interface WeaponSlotSnapshot {
  slotIndex: number;
  id: WeaponId | null;
  ammo: number;
  magSize: number;
  reserve: number;
}

export interface MinimapActor {
  x: number;
  z: number;
  yaw: number;
  isEnemy: boolean;
  firing: boolean;
}

export interface MinimapBuilding {
  x: number;
  z: number;
  w: number;
  d: number;
  rot: number;
}

export interface MinimapVehicle {
  x: number;
  z: number;
  type: VehicleType;
}

export interface MinimapPoi {
  name: string;
  x: number;
  z: number;
}

export interface MinimapAirdrop {
  x: number;
  z: number;
}

export interface InteractPrompt {
  kind: 'vehicle' | 'weapon';
  label: string;
  subLabel?: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  armorLevel: number;
  alive: number;
  total: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  rank: number;
  survivalSeconds: number;
  activeSlot: number; // 0, 1, 2
  activeWeapon: WeaponId;
  activeOptic: OpticType;
  slots: WeaponSlotSnapshot[];
  reloading: boolean;
  reloadProgress: number;
  medkits: number;
  healing: boolean;
  healProgress: number;
  glooWalls: number;
  grenades: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isAds: boolean;
  isPointerLocked: boolean;
  inVehicle: boolean;
  vehicleName: string;
  vehicleType: VehicleType | null;
  vehicleSpeedKmh: number;
  vehicleHp: number;
  vehicleMaxHp: number;
  vehicleBoostActive: boolean;
  interactPrompt: InteractPrompt | null;
  dropAltitude: number;
  zonePhase: number;
  zoneRadius: number;
  zoneCenterX: number;
  zoneCenterZ: number;
  zoneTargetRadius: number;
  zoneTargetX: number;
  zoneTargetZ: number;
  zoneTimer: number;
  zoneShrinking: boolean;
  inStorm: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  damageFlash: number;
  pickupToast: string | null;
  killFeed: KillFeedItem[];
  damagePopups: DamagePopup[];
  enemiesOnMap: MinimapActor[];
  buildingsOnMap: MinimapBuilding[];
  vehiclesOnMap: MinimapVehicle[];
  poisOnMap: MinimapPoi[];
  airdrop: MinimapAirdrop | null;
  waypoint: { x: number; z: number } | null;
  inWater: boolean;
  compassDegrees: number;
  currentPoi: string;
  activeEmote: EmoteId | null;
}

export interface CareerStats {
  matches: number;
  wins: number;
  kills: number;
  headshots: number;
  bestRank: number;
  totalDamage: number;
}

export interface GameSettings {
  callsign: string;
  characterId: CharacterId;
  outfitId: string;
  sensitivity: number;
  soundEnabled: boolean;
  autoFireAssist: boolean;
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  sprintLock: boolean;
  firing: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  steer: number; // -1 left, +1 right
  throttle: number; // -1 brake/rev, +1 gas
  boost: boolean;
}
