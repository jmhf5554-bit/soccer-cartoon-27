import {
  CareerAttributes,
  CareerMatchPerformance,
  CareerPosition,
  CareerSave,
  LeagueId,
  LeagueStandingRow,
  PlayerAppearance,
  TEAM_PRESETS,
  TransferOffer,
} from './types';

const STORAGE_KEY = 'futebol_cartoon_career_v1';

export const POSITION_LABELS: Record<CareerPosition, string> = {
  FWD: 'Atacante (ATA)',
  MID_TOP: 'Meia (MEI)',
  DEF: 'Zagueiro (ZAG)',
};

export const POSITION_SHORT: Record<CareerPosition, string> = {
  FWD: 'ATA',
  MID_TOP: 'MEI',
  DEF: 'ZAG',
};

export const TOTAL_SEASON_ROUNDS = 5;

export function computeOvr(attrs: CareerAttributes): number {
  return Math.round((attrs.pace + attrs.shooting + attrs.passing + attrs.physical) / 4);
}

export function getInitialAttributes(position: CareerPosition): CareerAttributes {
  if (position === 'FWD') {
    return { pace: 72, shooting: 73, passing: 66, physical: 65 };
  }
  if (position === 'MID_TOP') {
    return { pace: 70, shooting: 67, passing: 74, physical: 65 };
  }
  return { pace: 68, shooting: 62, passing: 69, physical: 75 };
}

export function loadCareer(): CareerSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerSave;
    if (!parsed || !parsed.clubId || !parsed.attributes || !Array.isArray(parsed.standings)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCareer(save: CareerSave | null): void {
  try {
    if (!save) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function buildSeasonStandings(league: LeagueId): LeagueStandingRow[] {
  return TEAM_PRESETS.filter((t) => t.league === league).map((t) => ({
    teamId: t.id,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));
}

function buildSchedule(league: LeagueId, clubId: string): string[] {
  const others = TEAM_PRESETS.filter((t) => t.league === league && t.id !== clubId).map((t) => t.id);
  // Deterministic + varied shuffle
  const copy = [...others];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, TOTAL_SEASON_ROUNDS);
}

export function sortStandings(rows: LeagueStandingRow[]): LeagueStandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.teamId.localeCompare(b.teamId);
  });
}

export function createNewCareer(params: {
  playerName: string;
  playerNumber: number;
  position: CareerPosition;
  appearance: PlayerAppearance;
  league: LeagueId;
  clubId: string;
}): CareerSave {
  const cleanName = params.playerName.trim().toUpperCase().slice(0, 12) || 'CRAQUE';
  const save: CareerSave = {
    playerName: cleanName,
    playerNumber: Math.max(1, Math.min(99, Math.round(params.playerNumber || 10))),
    position: params.position,
    appearance: params.appearance,
    league: params.league,
    clubId: params.clubId,
    season: 1,
    round: 1,
    schedule: buildSchedule(params.league, params.clubId),
    standings: buildSeasonStandings(params.league),
    attributes: getInitialAttributes(params.position),
    skillPoints: 2,
    totals: {
      matches: 0,
      goals: 0,
      assists: 0,
      tackles: 0,
      titles: 0,
      bestRating: 6.0,
    },
    lastMatchSummary: null,
    pendingOffers: [],
    championTeamId: null,
  };
  saveCareer(save);
  return save;
}

function applyResultToStanding(rows: LeagueStandingRow[], teamId: string, gf: number, ga: number) {
  const row = rows.find((r) => r.teamId === teamId);
  if (!row) return;
  row.played += 1;
  row.gf += gf;
  row.ga += ga;
  if (gf > ga) {
    row.wins += 1;
    row.points += 3;
  } else if (gf === ga) {
    row.draws += 1;
    row.points += 1;
  } else {
    row.losses += 1;
  }
}

function generateTransferOffers(save: CareerSave, ovr: number): TransferOffer[] {
  const otherLeagues: LeagueId[] = ['brasileirao', 'premier', 'laliga'];
  const candidates = TEAM_PRESETS.filter((t) => t.id !== save.clubId);
  // Pick 2 enticing offers (at least 1 from another league if possible)
  const crossLeague = candidates.filter((t) => t.league !== save.league);
  const sameLeagueTop = candidates.filter((t) => t.league === save.league);

  const pick1 = crossLeague[Math.floor(Math.random() * crossLeague.length)] ?? candidates[0];
  const pool2 = otherLeagues.includes(pick1.league)
    ? candidates.filter((t) => t.id !== pick1.id && t.league !== pick1.league)
    : sameLeagueTop;
  const pick2 = pool2[Math.floor(Math.random() * pool2.length)] ?? candidates.find((t) => t.id !== pick1.id) ?? candidates[1];

  const roleLabel = ovr >= 80 ? 'Estrela do Time' : ovr >= 74 ? 'Titular Absoluto' : 'Promessa 5v5';
  return [
    {
      id: `${pick1.id}-${Date.now()}-1`,
      teamId: pick1.id,
      league: pick1.league,
      roleLabel,
      bonusPoints: 1,
    },
    {
      id: `${pick2.id}-${Date.now()}-2`,
      teamId: pick2.id,
      league: pick2.league,
      roleLabel: 'Contrato de Destaque',
      bonusPoints: 1,
    },
  ];
}

