import React, { useState } from 'react';
import { ArrowUpRight, Play, Plus, RotateCcw, Trophy } from 'lucide-react';
import {
  POSITION_LABELS,
  POSITION_SHORT,
  TOTAL_SEASON_ROUNDS,
  computeOvr,
  sortStandings,
} from '../game/career';
import { QualityPreset } from '../game/three/SceneController';
import {
  CareerAttributes,
  CareerPosition,
  CareerSave,
  Difficulty,
  HairStyle,
  LEAGUES,
  LeagueId,
  TEAM_PRESETS,
  TransferOffer,
} from '../game/types';
import { PlayerPortrait } from './PlayerPortrait';

interface CareerPanelProps {
  save: CareerSave | null;
  durationSeconds: number;
  difficulty: Difficulty;
  quality: QualityPreset;
  onChangeDuration: (seconds: number) => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  onChangeQuality: (q: QualityPreset) => void;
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
}

const SKIN_OPTIONS = ['#F6C69B', '#E5A876', '#C68652', '#8D5524'];
const HAIR_COLORS = ['#2A1B12', '#171717', '#5C3824', '#B45309', '#EAB308'];
const HAIR_STYLES: Array<{ value: HairStyle; label: string }> = [
  { value: 'curly', label: 'Cacheado' },
  { value: 'spiky', label: 'Espetado' },
  { value: 'short', label: 'Curto' },
  { value: 'mohawk', label: 'Moicano' },
  { value: 'fade', label: 'Degradê' },
];
const NUMBER_OPTIONS = [7, 9, 10, 11, 20];
const ATTR_ITEMS: Array<{ key: keyof CareerAttributes; label: string }> = [
  { key: 'pace', label: 'Ritmo' },
  { key: 'shooting', label: 'Chute' },
  { key: 'passing', label: 'Passe' },
  { key: 'physical', label: 'Físico' },
];

