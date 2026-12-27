import React from 'react';
import { Car, Flame, LogOut, Smile, Volume2, VolumeX } from 'lucide-react';
import { StrikeZoneEngine } from '../game/engine';
import { HudSnapshot, WEAPONS } from '../game/types';
import { Minimap } from './Minimap';

interface MatchHudProps {
  hud: HudSnapshot;
  engineRef: React.RefObject<StrikeZoneEngine | null>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenFullMap: () => void;
  onToggleEmotes: () => void;
  emotesOpen: boolean;
  onExit: () => void;
}

const COMPASS_LABELS = [
  { deg: 0, label: 'N' },
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];

export const MatchHud: React.FC<MatchHudProps> = ({
  hud,
  engineRef,
  soundEnabled,
  onToggleSound,
  onOpenFullMap,
  onToggleEmotes,
  emotesOpen,
  onExit,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const epPct = Math.max(0, Math.min(100, (hud.ep / hud.maxEp) * 100));
  const vehHpPct = Math.max(0, Math.min(100, (hud.vehicleHp / Math.max(1, hud.vehicleMaxHp)) * 100));
  const isAdsScoped = hud.isAds && hud.phase === 'playing' && !hud.inVehicle;
  const activeOptic = hud.activeOptic;
  const isFullGlassScope = isAdsScoped && (activeOptic === '2x' || activeOptic === '4x' || activeOptic === '8x');
  const spreadPx = hud.isAds ? 4 : hud.isSprinting ? 14 : 9;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none safe-pad overflow-hidden">
      {/* Damage Flash Edge Vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: `inset 0 0 110px rgba(220, 38, 38, ${Math.min(0.8, hud.damageFlash)})` }}
        />
      )}

      {/* Storm Outside Edge Tint */}
      {hud.inStorm && hud.phase === 'playing' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 90px rgba(14, 165, 233, 0.55)' }}
        />
      )}

      {/* Subtle Golden-Hour Atmospheric Edge Polish (no blur, zero GPU stall) */}
      {hud.phase === 'playing' && !isFullGlassScope && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 110px rgba(24, 20, 14, 0.24)',
          }}
        />
      )}

      {/* Free Fire-style Multi-Tier Optical Scopes */}
      {isAdsScoped && activeOptic === 'red_dot' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div className="relative flex items-center justify-center w-[28vmin] h-[22vmin] rounded-xl border-[3px] border-[#11151b]/90 shadow-[0_0_0_1px_rgba(255,255,255,0.16)]"
            style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.06) 0%, rgba(12,18,24,0.22) 100%)' }}
          >
            <div className="absolute -left-[2.5px] top-1/2 -translate-y-1/2 w-2.5 h-[2px] bg-[#11151b]" />
            <div className="absolute -right-[2.5px] top-1/2 -translate-y-1/2 w-2.5 h-[2px] bg-[#11151b]" />
            <div className="w-5 h-5 rounded-full border border-red-500/75" />
            <div className="absolute w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.95)]" />
            <span className="absolute -bottom-5 font-display text-[10px] font-bold tracking-widest text-white/75 drop-shadow">RED DOT</span>
          </div>
        </div>
      )}

      {isAdsScoped && activeOptic === '2x' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center"
          style={{ background: 'radial-gradient(circle, transparent 22%, rgba(5, 8, 12, 0.56) 24.5%, rgba(5, 8, 12, 0.34) 48%)' }}
        >
          <div className="relative w-[48vmin] h-[48vmin] rounded-full border-[6px] border-[#10141a] shadow-[0_0_0_2px_rgba(255,255,255,0.14),inset_0_0_32px_rgba(0,0,0,0.45)] flex items-center justify-center">
            {/* Lens specular glint */}
            <div className="absolute inset-3 rounded-full pointer-events-none"
              style={{ background: 'linear-gradient(135deg, rgba(186,230,253,0.11) 0%, transparent 32%, transparent 78%, rgba(254,243,199,0.08) 100%)' }}
            />
            <div className="absolute w-full h-[1px] bg-black/75" />
            <div className="absolute h-full w-[1px] bg-black/75" />
            <div className="absolute w-[18%] h-[2px] bg-black/95 left-0" />
            <div className="absolute w-[18%] h-[2px] bg-black/95 right-0" />
            <div className="absolute h-[18%] w-[2px] bg-black/95 bottom-0" />
            <div className="w-7 h-7 rounded-full border border-red-500/80" />
            <div className="absolute w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.95)]" />
            <span className="absolute bottom-[10%] font-display text-[11px] font-bold tracking-widest text-amber-300/90 drop-shadow">2×</span>
          </div>
        </div>
      )}

      {isAdsScoped && activeOptic === '4x' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center"
          style={{ background: 'radial-gradient(circle, transparent 27%, rgba(4, 7, 11, 0.88) 29.2%)' }}
        >
          <div className="relative w-[58vmin] h-[58vmin] rounded-full border-[10px] border-[#0c1016] shadow-[0_0_0_2px_rgba(255,255,255,0.12),inset_0_0_45px_rgba(0,0,0,0.6)] flex items-center justify-center">
            <div className="absolute inset-2 rounded-full pointer-events-none"
              style={{ background: 'linear-gradient(135deg, rgba(186,230,253,0.12) 0%, transparent 28%, transparent 80%, rgba(254,243,199,0.09) 100%)' }}
            />
            {/* Fine crosshair + heavy outer posts */}
            <div className="absolute w-full h-[1px] bg-black/85" />
            <div className="absolute h-full w-[1px] bg-black/85" />
            <div className="absolute w-[22%] h-[3px] bg-black left-0" />
            <div className="absolute w-[22%] h-[3px] bg-black right-0" />
            <div className="absolute h-[22%] w-[3px] bg-black bottom-0" />
            {/* Range stadia drop ticks */}
            {[16, 28, 40, 52].map((off) => (
              <div key={off} className="absolute h-[1.5px] bg-black/85" style={{ width: Math.max(8, 26 - off * 0.35), top: `calc(50% + ${off}px)` }} />
            ))}
            {/* Red chevron center */}
            <svg width="20" height="16" viewBox="0 0 20 16" className="relative translate-y-[4px]">
              <path d="M2 12 L10 2 L18 12" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="absolute right-[13%] top-[16%] font-display text-[11px] font-bold tracking-widest text-amber-300/90">4×</span>
          </div>
        </div>
      )}

      {isAdsScoped && activeOptic === '8x' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center"
          style={{ background: 'radial-gradient(circle, transparent 34%, rgba(3, 5, 9, 0.97) 36.2%)' }}
        >
          <div className="relative w-[72vmin] h-[72vmin] rounded-full border-[12px] border-[#070a0f] shadow-[0_0_0_2px_rgba(255,255,255,0.08),inset_0_0_64px_rgba(0,0,0,0.72)] flex items-center justify-center">
            <div className="absolute inset-2 rounded-full pointer-events-none"
              style={{ background: 'linear-gradient(132deg, rgba(186,230,253,0.12) 0%, transparent 25%, transparent 82%, rgba(254,243,199,0.08) 100%)' }}
            />
            <div className="absolute w-full h-[1px] bg-black/90" />
            <div className="absolute h-full w-[1px] bg-black/90" />
            <div className="absolute w-[24%] h-[4px] bg-black left-0" />
            <div className="absolute w-[24%] h-[4px] bg-black right-0" />
            <div className="absolute h-[24%] w-[4px] bg-black bottom-0" />
            <div className="absolute h-[24%] w-[4px] bg-black top-0" />
            {/* Windage mil-dots */}
            {[-72, -48, -24, 24, 48, 72].map((dx) => (
              <div key={`wx${dx}`} className="absolute w-[2px] h-2 bg-black/90" style={{ left: `calc(50% + ${dx}px)` }} />
            ))}
            {/* Elevation drop stadia markers */}
            {[22, 44, 66, 88].map((dy, i) => (
              <div key={`ey${dy}`} className="absolute flex items-center gap-2" style={{ top: `calc(50% + ${dy}px)` }}>
                <div className="h-[1.5px] bg-black/90" style={{ width: 12 + (3 - i) * 6 }} />
              </div>
            ))}
            <div className="absolute w-4 h-4 rounded-full border border-red-500/85" />
            <div className="absolute w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,1)]" />
            <span className="absolute top-[11%] left-1/2 -translate-x-1/2 font-display text-[11px] font-bold tracking-[0.22em] text-amber-300/90">8× · 400M</span>
          </div>
        </div>
      )}

      {/* Standard Crosshair (hidden while driving or in magnified scope) */}
      {hud.phase === 'playing' && !isAdsScoped && !hud.inVehicle && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="absolute left-1/2 -translate-x-1/2 w-[2px] h-2 bg-white shadow" style={{ bottom: spreadPx }} />
          <div className="absolute left-1/2 -translate-x-1/2 w-[2px] h-2 bg-white shadow" style={{ top: spreadPx }} />
          <div className="absolute top-1/2 -translate-y-1/2 h-[2px] w-2 bg-white shadow" style={{ right: spreadPx }} />
          <div className="absolute top-1/2 -translate-y-1/2 h-[2px] w-2 bg-white shadow" style={{ left: spreadPx }} />
          <div className="w-1 h-1 rounded-full bg-amber-300 shadow" />
        </div>
      )}

      {/* Hitmarker X indicator (always visible on hits, including through optical scopes) */}
      {hud.phase === 'playing' && !hud.inVehicle && hud.hitMarkerTimer > 0 && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className="w-5 h-[2px] rotate-45 absolute -left-2.5 -top-[1px]"
            style={{ backgroundColor: hud.hitMarkerHeadshot ? '#facc15' : '#ef4444' }}
          />
          <div
            className="w-5 h-[2px] -rotate-45 absolute -left-2.5 -top-[1px]"
            style={{ backgroundColor: hud.hitMarkerHeadshot ? '#facc15' : '#ef4444' }}
          />
        </div>
      )}

      {/* Floating Damage Popups */}
      {hud.damagePopups.map((dp) => (
        <div
          key={dp.id}
          className={`fixed pointer-events-none font-display font-bold tabular-nums drop-shadow ${
            dp.headshot ? 'text-lg text-amber-300' : dp.armorHit ? 'text-sm text-sky-300' : 'text-sm text-white'
          }`}
          style={{
            left: `${dp.x}%`,
            top: `${dp.y}%`,
            transform: 'translate(-50%, -50%)',
            opacity: Math.max(0, 1 - dp.age / 0.72),
          }}
        >
          {dp.amount}
        </div>
      ))}

      {/* Top Row: Clickable Satellite Minimap | Compass & Alive/Kills | Kill Feed & Controls */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-start justify-between gap-2 sm:gap-4">
        <Minimap hud={hud} onOpenFullMap={onOpenFullMap} />

        {/* Center Top: Compass + Alive/Kills */}
        <div className="hidden sm:flex flex-col items-center gap-1">
          <div
            className="relative h-6 w-56 overflow-hidden rounded border border-white/15"
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.74)' }}
          >
            {COMPASS_LABELS.map((c) => {
              const diff = ((c.deg - hud.compassDegrees + 540) % 360) - 180;
              const x = 112 + diff * 1.45;
              if (x < -12 || x > 236) return null;
              return (
                <span
                  key={c.label}
                  className="absolute top-1 font-display text-[11px] font-bold text-white/85"
                  style={{ left: x, transform: 'translateX(-50%)' }}
                >
                  {c.label}
                </span>
              );
            })}
            {hud.waypoint && (() => {
              const wyaw = Math.atan2(hud.waypoint.x - hud.playerX, hud.waypoint.z - hud.playerZ);
              const wdeg = (((-wyaw * 180) / Math.PI) % 360 + 360) % 360;
              const diff = ((wdeg - hud.compassDegrees + 540) % 360) - 180;
              const wx = 112 + Math.max(-106, Math.min(106, diff * 1.45));
              return (
                <div
                  className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-yellow-300 border border-black/80"
                  style={{ left: wx }}
                />
              );
            })()}
            <div className="absolute left-1/2 top-0 h-2 w-[2px] -translate-x-1/2 bg-amber-400" />
          </div>

          <div
            className="flex items-center gap-3 rounded px-3 py-1 text-xs font-semibold tabular-nums"
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.8)' }}
          >
            <span className="text-white/70">
              Alive <strong className="font-display text-sm text-white ml-1">{hud.alive}</strong>
            </span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span className="text-white/70">
              Kills <strong className="font-display text-sm text-amber-300 ml-1">{hud.kills}</strong>
            </span>
          </div>
        </div>

        {/* Right Top: Utility Buttons + Kill Feed */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div
              className="flex sm:hidden items-center gap-2 rounded px-2.5 py-1.5 text-[11px] font-semibold tabular-nums"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.8)' }}
            >
              <span>Alive <strong className="font-display text-white">{hud.alive}</strong></span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>Kills <strong className="font-display text-amber-300">{hud.kills}</strong></span>
            </div>

            {hud.phase === 'playing' && !hud.inVehicle && (
              <button
                type="button"
                onClick={onToggleEmotes}
                aria-label="Emotes"
                title="Emotes (B)"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition cursor-pointer ${
                  emotesOpen || hud.activeEmote
                    ? 'border-amber-400 text-amber-300'
                    : 'border-white/20 text-white/90 hover:text-white'
                }`}
                style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
              >
                <Smile className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute audio' : 'Enable audio'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 text-white/90 hover:text-white cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onExit}
              aria-label="Leave match"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 text-white/90 hover:text-red-300 cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col items-end gap-1 max-w-[230px]">
            {hud.killFeed.map((k) => (
              <div
                key={k.id}
                className="rounded px-2 py-0.5 text-[11px] leading-tight text-white/95 truncate max-w-full"
                style={{ backgroundColor: k.isPlayer ? 'rgba(234, 88, 12, 0.8)' : 'rgba(12, 18, 24, 0.7)' }}
              >
                <span className="font-semibold">{k.killer}</span>
                <span className="mx-1 text-white/60">{k.headshot ? 'HS' : '·'} {k.weapon}</span>
                <span className="text-white/90">{k.victim}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transient Pickup / Zone Toast */}
      {hud.pickupToast && (
        <div
          className="fixed left-1/2 top-24 sm:top-20 -translate-x-1/2 rounded px-3.5 py-1 text-xs font-semibold text-amber-200 border border-amber-400/35 whitespace-nowrap"
          style={{ backgroundColor: 'rgba(12, 18, 24, 0.86)' }}
        >
          {hud.pickupToast}
        </div>
      )}

      {/* Subtle River Wading Notice */}
      {hud.inWater && hud.phase === 'playing' && !hud.inVehicle && (
        <div
          className="fixed left-1/2 top-28 sm:top-24 -translate-x-1/2 rounded px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200 border border-cyan-400/40 whitespace-nowrap"
          style={{ backgroundColor: 'rgba(8, 28, 38, 0.82)' }}
        >
          Crossing River
        </div>
      )}

      {/* Contextual Interact Button (Drive Vehicle / Swap Gun) */}
      {hud.interactPrompt && hud.phase === 'playing' && !hud.inVehicle && (
        <button
          type="button"
          onClick={() => engineRef.current?.triggerInteract()}
          className="pointer-events-auto fixed left-1/2 bottom-[252px] sm:bottom-[142px] -translate-x-1/2 flex items-center gap-2 rounded-xl border border-amber-400/75 px-4 py-2 text-sm font-bold text-white shadow-xl active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
          style={{ backgroundColor: 'rgba(18, 28, 38, 0.92)' }}
        >
          {hud.interactPrompt.kind === 'vehicle' && <Car className="w-4 h-4 text-amber-400" />}
          <span>{hud.interactPrompt.label}</span>
          {hud.interactPrompt.subLabel && (
            <span className="hidden sm:inline font-display text-[11px] text-amber-300 border border-amber-300/40 rounded px-1.5 py-0.5">
              {hud.interactPrompt.subLabel}
            </span>
          )}
        </button>
      )}

      {/* Heal or Reload progress bar */}
      {(hud.healing || hud.reloading) && (
        <div className="fixed left-1/2 top-[60%] -translate-x-1/2 flex flex-col items-center gap-1 w-36">
          <span className="text-[11px] font-semibold text-white drop-shadow">
            {hud.healing ? 'Healing...' : 'Reloading...'}
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/60 border border-white/20">
            <div
              className="h-full"
              style={{
                width: `${(hud.healing ? hud.healProgress : hud.reloadProgress) * 100}%`,
                backgroundColor: hud.healing ? '#22c55e' : '#f59e0b',
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Center: Vehicle Dashboard OR Combat HP/EP + 3 Weapon Slots */}
      {hud.phase === 'playing' && hud.inVehicle && (
        <div
          className="pointer-events-auto fixed bottom-[168px] sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 rounded-xl border border-white/20 px-4 py-2 shadow-2xl"
          style={{ backgroundColor: 'rgba(12, 18, 24, 0.88)' }}
        >
          <div className="flex flex-col items-center min-w-[66px]">
            <span className="font-display text-2xl font-bold leading-none text-white tabular-nums">
              {hud.vehicleSpeedKmh}
            </span>
            <span className="text-[10px] font-semibold text-white/60">km/h</span>
          </div>

          <div className="flex flex-col gap-1 w-32 sm:w-40">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-white/90">{hud.vehicleName}</span>
              {hud.vehicleBoostActive && <Flame className="w-3.5 h-3.5 text-amber-400" />}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full"
                style={{
                  width: `${vehHpPct}%`,
                  backgroundColor: vehHpPct > 45 ? '#22c55e' : vehHpPct > 22 ? '#f59e0b' : '#ef4444',
                }}
              />
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-white/60 tabular-nums">
              <span>HP {hud.hp}</span>
              <span aria-hidden="true">·</span>
              <span>EP {hud.ep}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => engineRef.current?.triggerInteract()}
            className="hidden sm:flex items-center rounded-lg border border-red-400/50 bg-red-500/20 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-500/35 cursor-pointer"
          >
            Exit (F)
          </button>
        </div>
      )}

      {hud.phase === 'playing' && !hud.inVehicle && (
        <div className="pointer-events-auto fixed bottom-[164px] sm:bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 w-[256px] sm:w-[346px]">
          <div
            className="w-full rounded-lg border border-white/15 px-2.5 py-1.5 flex flex-col gap-1"
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.84)' }}
          >
            <div className="flex items-center gap-2">
              <span className="font-display text-[10px] font-bold text-sky-300 shrink-0">Lv.{hud.armorLevel}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-sky-400" style={{ width: `${epPct}%` }} />
              </div>
              <span className="font-display text-[10px] font-semibold text-sky-300 w-7 text-right tabular-nums">
                {hud.ep}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor: hpPct > 45 ? '#f8fafc' : hpPct > 20 ? '#f59e0b' : '#ef4444',
                  }}
                />
              </div>
              <span className="font-display text-xs font-bold text-white w-7 text-right tabular-nums">
                {hud.hp}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 w-full">
            {hud.slots.map((slot, i) => {
              const spec = slot.id ? WEAPONS[slot.id] : null;
              const active = hud.activeSlot === i && slot.id !== null;
              const borderHex = active ? '#fbbf24' : spec?.rarity === 'epic' ? 'rgba(239,68,68,0.45)' : spec?.rarity === 'rare' ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.16)';
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!slot.id}
                  onClick={() => engineRef.current?.selectSlot(i)}
                  className="flex flex-col items-start rounded-lg border px-2 py-1 text-left transition cursor-pointer disabled:opacity-38 disabled:cursor-default"
                  style={{
                    borderColor: borderHex,
                    backgroundColor: active ? 'rgba(32, 44, 60, 0.95)' : 'rgba(12, 18, 24, 0.78)',
                  }}
                >
                  <div className="flex w-full items-center justify-between text-[10px] font-semibold text-white">
                    <span className="font-display tracking-wide truncate">{spec ? spec.shortName : 'Empty'}</span>
                    <span className="text-amber-300/85 text-[9px] font-display">{spec ? spec.opticLabel : ''}</span>
                  </div>
                  <div className="font-display text-xs font-bold tabular-nums leading-tight mt-0.5 text-white">
                    {spec ? (
                      <>
                        {slot.ammo}
                        <span className="text-[10px] font-normal text-white/50">/{slot.reserve}</span>
                      </>
                    ) : (
                      <span className="text-[10px] font-normal text-white/40">—</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
