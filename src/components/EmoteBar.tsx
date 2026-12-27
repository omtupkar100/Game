import React from 'react';
import {
  Hand,
  Heart,
  Music2,
  Pointer,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { EMOTE_OPTIONS, EmoteId } from '../game/types';

interface EmoteBarProps {
  activeEmote: EmoteId | null;
  onTriggerEmote: (id: EmoteId) => void;
  onClose?: () => void;
  compact?: boolean;
}

const EMOTE_ICONS: Record<EmoteId, React.ReactNode> = {
  point: <Pointer className="w-4 h-4" />,
  wave: <Hand className="w-4 h-4" />,
  dance: <Music2 className="w-4 h-4" />,
  salute: <ShieldCheck className="w-4 h-4" />,
  backflip: <Sparkles className="w-4 h-4" />,
  heart: <Heart className="w-4 h-4" />,
};

export const EmoteBar: React.FC<EmoteBarProps> = ({
  activeEmote,
  onTriggerEmote,
  onClose,
  compact = false,
}) => {
  return (
    <div
      className={`pointer-events-auto rounded-2xl border border-white/20 shadow-2xl ${
        compact ? 'p-1.5' : 'p-2.5'
      }`}
      style={{ backgroundColor: 'rgba(12, 18, 24, 0.9)' }}
    >
      {onClose && (
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-display text-xs font-bold tracking-wider text-amber-300 uppercase">
            Emotes
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emotes"
            className="rounded p-0.5 text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className={`grid gap-1.5 ${compact ? 'grid-cols-6' : 'grid-cols-3 sm:grid-cols-6'}`}>
        {EMOTE_OPTIONS.map((em) => {
          const isActive = activeEmote === em.id;
          return (
            <button
              key={em.id}
              type="button"
              onClick={() => onTriggerEmote(em.id)}
              title={em.name}
              aria-label={`Emote: ${em.name}`}
              className={`flex flex-col items-center justify-center rounded-xl border px-2 py-1.5 transition active:scale-95 cursor-pointer ${
                compact ? 'min-w-[44px]' : 'min-w-[58px]'
              } ${
                isActive
                  ? 'border-white text-white scale-[1.03]'
                  : 'border-white/15 text-white/85 hover:border-white/40 hover:text-white'
              }`}
              style={{
                backgroundColor: isActive ? `${em.accentHex}cc` : 'rgba(24, 34, 46, 0.85)',
              }}
            >
              <span style={{ color: isActive ? '#ffffff' : em.accentHex }}>
                {EMOTE_ICONS[em.id]}
              </span>
              {!compact && (
                <span className="mt-0.5 text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {em.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
