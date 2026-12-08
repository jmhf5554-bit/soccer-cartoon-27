import React from 'react';
import { Camera, Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { CameraPreset } from '../game/three/SceneController';
import { HudSnapshot, TeamPreset } from '../game/types';

interface ScoreboardHUDProps {
  hud: HudSnapshot;
  homeTeam: TeamPreset;
  awayTeam: TeamPreset;
  cameraPreset: CameraPreset;
  onCycleCamera: () => void;
  onPause: () => void;
  onToggleMute: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const CAMERA_LABELS: Record<CameraPreset, string> = {
  broadcast: 'Transmissão',
  close: 'Aproximada',
  wide: 'Panorâmica',
};

export const ScoreboardHUD: React.FC<ScoreboardHUDProps> = ({
  hud,
  homeTeam,
  awayTeam,
  cameraPreset,
  onCycleCamera,
  onPause,
  onToggleMute,
}) => {
  return (
    <>
      {/* Top Broadcast Scoreboard */}
      <div className="fixed top-3 inset-x-0 z-10 px-4 flex items-center justify-between pointer-events-none">
        {/* Left: Active Controller status or Career Pro live tracker */}
        <div className="hidden sm:flex items-center gap-2 pointer-events-auto bg-slate-950/85 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200">
          <Gamepad2 className={`w-4 h-4 ${hud.controllerConnected ? 'text-emerald-400' : 'text-slate-400'}`} />
          {hud.mode === 'career' && hud.careerPerf ? (
            <span className="tabular-nums">
              <strong className="text-amber-300">{hud.activePlayerName}</strong> · Nota{' '}
              <strong className="text-sky-300">{hud.careerPerf.rating.toFixed(1)}</strong> ·{' '}
              {hud.careerPerf.goals}G {hud.careerPerf.assists}A
            </span>
          ) : (
            <span>{hud.controllerConnected ? hud.controllerName : 'Teclado'}</span>
          )}
        </div>

        {/* Center: Scoreboard */}
        <div className="mx-auto flex items-center bg-slate-950/92 border-2 border-white/20 rounded-2xl shadow-xl overflow-hidden pointer-events-auto">
          {/* Home Team */}
          <div className="flex items-center gap-2.5 pl-3.5 pr-3 py-1.5">
            <span
              className="w-3.5 h-3.5 rounded-sm border border-white/50 shrink-0"
              style={{ backgroundColor: homeTeam.primary }}
            />
            <span className="font-display font-extrabold text-sm tracking-wide text-white">
              {homeTeam.shortName}
            </span>
            <span className="font-display font-extrabold text-xl text-amber-300 tabular-nums ml-1">
              {hud.homeScore}
            </span>
          </div>

          {/* Clock */}
          <div className="px-3.5 py-1.5 bg-slate-800/95 border-x border-white/15 font-display font-extrabold text-base text-white tabular-nums">
            {formatClock(hud.timeRemaining)}
          </div>

          {/* Away Team */}
          <div className="flex items-center gap-2.5 pl-3 pr-3.5 py-1.5">
            <span className="font-display font-extrabold text-xl text-amber-300 tabular-nums mr-1">
              {hud.awayScore}
            </span>
            <span className="font-display font-extrabold text-sm tracking-wide text-white">
              {awayTeam.shortName}
            </span>
            <span
              className="w-3.5 h-3.5 rounded-sm border border-white/50 shrink-0"
              style={{ backgroundColor: awayTeam.primary }}
            />
          </div>
        </div>

        {/* Right: Camera, Sound & Pause */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onCycleCamera}
            title="Alternar Câmera 3D"
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-sky-300" />
            <span>{CAMERA_LABELS[cameraPreset]}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
            className="p-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white transition-colors cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pausar jogo"
            className="p-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Compact Controls Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none hidden md:flex items-center gap-4 px-4 py-1.5 rounded-xl bg-slate-950/85 border border-white/12 text-xs text-slate-200 whitespace-nowrap">
        {hud.inputMode === 'gamepad' ? (
          <>
            <span>
              <strong className="text-amber-300">Analógico</strong> Mover
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-emerald-300">A / Cross</strong>{' '}
              {hud.mode === 'career' ? 'Pedir Passe / Passar' : 'Passar / Trocar'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-rose-300">B ou X</strong> Chutar / Desarmar
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-sky-300">RT / R2</strong> Correr
            </span>
          </>
        ) : (
          <>
            <span>
              <strong className="text-amber-300">WASD / Setas</strong> Mover
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-emerald-300">Espaço</strong>{' '}
              {hud.mode === 'career' ? 'Pedir Passe / Passar' : 'Passar / Trocar'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-rose-300">K / X</strong> Chutar / Desarmar
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-sky-300">Shift</strong> Correr
            </span>
          </>
        )}
      </div>
    </>
  );
};
