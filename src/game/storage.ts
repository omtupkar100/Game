import { CareerStats, CharacterId, GameSettings } from './types';

const STATS_KEY = 'strikezone_stats_v1';
const SETTINGS_KEY = 'strikezone_settings_v1';
const VALID_CHARACTERS: CharacterId[] = ['stella', 'iris', 'notora'];

export const DEFAULT_STATS: CareerStats = {
  matches: 0,
  wins: 0,
  kills: 0,
  headshots: 0,
  bestRank: 30,
  totalDamage: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  callsign: 'Striker',
  characterId: 'stella',
  outfitId: 'amber',
  sensitivity: 1.0,
  soundEnabled: true,
  autoFireAssist: true,
};

export function loadStats(): CareerStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      matches: typeof parsed.matches === 'number' ? parsed.matches : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      kills: typeof parsed.kills === 'number' ? parsed.kills : 0,
      headshots: typeof parsed.headshots === 'number' ? parsed.headshots : 0,
      bestRank: typeof parsed.bestRank === 'number' ? parsed.bestRank : 30,
      totalDamage: typeof parsed.totalDamage === 'number' ? parsed.totalDamage : 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: CareerStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordMatchResult(result: {
  won: boolean;
  kills: number;
  headshots: number;
  rank: number;
  damage: number;
}): CareerStats {
  const prev = loadStats();
  const next: CareerStats = {
    matches: prev.matches + 1,
    wins: prev.wins + (result.won ? 1 : 0),
    kills: prev.kills + result.kills,
    headshots: prev.headshots + result.headshots,
    bestRank: prev.matches === 0 ? result.rank : Math.min(prev.bestRank, result.rank),
    totalDamage: prev.totalDamage + Math.round(result.damage),
  };
  saveStats(next);
  return next;
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const charId =
      typeof parsed.characterId === 'string' && VALID_CHARACTERS.includes(parsed.characterId as CharacterId)
        ? (parsed.characterId as CharacterId)
        : 'stella';
    return {
      callsign: typeof parsed.callsign === 'string' && parsed.callsign.trim() ? parsed.callsign.trim().slice(0, 14) : 'Striker',
      characterId: charId,
      outfitId: typeof parsed.outfitId === 'string' ? parsed.outfitId : 'amber',
      sensitivity: typeof parsed.sensitivity === 'number' ? Math.max(0.4, Math.min(2.2, parsed.sensitivity)) : 1.0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      autoFireAssist: typeof parsed.autoFireAssist === 'boolean' ? parsed.autoFireAssist : true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
