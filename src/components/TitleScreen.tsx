import React, { useEffect, useState } from 'react';
import { Gamepad2, Keyboard, Play, Trophy, UserCheck, Volume2, VolumeX } from 'lucide-react';
import { QualityPreset } from '../game/renderer2d';
import {
  CareerAttributes,
  CareerPosition,
  CareerSave,
  Difficulty,
  GameMode,
  HairStyle,
  LEAGUES,
  LeagueId,
  MatchConfig,
  TEAM_PRESETS,
  TransferOffer,
} from '../game/types';
import { CareerPanel } from './CareerPanel';
import { PlayerPortrait } from './PlayerPortrait';

interface TitleScreenProps {
  mode: GameMode;
  onChangeMode: (next: GameMode) => void;
  config: MatchConfig;
  onChangeConfig: (next: MatchConfig) => void;
  onStartMatch: () => void;
  careerSave: CareerSave | null;
  onCreateCareer: (params: {
    playerName: string;
    playerNumber: number;
    position: CareerPosition;
    appearance: { skin: string; hairColor: string; hairStyle: HairStyle };
    league: LeagueId;
    clubId: string;
  }) => void;
  onStartCareerMatch: () => void;
  onUpgradeStat: (key: keyof CareerAttributes) => void;
  onAcceptOffer: (offer: TransferOffer) => void;
  onStartNextSeason: () => void;
  onResetCareer: () => void;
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
  mode,
  onChangeMode,
  config,
  onChangeConfig,
  onStartMatch,
  careerSave,
  onCreateCareer,
  onStartCareerMatch,
  onUpgradeStat,
  onAcceptOffer,
  onStartNextSeason,
  onResetCareer,
  controllerConnected,
  controllerName,
  muted,
  onToggleMute,
  quality,
  onChangeQuality,
}) => {
  const homeTeam = TEAM_PRESETS.find((t) => t.id === config.homeTeamId) ?? TEAM_PRESETS[0];
  const awayTeam = TEAM_PRESETS.find((t) => t.id === config.awayTeamId) ?? TEAM_PRESETS[1];

  const [homeLeague, setHomeLeague] = useState<LeagueId>(homeTeam.league);
  const [awayLeague, setAwayLeague] = useState<LeagueId>(awayTeam.league);

  useEffect(() => {
    setHomeLeague(homeTeam.league);
  }, [homeTeam.league]);

  useEffect(() => {
    setAwayLeague(awayTeam.league);
  }, [awayTeam.league]);

  const homeLeagueTeams = TEAM_PRESETS.filter((t) => t.league === homeLeague);
  const awayLeagueTeams = TEAM_PRESETS.filter((t) => t.league === awayLeague);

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

  const handleChangeHomeLeague = (leagueId: LeagueId) => {
    setHomeLeague(leagueId);
    const candidates = TEAM_PRESETS.filter((t) => t.league === leagueId);
    const nextTeam = candidates.find((t) => t.id !== config.awayTeamId) ?? candidates[0];
    if (nextTeam) {
      selectHome(nextTeam.id);
    }
  };

  const handleChangeAwayLeague = (leagueId: LeagueId) => {
    setAwayLeague(leagueId);
    const candidates = TEAM_PRESETS.filter((t) => t.league === leagueId);
    const nextTeam = candidates.find((t) => t.id !== config.homeTeamId) ?? candidates[0];
    if (nextTeam) {
      selectAway(nextTeam.id);
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-3 md:p-6 bg-slate-950/65 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl bg-[#0D2137]/95 border-2 border-white/15 shadow-2xl overflow-hidden my-auto">
        {/* Top Header Strip */}
        <div className="px-5 sm:px-6 py-3.5 bg-gradient-to-r from-[#0F355D] via-[#124578] to-[#0F355D] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Futebol Cartoon 5v5
            </h1>
            <p className="text-xs sm:text-sm text-sky-200/85 mt-0.5">
              Brasileirão · Premier League · LaLiga
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-950/75 border border-white/10">
            <button
              type="button"
              onClick={() => onChangeMode('quick')}
              className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'quick' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Jogo Rápido 5v5
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('career')}
              className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'career' ? 'bg-sky-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Carreira de Jogador
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Gamepad2 className={`w-4 h-4 ${controllerConnected ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="hidden lg:inline truncate max-w-[160px]">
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

        {mode === 'career' ? (
          <CareerPanel
            save={careerSave}
            durationSeconds={config.durationSeconds}
            difficulty={config.difficulty}
            quality={quality}
            onChangeDuration={(seconds) => onChangeConfig({ ...config, durationSeconds: seconds })}
            onChangeDifficulty={(difficulty) => onChangeConfig({ ...config, difficulty })}
            onChangeQuality={onChangeQuality}
            onCreateCareer={onCreateCareer}
            onStartCareerMatch={onStartCareerMatch}
            onUpgradeStat={onUpgradeStat}
            onAcceptOffer={onAcceptOffer}
            onStartNextSeason={onStartNextSeason}
            onResetCareer={onResetCareer}
          />
        ) : (
        /* Main 2-Column Quick Match Lobby Body */
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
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
          <div className="md:col-span-8 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              {/* Team & League Matchup Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Home Team */}
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-300">Seu Time</span>
                    <span className="text-sm font-display font-bold text-white truncate">{homeTeam.name}</span>
                  </div>

                  {/* League Tabs */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/70">
                    {LEAGUES.map((lg) => {
                      const active = homeLeague === lg.id;
                      return (
                        <button
                          key={lg.id}
                          type="button"
                          onClick={() => handleChangeHomeLeague(lg.id)}
                          className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                            active ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {lg.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Club Swatches */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {homeLeagueTeams.map((t) => {
                      const active = t.id === config.homeTeamId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectHome(t.id)}
                          title={t.name}
                          className={`h-9 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center font-display font-extrabold text-xs whitespace-nowrap ${
                            active
                              ? 'border-amber-400 scale-[1.03] shadow-lg'
                              : 'border-white/15 opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.primary, color: t.textOnPrimary }}
                        >
                          {t.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Away Team */}
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-orange-300">Adversário</span>
                    <span className="text-sm font-display font-bold text-white truncate">{awayTeam.name}</span>
                  </div>

                  {/* League Tabs */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/70">
                    {LEAGUES.map((lg) => {
                      const active = awayLeague === lg.id;
                      return (
                        <button
                          key={lg.id}
                          type="button"
                          onClick={() => handleChangeAwayLeague(lg.id)}
                          className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                            active ? 'bg-orange-400 text-slate-950' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {lg.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Club Swatches */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {awayLeagueTeams.map((t) => {
                      const active = t.id === config.awayTeamId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectAway(t.id)}
                          title={t.name}
                          className={`h-9 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center font-display font-extrabold text-xs whitespace-nowrap ${
                            active
                              ? 'border-amber-400 scale-[1.03] shadow-lg'
                              : 'border-white/15 opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.primary, color: t.textOnPrimary }}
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
                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5">
                  <span className="block text-xs font-bold text-slate-300 mb-2">Tempo da Partida</span>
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

                <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5">
                  <span className="block text-xs font-bold text-slate-300 mb-2">Dificuldade da CPU</span>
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

              {/* 2D Graphics Quality Mode */}
              <div className="rounded-2xl bg-slate-900/65 border border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="block text-xs font-bold text-slate-200">Desempenho Gráfico 2D</span>
                  <span className="text-[11px] text-slate-400">
                    Modo Leve otimiza resolução e torcida para rodar liso em PC fraco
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
        )}
      </div>
    </div>
  );
};
