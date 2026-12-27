import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Flame,
  Heart,
  LogOut,
  RotateCw,
  Shield,
  Volume2,
  Bomb,
} from 'lucide-react';
import { StrikeZoneEngine } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  engineRef: React.RefObject<StrikeZoneEngine | null>;
  hud: HudSnapshot;
}

const JOY_RADIUS = 52;

export const TouchControls: React.FC<TouchControlsProps> = ({ engineRef, hud }) => {
  const [joyActive, setJoyActive] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });
  const [fireHeld, setFireHeld] = useState(false);

  const driveRef = useRef({ steer: 0, throttle: 0, boost: false });
  const syncDrive = (patch: Partial<typeof driveRef.current>) => {
    driveRef.current = { ...driveRef.current, ...patch };
    engineRef.current?.setTouchDrive(driveRef.current.steer, driveRef.current.throttle, driveRef.current.boost);
  };

  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    joyPointerId.current = e.pointerId;
    joyCenter.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyActive(true);
    updateJoy(e.clientX, e.clientY);
  };

  const updateJoy = (cx: number, cy: number) => {
    const dx = cx - joyCenter.current.x;
    const dy = cy - joyCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(JOY_RADIUS, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky });
    const nx = kx / JOY_RADIUS;
    const ny = -ky / JOY_RADIUS;
    engineRef.current?.setTouchMove(nx, ny, ny > 0.85);
  };

  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY);
  };

  const onJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0, false);
  };

  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    engineRef.current?.addTouchLook(dx, dy);
  };

  const onLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  const startFire = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setFireHeld(true);
    engineRef.current?.setTouchFire(true);
  };
  const stopFire = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setFireHeld(false);
    engineRef.current?.setTouchFire(false);
  };

  // --- Vehicle Driving Controls ---
  if (hud.phase === 'playing' && hud.inVehicle) {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none touch-none-strict safe-pad">
        {/* Right-half touch camera drag */}
        <div
          className="pointer-events-none [@media(pointer:coarse)]:pointer-events-auto absolute right-0 top-0 bottom-0 w-1/2 touch-none-strict"
          onPointerDown={(e) => { if (e.pointerType === 'touch') onLookDown(e); }}
          onPointerMove={onLookMove}
          onPointerUp={onLookUp}
          onPointerCancel={onLookUp}
        />

        {/* Left Thumb: Steer Left / Right */}
        <div className="pointer-events-auto absolute bottom-6 left-4 sm:bottom-8 sm:left-9 flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); syncDrive({ steer: -1 }); }}
            onPointerUp={(e) => { e.stopPropagation(); syncDrive({ steer: 0 }); }}
            onPointerCancel={() => syncDrive({ steer: 0 })}
            onPointerLeave={() => syncDrive({ steer: 0 })}
            aria-label="Steer Left"
            className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/40 bg-[#0c1218]/72 text-white active:scale-95 active:bg-amber-500/80 active:text-[#0c1218] transition-transform cursor-pointer"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); syncDrive({ steer: 1 }); }}
            onPointerUp={(e) => { e.stopPropagation(); syncDrive({ steer: 0 }); }}
            onPointerCancel={() => syncDrive({ steer: 0 })}
            onPointerLeave={() => syncDrive({ steer: 0 })}
            aria-label="Steer Right"
            className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/40 bg-[#0c1218]/72 text-white active:scale-95 active:bg-amber-500/80 active:text-[#0c1218] transition-transform cursor-pointer"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>

        {/* Right Thumb: Exit, Horn, Nitro, Brake, Gas */}
        <div className="pointer-events-auto absolute bottom-6 right-4 sm:bottom-7 sm:right-9 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerHorn()}
              aria-label="Horn"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-[#0c1218]/72 text-white active:scale-95 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              aria-label="Exit Vehicle"
              className="flex h-11 px-3 items-center justify-center gap-1 rounded-full border border-red-400/60 bg-red-600/75 text-xs font-bold text-white active:scale-95 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>

          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); syncDrive({ throttle: -1 }); }}
              onPointerUp={(e) => { e.stopPropagation(); syncDrive({ throttle: 0 }); }}
              onPointerCancel={() => syncDrive({ throttle: 0 })}
              onPointerLeave={() => syncDrive({ throttle: 0 })}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-red-400/60 bg-[#0c1218]/75 text-xs font-bold text-red-200 active:scale-95 active:bg-red-500/80 active:text-white cursor-pointer"
            >
              Brake
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); syncDrive({ boost: true, throttle: 1 }); }}
              onPointerUp={(e) => { e.stopPropagation(); syncDrive({ boost: false, throttle: 0 }); }}
              onPointerCancel={() => syncDrive({ boost: false, throttle: 0 })}
              onPointerLeave={() => syncDrive({ boost: false, throttle: 0 })}
              className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border-2 border-sky-400/70 bg-sky-500/35 text-[10px] font-bold text-sky-100 active:scale-95 active:bg-sky-500/80 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Nitro
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.stopPropagation(); syncDrive({ throttle: 1 }); }}
              onPointerUp={(e) => { e.stopPropagation(); syncDrive({ throttle: 0 }); }}
              onPointerCancel={() => syncDrive({ throttle: 0 })}
              onPointerLeave={() => syncDrive({ throttle: 0 })}
              className="flex h-20 w-16 items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-500/85 font-display text-sm font-bold text-[#0c1218] active:scale-95 cursor-pointer"
            >
              GAS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- On-Foot Combat & Drop Controls ---
  return (
    <div className="fixed inset-0 z-20 pointer-events-none touch-none-strict safe-pad">
      <div
        className="pointer-events-none [@media(pointer:coarse)]:pointer-events-auto absolute right-0 top-0 bottom-0 w-1/2 touch-none-strict"
        onPointerDown={(e) => { if (e.pointerType === 'touch') onLookDown(e); }}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Left virtual thumbstick */}
      <div
        className="pointer-events-auto absolute bottom-5 left-4 sm:bottom-9 sm:left-9 flex items-center justify-center rounded-full border-2 touch-none-strict"
        style={{
          width: 112,
          height: 112,
          borderColor: joyActive ? 'rgba(251, 191, 36, 0.7)' : 'rgba(255, 255, 255, 0.25)',
          backgroundColor: 'rgba(12, 18, 24, 0.34)',
        }}
        onPointerDown={onJoyDown}
        onPointerMove={onJoyMove}
        onPointerUp={onJoyUp}
        onPointerCancel={onJoyUp}
      >
        <div
          className="rounded-full border-2 border-white/80 shadow-md"
          style={{
            width: 46,
            height: 46,
            backgroundColor: joyActive ? 'rgba(245, 158, 11, 0.85)' : 'rgba(255, 255, 255, 0.35)',
            transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
          }}
        />
      </div>

      {hud.phase === 'drop' ? (
        <div className="pointer-events-auto absolute bottom-10 right-8 flex flex-col items-end gap-3">
          <div className="font-display text-sm font-bold text-amber-300 drop-shadow tabular-nums">
            Altitude {hud.dropAltitude}m
          </div>
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); engineRef.current?.setFastDive(true); }}
            onPointerUp={(e) => { e.stopPropagation(); engineRef.current?.setFastDive(false); }}
            onPointerCancel={() => engineRef.current?.setFastDive(false)}
            onPointerLeave={() => engineRef.current?.setFastDive(false)}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-full border-2 border-amber-300 bg-amber-500/85 text-[#0c1218] shadow-xl active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowDown className="w-6 h-6" />
            <span className="text-[11px] font-bold">Dive</span>
          </button>
        </div>
      ) : (
        <>
          {/* Secondary Left-Thumb Fire */}
          <button
            type="button"
            onPointerDown={startFire}
            onPointerUp={stopFire}
            onPointerCancel={stopFire}
            onPointerLeave={stopFire}
            aria-label="Fire"
            className="pointer-events-auto absolute left-5 bottom-[146px] sm:left-11 sm:bottom-[172px] flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/35 text-white active:scale-95 transition-transform cursor-pointer"
            style={{ backgroundColor: fireHeld ? 'rgba(239, 68, 68, 0.9)' : 'rgba(12, 18, 24, 0.55)' }}
          >
            <Crosshair className="w-5 h-5" />
          </button>

          {/* Tactical Utility Items: Medkit, Gloo Wall, Frag Grenade */}
          <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-5 flex items-center gap-2 sm:left-[176px] sm:translate-x-0 sm:bottom-8">
            <button
              type="button"
              onClick={() => engineRef.current?.triggerMedkit()}
              disabled={hud.medkits <= 0}
              className="flex h-11 w-11 flex-col items-center justify-center rounded-xl border border-emerald-400/50 text-emerald-200 disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 24, 22, 0.74)' }}
              aria-label="Use Medkit"
            >
              <Heart className="w-3.5 h-3.5 fill-emerald-400/40" />
              <span className="font-display text-[10px] font-bold tabular-nums">{hud.medkits}</span>
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.triggerGlooWall()}
              disabled={hud.glooWalls <= 0}
              className="flex h-11 w-11 flex-col items-center justify-center rounded-xl border border-sky-400/60 text-sky-200 disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 24, 38, 0.78)' }}
              aria-label="Deploy Gloo Wall"
            >
              <Shield className="w-3.5 h-3.5 fill-sky-400/35" />
              <span className="font-display text-[10px] font-bold tabular-nums">{hud.glooWalls}</span>
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.triggerGrenade()}
              disabled={hud.grenades <= 0}
              className="flex h-11 w-11 flex-col items-center justify-center rounded-xl border border-red-400/60 text-red-200 disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: 'rgba(38, 16, 16, 0.76)' }}
              aria-label="Throw Grenade"
            >
              <Bomb className="w-3.5 h-3.5" />
              <span className="font-display text-[10px] font-bold tabular-nums">{hud.grenades}</span>
            </button>
          </div>

          {/* Right Thumb Tactical Action Cluster */}
          <div className="pointer-events-auto absolute right-3 bottom-4 sm:right-8 sm:bottom-8 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleAds()}
                className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 text-white active:scale-95 transition-transform cursor-pointer ${
                  hud.isAds ? 'border-amber-400 bg-amber-500/80 text-[#0c1218]' : 'border-white/35 bg-[#0c1218]/65'
                }`}
                aria-label="Scope"
              >
                <Crosshair className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.triggerJump()}
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/35 bg-[#0c1218]/65 text-[11px] font-bold text-white active:scale-95 transition-transform cursor-pointer"
              >
                Jump
              </button>
            </div>

            <div className="flex items-end gap-3">
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerReload()}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-[#0c1218]/65 text-white active:scale-95 transition-transform cursor-pointer"
                  aria-label="Reload"
                >
                  <RotateCw className={`w-4 h-4 ${hud.reloading ? 'animate-spin text-amber-300' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleCrouch()}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border text-[10px] font-bold active:scale-95 transition-transform cursor-pointer ${
                    hud.isCrouching ? 'border-amber-400 bg-amber-500/80 text-[#0c1218]' : 'border-white/35 bg-[#0c1218]/65 text-white'
                  }`}
                >
                  {hud.isCrouching ? 'Low' : 'Crouch'}
                </button>
              </div>

              <button
                type="button"
                onPointerDown={startFire}
                onPointerUp={stopFire}
                onPointerCancel={stopFire}
                onPointerLeave={stopFire}
                aria-label="Fire"
                className="flex h-[74px] w-[74px] sm:h-[82px] sm:w-[82px] flex-col items-center justify-center rounded-full border-2 shadow-xl active:scale-95 transition-transform cursor-pointer"
                style={{
                  borderColor: fireHeld ? '#fef08a' : 'rgba(251, 191, 36, 0.85)',
                  backgroundColor: fireHeld ? 'rgba(234, 88, 12, 0.94)' : 'rgba(245, 158, 11, 0.82)',
                  color: '#0c1218',
                }}
              >
                <Crosshair className="w-7 h-7" />
                <span className="font-display text-[11px] font-bold tracking-wide">FIRE</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
