import React, { useRef, useState } from 'react';
import { InputManager } from '../game/input';

interface TouchControlsProps {
  inputManager: InputManager;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ inputManager }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeTouchId = useRef<number | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    inputManager.virtualStick = { x: dx / maxR, y: dy / maxR };
  };

  const resetStick = () => {
    activeTouchId.current = null;
    setKnob({ x: 0, y: 0 });
    inputManager.virtualStick = { x: 0, y: 0 };
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-20 px-5 flex items-end justify-between pointer-events-none md:hidden">
      {/* Left Virtual Analog Stick */}
      <div
        ref={padRef}
        className="w-28 h-28 rounded-full bg-slate-950/45 border-2 border-white/25 relative pointer-events-auto touch-none"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          activeTouchId.current = t.identifier;
          updateStick(t.clientX, t.clientY);
        }}
        onTouchMove={(e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === activeTouchId.current) {
              updateStick(t.clientX, t.clientY);
            }
          }
        }}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
      >
        <div
          className="w-11 h-11 rounded-full bg-white/85 border-2 border-slate-900 shadow-lg absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="flex items-end gap-3 pointer-events-auto">
        <button
          type="button"
          onTouchStart={() => {
            inputManager.virtualSprint = true;
          }}
          onTouchEnd={() => {
            inputManager.virtualSprint = false;
          }}
          onTouchCancel={() => {
            inputManager.virtualSprint = false;
          }}
          className="w-12 h-12 rounded-full bg-sky-500/85 border-2 border-slate-950 text-slate-950 font-display font-extrabold text-xs shadow-lg active:scale-95"
        >
          CORRER
        </button>

        <button
          type="button"
          onTouchStart={() => {
            inputManager.virtualPass = true;
          }}
          onTouchEnd={() => {
            inputManager.virtualPass = false;
          }}
          onTouchCancel={() => {
            inputManager.virtualPass = false;
          }}
          className="w-14 h-14 rounded-full bg-emerald-400/90 border-2 border-slate-950 text-slate-950 font-display font-extrabold text-xs shadow-lg active:scale-95"
        >
          PASSAR
        </button>

        <button
          type="button"
          onTouchStart={() => {
            inputManager.virtualShoot = true;
          }}
          onTouchEnd={() => {
            inputManager.virtualShoot = false;
          }}
          onTouchCancel={() => {
            inputManager.virtualShoot = false;
          }}
          className="w-16 h-16 rounded-full bg-amber-400/95 border-2 border-slate-950 text-slate-950 font-display font-extrabold text-xs shadow-lg active:scale-95"
        >
          CHUTAR
        </button>
      </div>
    </div>
  );
};
