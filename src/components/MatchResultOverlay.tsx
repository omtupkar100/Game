import React from 'react';
import { RotateCcw, Home, Trophy } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface MatchResultOverlayProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onLobby: () => void;
}

export const MatchResultOverlay: React.FC<MatchResultOverlayProps> = ({
  hud,
  onPlayAgain,
  onLobby,
}) => {
  const won = hud.phase === 'victory';
  const mins = Math.floor(hud.survivalSeconds / 60);
  const secs = hud.survivalSeconds % 60;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/62 p-4 safe-pad">
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-[#101822]/95 p-6 text-white shadow-2xl">
        <div className="flex flex-col items-center text-center">
          {won && (
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <Trophy className="w-6 h-6" />
            </div>
          )}

          <div className="text-xs font-semibold tracking-wider text-white/60 tabular-nums">
            Rank #{hud.rank} of {hud.total}
          </div>

          <h2
            className={`mt-1 font-display text-4xl font-bold tracking-wider ${
              won ? 'text-amber-400' : 'text-red-400'
            }`}
          >
            {won ? 'BOOYAH!' : 'ELIMINATED'}
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-3 border-y border-white/10 py-4 text-center tabular-nums">
          <div>
            <div className="font-display text-xl font-bold text-white">{hud.kills}</div>
            <div className="text-[11px] text-white/60">Kills</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-amber-300">{hud.headshots}</div>
            <div className="text-[11px] text-white/60">Headshots</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-white">{hud.damageDealt}</div>
            <div className="text-[11px] text-white/60">Damage</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-white">
              {mins}:{secs.toString().padStart(2, '0')}
            </div>
            <div className="text-[11px] text-white/60">Survived</div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onLobby}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Lobby
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 font-display text-sm font-bold tracking-wide text-[#0c1218] transition hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
