import React, { useMemo, useRef, useState } from 'react';
import { MapPin, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { BRIDGE_SPECS, getIslandSatelliteMapUrl, ISLAND_RADIUS, RIVER_RADIUS } from '../game/terrain';
import { HudSnapshot } from '../game/types';

interface FullMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetWaypoint: (pt: { x: number; z: number } | null) => void;
}

const VIEW_SIZE = 560;
const HALF = VIEW_SIZE / 2;
const WORLD_SPAN = ISLAND_RADIUS + 34;

function worldToSvg(val: number): number {
  return HALF + (val / WORLD_SPAN) * HALF;
}

function svgToWorld(px: number): number {
  return ((px - HALF) / HALF) * WORLD_SPAN;
}

export const FullMapModal: React.FC<FullMapModalProps> = ({ hud, onClose, onSetWaypoint }) => {
  const mapUrl = useMemo(() => getIslandSatelliteMapUrl(), []);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const px = worldToSvg(hud.playerX);
  const py = worldToSvg(hud.playerZ);
  const zx = worldToSvg(hud.zoneCenterX);
  const zy = worldToSvg(hud.zoneCenterZ);
  const zr = Math.max(2, (hud.zoneRadius / WORLD_SPAN) * HALF);

  const tx = worldToSvg(hud.zoneTargetX);
  const ty = worldToSvg(hud.zoneTargetZ);
  const tr = Math.max(2, (hud.zoneTargetRadius / WORLD_SPAN) * HALF);
  const arrowDeg = ((-hud.playerYaw * 180) / Math.PI) + 180;

  const wpDist = hud.waypoint
    ? Math.round(Math.hypot(hud.waypoint.x - hud.playerX, hud.waypoint.z - hud.playerZ))
    : null;

  const changeZoom = (next: number) => {
    const clamped = Math.max(1, Math.min(2.6, next));
    setZoom(clamped);
    if (clamped === 1) setPan({ x: 0, y: 0 });
    else {
      const limit = (VIEW_SIZE * (clamped - 1)) * 0.42;
      setPan((prev) => ({
        x: Math.max(-limit, Math.min(limit, prev.x)),
        y: Math.max(-limit, Math.min(limit, prev.y)),
      }));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    if (zoom > 1 && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const scale = VIEW_SIZE / Math.max(1, rect.width);
      const limit = (VIEW_SIZE * (zoom - 1)) * 0.46;
      setPan({
        x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx * scale)),
        y: Math.max(-limit, Math.min(limit, dragRef.current.origY + dy * scale)),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const wasTap = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasTap || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_SIZE;
    const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_SIZE;
    const ux = (sx - HALF - pan.x) / zoom + HALF;
    const uy = (sy - HALF - pan.y) / zoom + HALF;
    const wx = svgToWorld(ux);
    const wz = svgToWorld(uy);
    if (Math.hypot(wx, wz) <= ISLAND_RADIUS + 20) {
      onSetWaypoint({ x: wx, z: wz });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center p-3 sm:p-5 pointer-events-auto"
      style={{ backgroundColor: 'rgba(6, 12, 18, 0.92)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Full Island Map"
    >
      <div className="flex w-full max-w-[600px] flex-col gap-2.5 h-full max-h-[92vh] justify-center">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex flex-col">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-white leading-none">
              Island Map
            </h2>
            <span className="mt-1 text-[11px] text-white/65 tabular-nums">
              {hud.currentPoi} · {hud.alive} alive · {wpDist !== null ? `Pin ${wpDist}m` : 'Tap map to pin waypoint'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hud.waypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="flex h-10 items-center gap-1 rounded-lg border border-amber-400/40 px-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                style={{ backgroundColor: 'rgba(15, 25, 36, 0.9)' }}
              >
                <MapPin className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close full map"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white hover:border-amber-400 hover:text-amber-300 cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 25, 36, 0.92)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Full square interactive satellite map container */}
        <div
          className="relative w-full aspect-square max-h-[68vh] mx-auto overflow-hidden rounded-xl border border-white/25 shadow-2xl touch-none-strict"
          style={{ backgroundColor: '#0c2738' }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
            className="w-full h-full cursor-crosshair select-none"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <g transform={`translate(${HALF + pan.x} ${HALF + pan.y}) scale(${zoom}) translate(${-HALF} ${-HALF})`}>
              {/* High-resolution satellite island, river ring, center small island & 4 bridges */}
              <image href={mapUrl} x={0} y={0} width={VIEW_SIZE} height={VIEW_SIZE} preserveAspectRatio="none" />

              {/* Subtle circular river callout ring */}
              <circle
                cx={HALF}
                cy={HALF}
                r={(RIVER_RADIUS / WORLD_SPAN) * HALF}
                fill="none"
                stroke="#67e8f9"
                strokeWidth={0.9}
                strokeDasharray="4 6"
                opacity={0.35}
              />

              {/* Buildings */}
              {hud.buildingsOnMap.map((b, i) => {
                const bx = worldToSvg(b.x);
                const by = worldToSvg(b.z);
                const bw = Math.max(3.0, (b.w / WORLD_SPAN) * HALF);
                const bd = Math.max(3.0, (b.d / WORLD_SPAN) * HALF);
                return (
                  <rect
                    key={i}
                    x={bx - bw / 2}
                    y={by - bd / 2}
                    width={bw}
                    height={bd}
                    fill="#f8fafc"
                    stroke="#0f172a"
                    strokeWidth={0.4}
                    opacity={0.9}
                    transform={`rotate(${(-b.rot * 180) / Math.PI} ${bx} ${by})`}
                  />
                );
              })}

              {/* 4 Bridge directional labels */}
              {BRIDGE_SPECS.map((br) => {
                const rMid = (br.startR + br.endR) * 0.5;
                const bx = worldToSvg(Math.cos(br.angle) * rMid);
                const by = worldToSvg(Math.sin(br.angle) * rMid);
                return (
                  <g key={br.id} transform={`translate(${bx} ${by})`}>
                    <rect x={-16} y={-5.5} width={32} height={11} rx={2} fill="rgba(12,18,24,0.78)" />
                    <text textAnchor="middle" dominantBaseline="central" fill="#cbd5e1" fontSize="6.5" fontWeight="700">
                      BRIDGE
                    </text>
                  </g>
                );
              })}

              {/* Vehicles */}
              {hud.vehiclesOnMap.map((v, i) => {
                const vx = worldToSvg(v.x);
                const vy = worldToSvg(v.z);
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
                return (
                  <g key={`v${i}`} transform={`translate(${vx} ${vy})`}>
                    <rect x={-3.8} y={-3.8} width={7.6} height={7.6} rx={1.2} fill={color} stroke="#0f172a" strokeWidth={1} />
                  </g>
                );
              })}

              {/* Safe Zone target & current storm ring */}
              <circle cx={tx} cy={ty} r={tr} fill="none" stroke="#f8fafc" strokeWidth={2.0} strokeDasharray="7 5" opacity={0.92} />
              <circle cx={zx} cy={zy} r={zr} fill="none" stroke="#38bdf8" strokeWidth={3.0} />

              {/* Golden Airdrop */}
              {hud.airdrop && (
                <g transform={`translate(${worldToSvg(hud.airdrop.x)} ${worldToSvg(hud.airdrop.z)})`}>
                  <rect x={-7} y={-7} width={14} height={14} rx={2} fill="#fbbf24" stroke="#0c1218" strokeWidth={1.6} />
                  <text textAnchor="middle" dominantBaseline="central" fill="#0c1218" fontSize="8" fontWeight="900">A</text>
                </g>
              )}

              {/* POI labels across both Center Isle and Big Island */}
              {hud.poisOnMap.map((poi) => {
                const lx = worldToSvg(poi.x);
                const ly = worldToSvg(poi.z);
                const isCenter = poi.x === 0 && poi.z === 0;
                return (
                  <text
                    key={poi.name}
                    x={lx}
                    y={ly + (isCenter ? -10 : -8)}
                    textAnchor="middle"
                    fill={isCenter ? '#fde047' : '#ffffff'}
                    stroke="#071018"
                    strokeWidth={3.2}
                    paintOrder="stroke"
                    fontSize={isCenter ? '11.5' : '10'}
                    fontWeight="700"
                    className="font-display"
                  >
                    {poi.name}
                  </text>
                );
              })}

              {/* Enemy pings (firing or nearby) */}
              {hud.enemiesOnMap.map((e, i) => (
                <circle
                  key={`e${i}`}
                  cx={worldToSvg(e.x)}
                  cy={worldToSvg(e.z)}
                  r={e.firing ? 6.5 : 4.5}
                  fill={e.firing ? '#ef4444' : '#f97316'}
                  stroke="#0f172a"
                  strokeWidth={1.2}
                />
              ))}

              {/* Route line & Waypoint Pin */}
              {hud.waypoint && (
                <g>
                  <line
                    x1={px}
                    y1={py}
                    x2={worldToSvg(hud.waypoint.x)}
                    y2={worldToSvg(hud.waypoint.z)}
                    stroke="#fde047"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                    opacity={0.85}
                  />
                  <g transform={`translate(${worldToSvg(hud.waypoint.x)} ${worldToSvg(hud.waypoint.z)})`}>
                    <circle r={7.5} fill="#facc15" stroke="#0c1218" strokeWidth={1.8} />
                    <circle r={2.5} fill="#0c1218" />
                  </g>
                </g>
              )}

              {/* Player arrow with sightline cone */}
              <g transform={`translate(${px} ${py}) rotate(${arrowDeg})`}>
                <polygon points="0,-58 -24,-6 24,-6" fill="#fde047" opacity={0.14} />
                <polygon points="0,-13 9,10 0,5 -9,10" fill="#fde047" stroke="#0f172a" strokeWidth={2} />
              </g>
            </g>
          </svg>

          {/* Compass rose corners */}
          <span className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 font-display text-xs font-bold text-white/85 drop-shadow">N</span>
          <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 font-display text-xs font-bold text-white/75 drop-shadow">S</span>
          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-display text-xs font-bold text-white/75 drop-shadow">W</span>
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-display text-xs font-bold text-white/75 drop-shadow">E</span>

          {/* Zoom Controls */}
          <div className="absolute right-2.5 bottom-2.5 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => changeZoom(zoom + 0.5)}
              aria-label="Zoom in"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white hover:border-amber-400 cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.88)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => changeZoom(zoom - 0.5)}
              aria-label="Zoom out"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white hover:border-amber-400 cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 18, 24, 0.88)' }}
            >
              <Minus className="w-4 h-4" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => changeZoom(1)}
                aria-label="Reset zoom"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white hover:border-amber-400 cursor-pointer"
                style={{ backgroundColor: 'rgba(12, 18, 24, 0.88)' }}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Scale bar */}
          <div className="pointer-events-none absolute left-3 bottom-3 flex flex-col gap-0.5 text-[10px] font-semibold text-white/85 drop-shadow tabular-nums">
            <div className="h-[2px] w-14 bg-white/90" />
            <span>{Math.round(100 / zoom)}m · 1km Island</span>
          </div>
        </div>

        {/* Clean legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />You
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-400" />Sports
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-lime-300" />Jeep
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-300" />Truck
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-sky-400" />Storm
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-white" />Safe Zone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />Airdrop
          </span>
        </div>
      </div>
    </div>
  );
};
