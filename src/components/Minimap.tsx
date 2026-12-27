import React, { useMemo } from 'react';
import { Maximize2 } from 'lucide-react';
import { getIslandSatelliteMapUrl, ISLAND_RADIUS } from '../game/terrain';
import { HudSnapshot } from '../game/types';

interface MinimapProps {
  hud: HudSnapshot;
  onOpenFullMap: () => void;
}

const MAP_SIZE = 104;
const HALF = MAP_SIZE / 2;
const WORLD_SPAN = ISLAND_RADIUS + 34;

function toMap(val: number): number {
  return HALF + (val / WORLD_SPAN) * HALF;
}

export const Minimap: React.FC<MinimapProps> = ({ hud, onOpenFullMap }) => {
  const mapUrl = useMemo(() => getIslandSatelliteMapUrl(), []);
  const px = toMap(hud.playerX);
  const py = toMap(hud.playerZ);
  const zx = toMap(hud.zoneCenterX);
  const zy = toMap(hud.zoneCenterZ);
  const zr = Math.max(1, (hud.zoneRadius / WORLD_SPAN) * HALF);

  const tx = toMap(hud.zoneTargetX);
  const ty = toMap(hud.zoneTargetZ);
  const tr = Math.max(1, (hud.zoneTargetRadius / WORLD_SPAN) * HALF);

  const arrowDeg = ((-hud.playerYaw * 180) / Math.PI) + 180;

  return (
    <div className="flex flex-col items-start gap-1 pointer-events-auto">
      <button
        type="button"
        onClick={onOpenFullMap}
        aria-label="Open full island map"
        title="Open full map (M)"
        className="group relative overflow-hidden rounded-lg border border-white/30 shadow-xl active:scale-[0.97] transition-transform cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
        style={{ width: MAP_SIZE, height: MAP_SIZE, backgroundColor: '#0c2738' }}
      >
        <svg width={MAP_SIZE} height={MAP_SIZE} viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}>
          {/* Satellite topographic island render (big island, circular river, center small island, 4 bridges, roads) */}
          <image href={mapUrl} x={0} y={0} width={MAP_SIZE} height={MAP_SIZE} preserveAspectRatio="none" />

          {/* Buildings */}
          {hud.buildingsOnMap.map((b, i) => {
            const bx = toMap(b.x);
            const by = toMap(b.z);
            const bw = Math.max(1.4, (b.w / WORLD_SPAN) * HALF);
            const bd = Math.max(1.4, (b.d / WORLD_SPAN) * HALF);
            return (
              <rect
                key={i}
                x={bx - bw / 2}
                y={by - bd / 2}
                width={bw}
                height={bd}
                fill="#f8fafc"
                opacity={0.78}
                transform={`rotate(${(-b.rot * 180) / Math.PI} ${bx} ${by})`}
              />
            );
          })}

          {/* Vehicles */}
          {hud.vehiclesOnMap.map((v, i) => {
            const vx = toMap(v.x);
            const vy = toMap(v.z);
            const color =
              v.type === 'sports'
                ? '#f87171'
                : v.type === 'jeep'
                  ? '#bef264'
                  : v.type === 'buggy'
                    ? '#fbbf24'
                    : v.type === 'suv'
                      ? '#e2e8f0'
                      : '#7dd3fc';
            return <rect key={`v${i}`} x={vx - 1.5} y={vy - 1.5} width={3.0} height={3.0} fill={color} stroke="#0c1218" strokeWidth={0.45} />;
          })}

          {/* Next safe zone ring */}
          <circle cx={tx} cy={ty} r={tr} fill="none" stroke="#f8fafc" strokeWidth={1} strokeDasharray="2.5 2" opacity={0.85} />

          {/* Current storm boundary */}
          <circle cx={zx} cy={zy} r={zr} fill="none" stroke="#38bdf8" strokeWidth={1.6} />

          {/* Golden Airdrop */}
          {hud.airdrop && (
            <rect
              x={toMap(hud.airdrop.x) - 2.6}
              y={toMap(hud.airdrop.z) - 2.6}
              width={5.2}
              height={5.2}
              fill="#fbbf24"
              stroke="#0f172a"
              strokeWidth={0.8}
            />
          )}

          {/* Custom tactical waypoint pin */}
          {hud.waypoint && (
            <g transform={`translate(${toMap(hud.waypoint.x)} ${toMap(hud.waypoint.z)})`}>
              <line x1={px - toMap(hud.waypoint.x)} y1={py - toMap(hud.waypoint.z)} x2={0} y2={0} stroke="#fde047" strokeWidth={0.9} strokeDasharray="2 2" opacity={0.7} />
              <circle r={3.2} fill="#facc15" stroke="#0c1218" strokeWidth={0.9} />
            </g>
          )}

          {/* Enemy pings */}
          {hud.enemiesOnMap.map((e, i) => (
            <circle
              key={`e${i}`}
              cx={toMap(e.x)}
              cy={toMap(e.z)}
              r={e.firing ? 2.5 : 1.8}
              fill={e.firing ? '#ef4444' : '#f97316'}
            />
          ))}

          {/* Player arrow */}
          <g transform={`translate(${px} ${py}) rotate(${arrowDeg})`}>
            <polygon points="0,-5 3.6,3.8 0,1.8 -3.6,3.8" fill="#fde047" stroke="#0f172a" strokeWidth={0.85} />
          </g>
        </svg>

        {/* Subtle expand affordance icon */}
        <span
          className="absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded bg-black/70 text-white/90 group-hover:text-amber-300"
          aria-hidden="true"
        >
          <Maximize2 className="w-3 h-3" />
        </span>
      </button>

      <div className="flex items-center gap-1.5 px-0.5 text-[10px] font-semibold tracking-wide text-white/95 drop-shadow tabular-nums pointer-events-none whitespace-nowrap">
        <span className="text-white/90">{hud.currentPoi}</span>
        <span aria-hidden="true" className="text-white/40">·</span>
        <span className={hud.inStorm ? 'text-sky-300' : hud.zoneShrinking ? 'text-amber-300' : 'text-white/85'}>
          {hud.inStorm ? 'Storm' : hud.zoneShrinking ? 'Closing' : `Z${hud.zonePhase}`} {hud.zoneTimer}s
        </span>
      </div>
    </div>
  );
};
