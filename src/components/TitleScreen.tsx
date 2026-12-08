import React from 'react';
import { Gamepad2, Keyboard, Play, Volume2, VolumeX } from 'lucide-react';
import { QualityPreset } from '../game/three/SceneController';
import { Difficulty, MatchConfig, TEAM_PRESETS } from '../game/types';
import { PlayerPortrait } from './PlayerPortrait';

interface TitleScreenProps {
  config: MatchConfig;
  onChangeConfig: (next: MatchConfig) => void;
  onStartMatch: () => void;
  controllerConnected: boolean;
  controllerName: string;
  muted: boolean;
  onToggleMute: () => void;
  quality: QualityPreset;
  onChangeQuality: (next: QualityPreset) => void;
}

const DURATIONS = [
  { label: '2 min', seconds: 120 },
  { label: '3 min', seconds: 180 },
  { label: '5 min', seconds: 300 },
];

const DIFFICULTIES: Array<{ label: string; value: Difficulty }> = [
  { label: 'Fácil', value: 'easy' },
  { label: 'Normal', value: 'normal' },
  { label: 'Difícil', value: 'hard' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  config,
  onChangeConfig,
  onStartMatch,
  controllerConnected,
  controllerName,
  muted,
  onToggleMute,
  quality,
  onChangeQuality,
}) => {
  const homeTeam = TEAM_PRESETS.find((t) => t.id === config.homeTeamId) ?? TEAM_PRESETS[0];
  const awayTeam = TEAM_PRESETS.find((t) => t.id === config.awayTeamId) ?? TEAM_PRESETS[1];

  const selectHome = (id: string) => {
    if (id === config.awayTeamId) {
      onChangeConfig({ ...config, homeTeamId: id, awayTeamId: config.homeTeamId });
    } else {
      onChangeConfig({ ...config, homeTeamId: id });
    }
  };

  const selectAway = (id: string) => {
    if (id === config.homeTeamId) {
      onChangeConfig({ ...config, awayTeamId: id, homeTeamId: config.awayTeamId });
    } else {
      onChangeConfig({ ...config, awayTeamId: id });
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 md:p-6 bg-slate-950/65">
      <div className="w-full max-w-4xl rounded-3xl bg-[#0D2137]/95 border-2 border-white/15 shadow-2xl overflow-hidden">
        {/* Top Header Strip */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0F355D] via-[#124578] to-[#0F355D] border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Futebol Cartoon 5v5
            </h1>
            <p className="text-xs sm:text-sm text-sky-200/85 mt-0.5">
              Jogo Rápido 5v5 · Goleiro + 4 na Linha · Ação Direta
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Gamepad2 className={`w-4 h-4 ${controllerConnected ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="hidden sm:inline truncate max-w-[190px]">
                {controllerConnected ? controllerName : 'Conecte um controle'}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Main 2-Column Lobby Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          {/* Left: Captain Portrait + Simple Controls */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <div className="flex-1">
              <PlayerPortrait team={homeTeam} />
            </div>

            {/* Clean Controls Reference */}
            <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" /> Controle
                </span>
                <span className="flex items-center gap-1.5 text-sky-300">
                  <Keyboard className="w-3.5 h-3.5" /> Teclado
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Mover</span>
                  <span className="font-semibold text-white">Analógico / WASD</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Passar / Trocar</span>
                  <span className="font-semibold text-white">A (X) / Espaço</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Chutar / Desarmar</span>
                  <span className="font-semibold text-white">B ou X / K</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Correr</span>
                  <span className="font-semibold text-white">RT (R2) / Shift</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Quick Match 5v5 Setup */}
          <div className="md:col-span-8 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Team Matchup Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Home Team */}
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-sky-300">Seu Time</span>
                    <span className="text-sm font-display font-bold text-white">{homeTeam.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {TEAM_PRESETS.map((t) => {
                      const active = t.id === config.homeTeamId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectHome(t.id)}
                          title={t.name}
                          className={`w-10 h-10 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center font-display font-extrabold text-xs ${
                            active
                              ? 'border-amber-400 scale-105 shadow-lg'
                              : 'border-white/20 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.primary, color: t.secondary }}
                        >
                          {t.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Away Team */}
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-orange-300">Adversário</span>
                    <span className="text-sm font-display font-bold text-white">{awayTeam.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {TEAM_PRESETS.map((t) => {
                      const active = t.id === config.awayTeamId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectAway(t.id)}
                          title={t.name}
                          className={`w-10 h-10 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center font-display font-extrabold text-xs ${
                            active
                              ? 'border-amber-400 scale-105 shadow-lg'
                              : 'border-white/20 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.primary, color: t.secondary }}
                        >
                          {t.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Match Duration & CPU Difficulty */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-4">
                  <span className="block text-xs font-bold text-slate-300 mb-2.5">Tempo da Partida</span>
                  <div className="grid grid-cols-3 gap-2">
                    {DURATIONS.map((d) => {
                      const active = config.durationSeconds === d.seconds;
                      return (
                        <button
                          key={d.seconds}
                          type="button"
                          onClick={() => onChangeConfig({ ...config, durationSeconds: d.seconds })}
                          className={`py-2 px-3 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-sky-500 text-slate-950 shadow-sm'
                              : 'bg-white/5 text-slate-200 hover:bg-white/15'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-4">
                  <span className="block text-xs font-bold text-slate-300 mb-2.5">Dificuldade da CPU</span>
                  <div className="grid grid-cols-3 gap-2">
                    {DIFFICULTIES.map((df) => {
                      const active = config.difficulty === df.value;
                      return (
                        <button
                          key={df.value}
                          type="button"
                          onClick={() => onChangeConfig({ ...config, difficulty: df.value })}
                          className={`py-2 px-3 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-amber-400 text-slate-950 shadow-sm'
                              : 'bg-white/5 text-slate-200 hover:bg-white/15'
                          }`}
                        >
                          {df.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3D Performance Mode */}
              <div className="rounded-2xl bg-slate-900/65 border border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="block text-xs font-bold text-slate-200">Desempenho 3D</span>
                  <span className="text-[11px] text-slate-400">
                    Modo Leve reduz sombras e resolução para rodar liso em PC fraco
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeQuality('lite')}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      quality === 'lite'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    PC Fraco (Leve)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeQuality('high')}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      quality === 'high'
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    Qualidade Alta
                  </button>
                </div>
              </div>
            </div>

            {/* Big Kickoff Button */}
            <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-300">
                {controllerConnected
                  ? 'Aperte A (ou X no PS) no controle para começar'
                  : 'Clique em Jogar ou aperte Espaço / Enter'}
              </div>

              <button
                type="button"
                onClick={onStartMatch}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-b from-[#FACC15] to-[#EAB308] hover:from-[#FDE047] hover:to-[#FACC15] text-slate-950 font-display font-extrabold text-lg tracking-tight shadow-lg shadow-amber-500/20 active:translate-y-0.5 transition-all flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                Jogar 5v5 Agora
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