export const CareerPanel: React.FC<CareerPanelProps> = ({
  save,
  durationSeconds,
  difficulty,
  quality,
  onChangeDuration,
  onChangeDifficulty,
  onChangeQuality,
  onCreateCareer,
  onStartCareerMatch,
  onUpgradeStat,
  onAcceptOffer,
  onStartNextSeason,
  onResetCareer,
}) => {
  const [name, setName] = useState('JUNIOR');
  const [num, setNum] = useState(10);
  const [position, setPosition] = useState<CareerPosition>('FWD');
  const [skin, setSkin] = useState('#E5A876');
  const [hairColor, setHairColor] = useState('#2A1B12');
  const [hairStyle, setHairStyle] = useState<HairStyle>('curly');
  const [league, setLeague] = useState<LeagueId>('brasileirao');
  const [clubId, setClubId] = useState('flamengo');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!save) {
    const leagueClubs = TEAM_PRESETS.filter((t) => t.league === league);
    const selectedClub = leagueClubs.find((t) => t.id === clubId) ?? leagueClubs[0];

    const handleSelectLeague = (nextLg: LeagueId) => {
      setLeague(nextLg);
      const first = TEAM_PRESETS.find((t) => t.league === nextLg);
      if (first) setClubId(first.id);
    };

    return (
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left: Live Player Preview */}
        <div className="md:col-span-4 flex flex-col gap-3.5">
          <div className="flex-1">
            <PlayerPortrait
              team={selectedClub}
              playerName={name.trim().toUpperCase() || 'CRAQUE'}
              playerNumber={num}
              appearance={{ skin, hairColor, hairStyle }}
            />
          </div>
          <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 text-xs text-slate-300 space-y-1.5">
            <div className="font-bold text-amber-300">Como funciona a Carreira</div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              Você controla só o seu craque no 5v5. Aperte <strong className="text-white">A / Espaço</strong> para pedir passe aos colegas, evolua atributos e receba propostas entre ligas.
            </p>
          </div>
        </div>

        {/* Right: Create Player Form */}
        <div className="md:col-span-8 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            {/* Name, Number & Position */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5 rounded-2xl bg-slate-900/65 border border-white/10 p-3">
                <label htmlFor="career-player-name" className="block text-xs font-bold text-slate-300 mb-1.5">
                  Nome do Craque
                </label>
                <input
                  id="career-player-name"
                  type="text"
                  maxLength={12}
                  value={name}
                  onChange={(e) => setName(e.target.value.toUpperCase())}
                  placeholder="SEU NOME"
                  className="w-full rounded-xl bg-slate-950/90 border border-white/15 px-3 py-1.5 text-sm font-display font-bold text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-7 rounded-2xl bg-slate-900/65 border border-white/10 p-3">
                <span className="block text-xs font-bold text-slate-300 mb-1.5">Posição & Camisa</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {(['FWD', 'MID_TOP', 'DEF'] as CareerPosition[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setPosition(pos)}
                      className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        position === pos ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      {POSITION_SHORT[pos]}
                    </button>
                  ))}
                  <div className="flex items-center gap-1 ml-auto">
                    {NUMBER_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNum(n)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                          num === n ? 'bg-sky-400 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Appearance */}
            <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-300">Visual do Jogador</span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    {SKIN_OPTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-label="Cor da pele"
                        onClick={() => setSkin(s)}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          skin === s ? 'border-amber-400 scale-110' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: s }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        aria-label="Cor do cabelo"
                        onClick={() => setHairColor(hc)}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          hairColor === hc ? 'border-sky-400 scale-110' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hc }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {HAIR_STYLES.map((hs) => (
                  <button
                    key={hs.value}
                    type="button"
                    onClick={() => setHairStyle(hs.value)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      hairStyle === hs.value
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-white/5 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    {hs.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Starting League & Club */}
            <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-sky-300">Clube Inicial</span>
                <span className="text-sm font-display font-bold text-white">{selectedClub.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/70">
                {LEAGUES.map((lg) => (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => handleSelectLeague(lg.id)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      league === lg.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {lg.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {leagueClubs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setClubId(t.id)}
                    title={t.name}
                    className={`h-9 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center font-display font-extrabold text-xs whitespace-nowrap ${
                      selectedClub.id === t.id
                        ? 'border-amber-400 scale-[1.03] shadow-lg'
                        : 'border-white/15 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: t.primary, color: t.textOnPrimary }}
                  >
                    {t.shortName}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-slate-300">{POSITION_LABELS[position]} · OVR inicial 69</span>
            <button
              type="button"
              onClick={() =>
                onCreateCareer({
                  playerName: name,
                  playerNumber: num,
                  position,
                  appearance: { skin, hairColor, hairStyle },
                  league,
                  clubId: selectedClub.id,
                })
              }
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#FACC15] to-[#EAB308] hover:from-[#FDE047] hover:to-[#FACC15] text-slate-950 font-display font-extrabold text-base tracking-tight shadow-lg cursor-pointer flex items-center gap-2 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Começar Carreira
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- SAVED CAREER HUB ---
  const currentClub = TEAM_PRESETS.find((t) => t.id === save.clubId) ?? TEAM_PRESETS[0];
  const currentLeague = LEAGUES.find((l) => l.id === save.league) ?? LEAGUES[0];
  const seasonOver = save.round > TOTAL_SEASON_ROUNDS;
  const nextOppId = save.schedule[Math.min(save.round - 1, save.schedule.length - 1)];
  const nextOpp = TEAM_PRESETS.find((t) => t.id === nextOppId) ?? TEAM_PRESETS[1];
  const sortedStandings = sortStandings(save.standings);
  const ovr = computeOvr(save.attributes);
  const championTeam = save.championTeamId ? TEAM_PRESETS.find((t) => t.id === save.championTeamId) : null;

  return (
    <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
      {/* Left Column: Pro Card + Attributes + Career Totals */}
      <div className="md:col-span-4 flex flex-col gap-3">
        <div className="h-[195px]">
          <PlayerPortrait
            team={currentClub}
            playerName={save.playerName}
            playerNumber={save.playerNumber}
            appearance={save.appearance}
          />
        </div>

        {/* OVR & Attribute Upgrades */}
        <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-300">
                {POSITION_SHORT[save.position]} · {currentClub.name}
              </span>
              <div className="font-display font-extrabold text-xl text-white tabular-nums">
                GER {ovr}
              </div>
            </div>
            <div className="text-right">
              <span className="block text-[11px] text-slate-400">Pontos</span>
              <span className="font-display font-extrabold text-lg text-amber-300 tabular-nums">
                {save.skillPoints}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            {ATTR_ITEMS.map(({ key, label }) => {
              const val = save.attributes[key];
              const canUpgrade = save.skillPoints > 0 && val < 99;
              return (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300 w-12">{label}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full"
                      style={{ width: `${Math.min(100, val)}%` }}
                    />
                  </div>
                  <span className="font-bold text-white tabular-nums w-6 text-right">{val}</span>
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradeStat(key)}
                    title="Melhorar (+2)"
                    className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                      canUpgrade
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-white/5 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
            <span>{save.totals.matches} J</span>
            <span>·</span>
            <span>{save.totals.goals} Gols</span>
            <span>·</span>
            <span>{save.totals.assists} Ass</span>
            <span>·</span>
            <span>{save.totals.titles} Tít</span>
          </div>
        </div>

        {/* Reset Career */}
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nova Carreira
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetCareer();
              }}
              className="flex-1 py-2 px-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
            >
              Apagar & Criar Outro
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="py-2 px-3 rounded-xl bg-white/10 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Next Fixture / Season End + Standings + Transfer Offers */}
      <div className="md:col-span-8 flex flex-col justify-between gap-3.5">
        <div className="space-y-3.5">
          {/* Next Match or Season Summary Card */}
          {seasonOver ? (
            <div className="rounded-2xl bg-slate-900/75 border border-amber-400/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-300">
                    Fim da Temporada {save.season} · {currentLeague.name}
                  </div>
                  <div className="font-display font-extrabold text-lg text-white">
                    {save.championTeamId === save.clubId
                      ? `Campeão com ${currentClub.name}! (+2 Pts)`
                      : `Campeão: ${championTeam?.name ?? ''}`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartNextSeason}
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm cursor-pointer whitespace-nowrap"
              >
                Iniciar Temporada {save.season + 1}
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/75 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-sky-300">
                  Temporada {save.season} · {currentLeague.name} · Rodada {save.round}/{TOTAL_SEASON_ROUNDS}
                </div>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <span
                    className="px-2.5 py-1 rounded-lg font-display font-extrabold text-xs"
                    style={{ backgroundColor: currentClub.primary, color: currentClub.textOnPrimary }}
                  >
                    {currentClub.shortName}
                  </span>
                  <span className="font-display font-bold text-white text-sm">{currentClub.name}</span>
                  <span className="text-xs text-slate-400 font-bold">vs</span>
                  <span
                    className="px-2.5 py-1 rounded-lg font-display font-extrabold text-xs"
                    style={{ backgroundColor: nextOpp.primary, color: nextOpp.textOnPrimary }}
                  >
                    {nextOpp.shortName}
                  </span>
                  <span className="font-display font-bold text-white text-sm">{nextOpp.name}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartCareerMatch}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-b from-[#FACC15] to-[#EAB308] hover:from-[#FDE047] hover:to-[#FACC15] text-slate-950 font-display font-extrabold text-base tracking-tight shadow-lg cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Jogar Rodada {save.round}
              </button>
            </div>
          )}

          {/* Transfer Offers if available */}
          {save.pendingOffers.length > 0 && (
            <div className="rounded-2xl bg-slate-900/70 border border-emerald-400/30 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                Propostas de Transferência (+1 Ponto Bônus ao assinar)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {save.pendingOffers.map((offer) => {
                  const club = TEAM_PRESETS.find((t) => t.id === offer.teamId);
                  const lg = LEAGUES.find((l) => l.id === offer.league);
                  if (!club || !lg) return null;
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => onAcceptOffer(offer)}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/75 hover:bg-slate-950 border border-white/10 hover:border-emerald-400/50 px-3 py-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="px-2 py-1 rounded-lg font-display font-extrabold text-[11px] shrink-0"
                          style={{ backgroundColor: club.primary, color: club.textOnPrimary }}
                        >
                          {club.shortName}
                        </span>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs text-white truncate">{club.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {lg.name} · {offer.roleLabel}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* League Standings Table */}
          <div className="rounded-2xl bg-slate-900/65 border border-white/10 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-200">Classificação · {currentLeague.name}</span>
              {save.lastMatchSummary && (
                <span className="text-[11px] text-amber-300 font-semibold tabular-nums">
                  Último jogo: {save.lastMatchSummary.homeGoals}-{save.lastMatchSummary.awayGoals} · Nota{' '}
                  {save.lastMatchSummary.rating.toFixed(1)}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="text-slate-400 border-b border-white/10">
                    <th className="py-1 pr-2 font-semibold">#</th>
                    <th className="py-1 pr-2 font-semibold">Clube</th>
                    <th className="py-1 px-1.5 text-right font-semibold">J</th>
                    <th className="py-1 px-1.5 text-right font-semibold">V</th>
                    <th className="py-1 px-1.5 text-right font-semibold">SG</th>
                    <th className="py-1 pl-1.5 text-right font-semibold">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedStandings.map((row, idx) => {
                    const club = TEAM_PRESETS.find((t) => t.id === row.teamId);
                    const isMine = row.teamId === save.clubId;
                    const gd = row.gf - row.ga;
                    return (
                      <tr
                        key={row.teamId}
                        className={`border-b border-white/5 last:border-none ${
                          isMine ? 'bg-sky-500/15 text-white font-bold' : 'text-slate-300'
                        }`}
                      >
                        <td className="py-1.5 pr-2">{idx + 1}</td>
                        <td className="py-1.5 pr-2 flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: club?.primary ?? '#fff' }}
                          />
                          <span className="truncate">{club?.name ?? row.teamId}</span>
                        </td>
                        <td className="py-1.5 px-1.5 text-right">{row.played}</td>
                        <td className="py-1.5 px-1.5 text-right">{row.wins}</td>
                        <td className="py-1.5 px-1.5 text-right">{gd > 0 ? `+${gd}` : gd}</td>
                        <td className="py-1.5 pl-1.5 text-right text-amber-300 font-bold">{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Compact Settings Row */}
        <div className="rounded-2xl bg-slate-900/65 border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 mr-1">Tempo:</span>
            {[120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangeDuration(sec)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  durationSeconds === sec ? 'bg-sky-500 text-slate-950' : 'bg-white/5 text-slate-300'
                }`}
              >
                {sec / 60}m
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 mr-1">CPU:</span>
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onChangeDifficulty(d)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  difficulty === d ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'
                }`}
              >
                {d === 'easy' ? 'Fácil' : d === 'normal' ? 'Normal' : 'Difícil'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeQuality(quality === 'lite' ? 'high' : 'lite')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                quality === 'lite' ? 'bg-emerald-400 text-slate-950' : 'bg-sky-400 text-slate-950'
              }`}
            >
              {quality === 'lite' ? 'PC Fraco (Leve)' : 'Qualidade Alta'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