export function recordCareerMatchResult(
  save: CareerSave,
  homeGoals: number,
  awayGoals: number,
  perf: CareerMatchPerformance
): CareerSave {
  const opponentId = save.schedule[save.round - 1] ?? save.schedule[0];
  const standings = save.standings.map((r) => ({ ...r }));

  applyResultToStanding(standings, save.clubId, homeGoals, awayGoals);
  applyResultToStanding(standings, opponentId, awayGoals, homeGoals);

  // Simulate the remaining 4 clubs in the league (2 matches)
  const others = standings.filter((r) => r.teamId !== save.clubId && r.teamId !== opponentId).map((r) => r.teamId);
  for (let i = 0; i + 1 < others.length; i += 2) {
    const gA = Math.floor(Math.random() * 4);
    const gB = Math.floor(Math.random() * 4);
    applyResultToStanding(standings, others[i], gA, gB);
    applyResultToStanding(standings, others[i + 1], gB, gA);
  }

  let earnedPoints = 1; // participation
  if (homeGoals > awayGoals) earnedPoints += 1;
  if (perf.goals >= 1 || perf.assists >= 1 || perf.rating >= 7.8) earnedPoints += 1;

  const nextRound = save.round + 1;
  const isSeasonOver = nextRound > TOTAL_SEASON_ROUNDS;
  const sorted = sortStandings(standings);
  const championTeamId = isSeasonOver ? sorted[0]?.teamId ?? save.clubId : null;
  const wonTitle = isSeasonOver && championTeamId === save.clubId;

  const ovr = computeOvr(save.attributes);
  const shouldOfferTransfer = isSeasonOver || (save.round === 3 && (perf.rating >= 7.2 || ovr >= 72));

  const updated: CareerSave = {
    ...save,
    round: nextRound,
    standings,
    skillPoints: save.skillPoints + earnedPoints + (wonTitle ? 2 : 0),
    totals: {
      matches: save.totals.matches + 1,
      goals: save.totals.goals + perf.goals,
      assists: save.totals.assists + perf.assists,
      tackles: save.totals.tackles + perf.tackles,
      titles: save.totals.titles + (wonTitle ? 1 : 0),
      bestRating: Math.max(save.totals.bestRating, perf.rating),
    },
    lastMatchSummary: {
      opponentId,
      homeGoals,
      awayGoals,
      rating: perf.rating,
      goals: perf.goals,
      assists: perf.assists,
      earnedPoints: earnedPoints + (wonTitle ? 2 : 0),
    },
    pendingOffers: shouldOfferTransfer ? generateTransferOffers(save, ovr) : save.pendingOffers,
    championTeamId,
  };

  saveCareer(updated);
  return updated;
}

export function upgradeCareerAttribute(save: CareerSave, key: keyof CareerAttributes): CareerSave {
  if (save.skillPoints <= 0 || save.attributes[key] >= 99) return save;
  const updated: CareerSave = {
    ...save,
    skillPoints: save.skillPoints - 1,
    attributes: {
      ...save.attributes,
      [key]: Math.min(99, save.attributes[key] + 2),
    },
  };
  saveCareer(updated);
  return updated;
}

export function acceptTransferOffer(save: CareerSave, offer: TransferOffer): CareerSave {
  const isNewLeague = offer.league !== save.league || save.round > TOTAL_SEASON_ROUNDS;
  const nextSeason = isNewLeague ? save.season + (save.round > TOTAL_SEASON_ROUNDS ? 1 : 0) : save.season;
  const updated: CareerSave = {
    ...save,
    league: offer.league,
    clubId: offer.teamId,
    season: nextSeason,
    round: 1,
    schedule: buildSchedule(offer.league, offer.teamId),
    standings: buildSeasonStandings(offer.league),
    skillPoints: save.skillPoints + offer.bonusPoints,
    pendingOffers: [],
    championTeamId: null,
  };
  saveCareer(updated);
  return updated;
}

export function startNextSeason(save: CareerSave): CareerSave {
  const updated: CareerSave = {
    ...save,
    season: save.season + 1,
    round: 1,
    schedule: buildSchedule(save.league, save.clubId),
    standings: buildSeasonStandings(save.league),
    pendingOffers: [],
    championTeamId: null,
  };
  saveCareer(updated);
  return updated;
}
