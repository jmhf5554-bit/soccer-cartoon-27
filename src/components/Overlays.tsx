import React from 'react';
import { Play, RotateCcw, Trophy, Home } from 'lucide-react';
import { GoalBannerInfo, MatchStats, TeamPreset } from '../game/types';

interface GoalOverlayProps {
  banner: GoalBannerInfo;
}

export const GoalOverlay: React.FC<GoalOverlayProps> = ({ banner }) => {
  return (
    <div className="fixed inset-x-0 top-16 z-20 flex justify-center pointer-events-none px-4">
      <div className="animate-gol-pop text-center">
        <div
          className="inline-block px-8 py-3.5 rounded-3xl border-4 border-slate-950 shadow-2xl"
          style={{ backgroundColor: banner.teamColor }}
        >
          <div className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-white drop-shadow-[0_4px_0_rgba(15,23,42,0.85)]">
            GOOOOL!
          </div>
          <div className="mt-1 font-display font-bold text-sm sm:text-base text-slate-950 bg-white/95 rounded-xl px-3.5 py-1 inline-block">
            {banner.scorerName} · {banner.celebrationLabel}
          </div>
          {banner.team === 'home' && (
            <div className="mt-1 text-[11px] font-bold text-slate-950/85">
              Aperte A / Espaço / Chute para trocar comemoração
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onBackToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ onResume, onRestart, onBackToMenu }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#0D2137] border-2 border-white/15 p-6 shadow-2xl text-center">
        <h2 className="font-display font-extrabold text-2xl text-white">Jogo Pausado</h2>
        <p className="text-xs text-slate-300 mt-1">Aperte Start ou Esc para continuar</p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3.5 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Continuar
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar Partida
          </button>

          <button
            type="button"
            onClick={onBackToMenu}
            className="w-full py-3 px-5 rounded-2xl bg-white/5 hover:bg-white/15 text-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Trocar Times
          </button>
        </div>
      </div>
    </div>
  );
};

interface FullTimeModalProps {
  homeTeam: TeamPreset;
  awayTeam: TeamPreset;
  stats: MatchStats;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const FullTimeModal: React.FC<FullTimeModalProps> = ({
  homeTeam,
  awayTeam,
  stats,
  onPlayAgain,
  onBackToMenu,
}) => {
  const totalPoss = stats.homePossessionTicks + stats.awayPossessionTicks;
  const homePoss = totalPoss > 0 ? Math.round((stats.homePossessionTicks / totalPoss) * 100) : 50;
  const awayPoss = 100 - homePoss;

  const resultTitle =
    stats.homeGoals > stats.awayGoals
      ? 'Vitória!'
      : stats.homeGoals < stats.awayGoals
      ? 'Fim de Jogo'
      : 'Empate!';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#0D2137] border-2 border-white/15 p-6 shadow-2xl">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 text-amber-300 mb-2">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display font-extrabold text-3xl text-white">{resultTitle}</h2>
          <p className="text-xs text-slate-300 mt-1">Partida Rápida 5v5 Encerrada</p>
        </div>

        {/* Final Score Card */}
        <div className="mt-5 rounded-2xl bg-slate-900/80 border border-white/10 p-4 flex items-center justify-between">
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: homeTeam.primary }} />
              <span className="font-display font-bold text-sm text-white">{homeTeam.name}</span>
            </div>
            <span className="text-xs text-slate-400">Você</span>
          </div>

          <div className="font-display font-extrabold text-4xl text-amber-300 tabular-nums px-4">
            {stats.homeGoals} - {stats.awayGoals}
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="font-display font-bold text-sm text-white">{awayTeam.name}</span>
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: awayTeam.primary }} />
            </div>
            <span className="text-xs text-slate-400">CPU</span>
          </div>
        </div>

        {/* Match Stats */}
        <div className="mt-4 rounded-2xl bg-slate-900/55 border border-white/10 p-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between tabular-nums">
            <span className="font-bold text-white">{stats.homeShots}</span>
            <span className="text-xs text-slate-400">Finalizações</span>
            <span className="font-bold text-white">{stats.awayShots}</span>
          </div>
          <div className="flex items-center justify-between tabular-nums">
            <span className="font-bold text-white">{homePoss}%</span>
            <span className="text-xs text-slate-400">Posse de Bola</span>
            <span className="font-bold text-white">{awayPoss}%</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Jogar Novamente
          </button>

          <button
            type="button"
            onClick={onBackToMenu}
            className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Trocar Times
          </button>
        </div>
      </div>
    </div>
  );
};
