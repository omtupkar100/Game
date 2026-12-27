import React, { useState } from 'react';
import { Settings, Smile, Volume2, VolumeX, X } from 'lucide-react';
import {
  CareerStats,
  CHARACTER_OPTIONS,
  EmoteId,
  GameSettings,
} from '../game/types';
import { EmoteBar } from './EmoteBar';
import { PWAInstallButton } from './PWAInstallButton';

interface LobbyOverlayProps {
  stats: CareerStats;
  settings: GameSettings;
  activeEmote: EmoteId | null;
  onUpdateSettings: (next: GameSettings) => void;
  onTriggerEmote: (id: EmoteId) => void;
  onPlay: () => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  stats,
  settings,
  activeEmote,
  onUpdateSettings,
  onTriggerEmote,
  onPlay,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);

  const activeChar = CHARACTER_OPTIONS.find((c) => c.id === settings.characterId) || CHARACTER_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none safe-pad">
      {/* Top gradient scrim for crisp contrast against sunlit sky */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{ background: 'linear-gradient(to bottom, rgba(12,18,24,0.72), transparent)' }}
      />
      {/* Bottom gradient scrim for grounded HUD readability */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56"
        style={{ background: 'linear-gradient(to top, rgba(12,18,24,0.88), transparent)' }}
      />

      {/* Minimal Top Bar */}
      <header className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-5 pointer-events-auto">
        <div className="flex flex-col">
          <span className="font-display text-xl sm:text-2xl font-bold tracking-wider text-white whitespace-nowrap shrink-0 leading-none">
            STRIKE ZONE
          </span>
          <span className="mt-1 text-[11px] text-white/75 tabular-nums">
            {activeChar.name} · {activeChar.role} · Drag to spin 360°
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setShowEmotes((v) => !v)}
            aria-label="Toggle emotes"
            title="Emotes"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border text-white transition cursor-pointer ${
              showEmotes ? 'border-amber-400 text-amber-300' : 'border-white/25 hover:border-white/50'
            }`}
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
          >
            <Smile className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 text-white transition hover:border-white/50 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 text-white transition hover:border-white/50 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Expandable Emote Bar centered near top-right/mid-bottom without hiding hero face */}
      {showEmotes && (
        <div className="relative flex justify-center px-4 pointer-events-none">
          <EmoteBar
            activeEmote={activeEmote}
            onTriggerEmote={(id) => onTriggerEmote(id)}
            onClose={() => setShowEmotes(false)}
          />
        </div>
      )}

      {/* Bottom Interactive Dock — 3 Character Cards + Callsign Left, Quick Emote + Play Right */}
      <footer className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-5 px-4 pb-4 sm:px-8 sm:pb-7 pointer-events-auto">
        <div className="flex flex-col gap-2.5">
          {/* All 3 Attached Character Selector Cards */}
          <div className="flex items-center gap-2">
            {CHARACTER_OPTIONS.map((ch) => {
              const selected = settings.characterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, characterId: ch.id })}
                  className={`group flex flex-col items-center rounded-xl border-2 p-1 transition active:scale-95 cursor-pointer w-[76px] sm:w-[86px] ${
                    selected ? 'scale-[1.04] shadow-lg' : 'border-white/20 opacity-85 hover:opacity-100 hover:border-white/45'
                  }`}
                  style={{
                    borderColor: selected ? ch.accentHex : undefined,
                    backgroundColor: selected ? 'rgba(20, 28, 38, 0.92)' : 'rgba(12, 18, 24, 0.78)',
                  }}
                >
                  <div className="relative w-full h-[64px] sm:h-[74px] overflow-hidden rounded-lg bg-[#1d2530]">
                    <img
                      src={ch.portraitUrl}
                      alt={ch.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span
                    className="mt-1 font-display text-[11px] font-bold tracking-wide leading-tight truncate max-w-full"
                    style={{ color: selected ? '#ffffff' : 'rgba(255,255,255,0.82)' }}
                  >
                    {ch.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Callsign + Career Stats Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={settings.callsign}
              maxLength={14}
              onChange={(e) => onUpdateSettings({ ...settings, callsign: e.target.value })}
              aria-label="Player callsign"
              className="w-32 rounded-lg border border-white/25 px-2.5 py-1 font-display text-xs font-semibold text-white outline-none focus:border-amber-400"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.78)' }}
            />
            <div className="flex items-center gap-2 text-[11px] text-white/75 tabular-nums">
              <span>Wins <strong className="text-white">{stats.wins}</strong></span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span>Kills <strong className="text-white">{stats.kills}</strong></span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span>Best <strong className="text-amber-300">#{stats.matches > 0 ? stats.bestRank : '—'}</strong></span>
            </div>
          </div>
        </div>

        {/* Quick Compact Emote Row + Primary PLAY Button */}
        <div className="flex flex-col items-stretch sm:items-end gap-2">
          {!showEmotes && (
            <div className="flex justify-center sm:justify-end">
              <EmoteBar activeEmote={activeEmote} onTriggerEmote={onTriggerEmote} compact />
            </div>
          )}
          <button
            type="button"
            onClick={onPlay}
            className="font-display rounded-xl bg-amber-500 px-12 py-3.5 text-lg font-bold tracking-widest text-[#0c1218] shadow-xl transition hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            PLAY
          </button>
        </div>
      </footer>

      {/* Settings & Controls Modal */}
      {showSettings && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#121a24] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Settings & Controls</h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="rounded-md p-1 text-white/65 hover:text-white cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-white/80">
                  <span>Aim Sensitivity</span>
                  <span className="font-display font-bold tabular-nums">{settings.sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => onUpdateSettings({ ...settings, sensitivity: parseFloat(e.target.value) })}
                  className="accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-sm text-white/90 cursor-pointer">
                <span>Touch Aim Assist</span>
                <input
                  type="checkbox"
                  checked={settings.autoFireAssist}
                  onChange={(e) => onUpdateSettings({ ...settings, autoFireAssist: e.target.checked })}
                  className="h-4 w-4 accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-sm text-white/90 cursor-pointer">
                <span>Sound Effects</span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-amber-500 cursor-pointer"
                />
              </label>

              <div className="border-t border-white/10 pt-3 text-xs leading-relaxed text-white/70">
                <div className="font-semibold text-white/90 mb-1">Controls</div>
                <div>Mobile: Left stick move · Drag right aim · Smile button Emotes · Drive/Swap buttons · Map tap zooms</div>
                <div className="mt-1">Desktop: WASD move/drive · Shift Nitro · B Emotes · M Map · F Drive/Swap · G Grenade · Q Gloo · E Heal · 1/2/3 Guns</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="mt-5 w-full rounded-lg bg-amber-500 py-2 text-sm font-bold text-[#0c1218] hover:bg-amber-400 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
