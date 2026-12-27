import { useEffect, useRef, useState } from 'react';
import { EmoteBar } from './components/EmoteBar';
import { FullMapModal } from './components/FullMapModal';
import { LobbyOverlay } from './components/LobbyOverlay';
import { MatchHud } from './components/MatchHud';
import { MatchResultOverlay } from './components/MatchResultOverlay';
import { TouchControls } from './components/TouchControls';
import { StrikeZoneEngine } from './game/engine';
import { loadSettings, loadStats, saveSettings } from './game/storage';
import { CareerStats, EmoteId, GameSettings, HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StrikeZoneEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<CareerStats>(() => loadStats());
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const engine = new StrikeZoneEngine(
        container,
        settings,
        (snapshot) => setHud(snapshot),
        () => {
          setStats(loadStats());
        }
      );
      engineRef.current = engine;
    } catch {
      setWebglError('3D graphics could not start on this device. Please try a modern browser with WebGL enabled.');
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard M toggles full island map, B toggles emotes, Escape closes overlays
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && (hud?.phase === 'playing' || hud?.phase === 'drop')) {
        e.preventDefault();
        setEmotesOpen(false);
        setMapOpen((prev) => {
          const next = !prev;
          if (next) engineRef.current?.releaseLock();
          return next;
        });
      } else if (e.code === 'KeyB' && hud?.phase === 'playing' && !hud.inVehicle && !mapOpen) {
        e.preventDefault();
        setEmotesOpen((prev) => {
          const next = !prev;
          if (next) engineRef.current?.releaseLock();
          return next;
        });
      } else if (e.code === 'Escape') {
        if (mapOpen) setMapOpen(false);
        if (emotesOpen) setEmotesOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.phase, hud?.inVehicle, mapOpen, emotesOpen]);

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  };

  const handleTriggerEmote = (emoteId: EmoteId) => {
    engineRef.current?.triggerEmote(emoteId);
    if (hud?.phase === 'playing') {
      setEmotesOpen(false);
    }
  };

  const handlePlay = () => {
    setMapOpen(false);
    setEmotesOpen(false);
    engineRef.current?.startMatch();
  };

  const handleExitToLobby = () => {
    setMapOpen(false);
    setEmotesOpen(false);
    engineRef.current?.returnToLobby();
  };

  const handleOpenMap = () => {
    setEmotesOpen(false);
    engineRef.current?.releaseLock();
    setMapOpen(true);
  };

  const handleToggleEmotes = () => {
    setEmotesOpen((prev) => {
      const next = !prev;
      if (next) engineRef.current?.releaseLock();
      return next;
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0c1218]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1218] p-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-[#141d28] p-6 text-white">
            <h1 className="font-display text-2xl font-bold text-amber-400">STRIKE ZONE</h1>
            <p className="mt-3 text-sm text-white/75">{webglError}</p>
          </div>
        </div>
      )}

      {/* Lobby View */}
      {hud?.phase === 'lobby' && (
        <LobbyOverlay
          stats={stats}
          settings={settings}
          activeEmote={hud.activeEmote}
          onUpdateSettings={handleUpdateSettings}
          onTriggerEmote={handleTriggerEmote}
          onPlay={handlePlay}
        />
      )}

      {/* Active Match HUD + Touch Controls */}
      {(hud?.phase === 'drop' || hud?.phase === 'playing') && (
        <>
          <MatchHud
            hud={hud}
            engineRef={engineRef}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            onOpenFullMap={handleOpenMap}
            onToggleEmotes={handleToggleEmotes}
            emotesOpen={emotesOpen}
            onExit={handleExitToLobby}
          />
          {emotesOpen && hud.phase === 'playing' && !hud.inVehicle && !mapOpen && (
            <div className="fixed inset-x-0 top-20 sm:top-16 z-30 flex justify-center px-4 pointer-events-none">
              <EmoteBar
                activeEmote={hud.activeEmote}
                onTriggerEmote={handleTriggerEmote}
                onClose={() => setEmotesOpen(false)}
              />
            </div>
          )}
          {!mapOpen && <TouchControls engineRef={engineRef} hud={hud} />}
          {mapOpen && (
            <FullMapModal
              hud={hud}
              onClose={() => setMapOpen(false)}
              onSetWaypoint={(pt) => engineRef.current?.setWaypoint(pt)}
            />
          )}
        </>
      )}

      {/* End-of-match Overlay */}
      {(hud?.phase === 'victory' || hud?.phase === 'eliminated') && (
        <MatchResultOverlay
          hud={hud}
          onPlayAgain={handlePlay}
          onLobby={handleExitToLobby}
        />
      )}
    </div>
  );
}
