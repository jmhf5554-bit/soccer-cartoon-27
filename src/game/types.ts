export type GamePhase = 'TITLE' | 'PLAYING' | 'GOAL' | 'PAUSED' | 'FULL_TIME';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type PlayerRole = 'GK' | 'DEF' | 'MID_TOP' | 'MID_BOT' | 'FWD';

export type HairStyle = 'spiky' | 'curly' | 'short' | 'mohawk' | 'fade';

export interface PlayerAppearance {
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
}

export type LeagueId = 'brasileirao' | 'premier' | 'laliga';

export interface LeagueMeta {
  id: LeagueId;
  name: string;
  shortName: string;
}

export const LEAGUES: LeagueMeta[] = [
  { id: 'brasileirao', name: 'Brasileirão', shortName: 'BR' },
  { id: 'premier', name: 'Premier League', shortName: 'ENG' },
  { id: 'laliga', name: 'LaLiga', shortName: 'ESP' },
];

export interface TeamPreset {
  id: string;
  league: LeagueId;
  name: string;
  shortName: string;
  primary: string;
  secondary: string;
  textOnPrimary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
  accent: string;
  rosterNames: [string, string, string, string, string];
}

export const TEAM_PRESETS: TeamPreset[] = [
  // --- BRASILEIRÃO ---
  {
    id: 'flamengo',
    league: 'brasileirao',
    name: 'Flamengo',
    shortName: 'FLA',
    primary: '#DC2626',
    secondary: '#111827',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#DC2626',
    gkPrimary: '#0EA5E9',
    gkSecondary: '#E0F2FE',
    accent: '#FACC15',
    rosterNames: ['ROSSI', 'LÉO ORTIZ', 'ARRASCA', 'GERSON', 'PEDRO'],
  },
  {
    id: 'palmeiras',
    league: 'brasileirao',
    name: 'Palmeiras',
    shortName: 'PAL',
    primary: '#15803D',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#15803D',
    gkPrimary: '#F59E0B',
    gkSecondary: '#FEF3C7',
    accent: '#4ADE80',
    rosterNames: ['WEVERTON', 'GÓMEZ', 'VEIGA', 'ESTÊVÃO', 'FLACO'],
  },
  {
    id: 'corinthians',
    league: 'brasileirao',
    name: 'Corinthians',
    shortName: 'COR',
    primary: '#18181B',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#18181B',
    socks: '#FFFFFF',
    gkPrimary: '#FACC15',
    gkSecondary: '#18181B',
    accent: '#E4E4E7',
    rosterNames: ['HUGO', 'ANDRÉ R.', 'GARRO', 'MEMPHIS', 'YURI'],
  },
  {
    id: 'botafogo',
    league: 'brasileirao',
    name: 'Botafogo',
    shortName: 'BOT',
    primary: '#27272A',
    secondary: '#F8FAFC',
    textOnPrimary: '#FFFFFF',
    shorts: '#09090B',
    socks: '#FFFFFF',
    gkPrimary: '#10B981',
    gkSecondary: '#ECFDF5',
    accent: '#FACC15',
    rosterNames: ['JOHN', 'BASTOS', 'ALMADA', 'SAVARINO', 'IGOR J.'],
  },
  {
    id: 'saopaulo',
    league: 'brasileirao',
    name: 'São Paulo',
    shortName: 'SAO',
    primary: '#B91C1C',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#111827',
    gkPrimary: '#38BDF8',
    gkSecondary: '#0F172A',
    accent: '#FCA5A5',
    rosterNames: ['RAFAEL', 'ARBOLEDA', 'LUCAS', 'LUCIANO', 'CALLERI'],
  },
  {
    id: 'atleticomg',
    league: 'brasileirao',
    name: 'Atlético-MG',
    shortName: 'CAM',
    primary: '#111827',
    secondary: '#FACC15',
    textOnPrimary: '#FACC15',
    shorts: '#111827',
    socks: '#FFFFFF',
    gkPrimary: '#EC4899',
    gkSecondary: '#FFFFFF',
    accent: '#FACC15',
    rosterNames: ['EVERSON', 'ALONSO', 'SCARPA', 'PAULINHO', 'HULK'],
  },

  // --- PREMIER LEAGUE ---
  {
    id: 'mancity',
    league: 'premier',
    name: 'Man City',
    shortName: 'MCI',
    primary: '#38BDF8',
    secondary: '#FFFFFF',
    textOnPrimary: '#0F172A',
    shorts: '#FFFFFF',
    socks: '#38BDF8',
    gkPrimary: '#F97316',
    gkSecondary: '#FFF7ED',
    accent: '#BAE6FD',
    rosterNames: ['EDERSON', 'RÚBEN D.', 'DE BRUYNE', 'FODEN', 'HAALAND'],
  },
  {
    id: 'arsenal',
    league: 'premier',
    name: 'Arsenal',
    shortName: 'ARS',
    primary: '#EF4444',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#EF4444',
    gkPrimary: '#10B981',
    gkSecondary: '#ECFDF5',
    accent: '#FACC15',
    rosterNames: ['RAYA', 'SALIBA', 'ODEGAARD', 'SAKA', 'HAVERTZ'],
  },
  {
    id: 'liverpool',
    league: 'premier',
    name: 'Liverpool',
    shortName: 'LIV',
    primary: '#991B1B',
    secondary: '#FACC15',
    textOnPrimary: '#FFFFFF',
    shorts: '#991B1B',
    socks: '#991B1B',
    gkPrimary: '#8B5CF6',
    gkSecondary: '#F3E8FF',
    accent: '#FDE047',
    rosterNames: ['ALISSON', 'VAN DIJK', 'MACCA', 'SALAH', 'L. DÍAZ'],
  },
  {
    id: 'chelsea',
    league: 'premier',
    name: 'Chelsea',
    shortName: 'CHE',
    primary: '#1D4ED8',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#1D4ED8',
    socks: '#FFFFFF',
    gkPrimary: '#FACC15',
    gkSecondary: '#0F172A',
    accent: '#60A5FA',
    rosterNames: ['SÁNCHEZ', 'COLWILL', 'ENZO', 'PALMER', 'JACKSON'],
  },
  {
    id: 'manutd',
    league: 'premier',
    name: 'Man United',
    shortName: 'MUN',
    primary: '#E11D48',
    secondary: '#18181B',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#18181B',
    gkPrimary: '#22C55E',
    gkSecondary: '#0F172A',
    accent: '#FACC15',
    rosterNames: ['ONANA', 'MARTÍNEZ', 'BRUNO F.', 'GARNACHO', 'HØJLUND'],
  },
  {
    id: 'tottenham',
    league: 'premier',
    name: 'Tottenham',
    shortName: 'TOT',
    primary: '#F1F5F9',
    secondary: '#1E293B',
    textOnPrimary: '#0F172A',
    shorts: '#1E293B',
    socks: '#F1F5F9',
    gkPrimary: '#F97316',
    gkSecondary: '#FFFFFF',
    accent: '#38BDF8',
    rosterNames: ['VICARIO', 'ROMERO', 'MADDISON', 'SON', 'SOLANKE'],
  },

  // --- LALIGA ---
  {
    id: 'realmadrid',
    league: 'laliga',
    name: 'Real Madrid',
    shortName: 'RMA',
    primary: '#F8FAFC',
    secondary: '#FACC15',
    textOnPrimary: '#0F172A',
    shorts: '#F8FAFC',
    socks: '#F8FAFC',
    gkPrimary: '#0EA5E9',
    gkSecondary: '#FFFFFF',
    accent: '#FACC15',
    rosterNames: ['COURTOIS', 'RÜDIGER', 'BELLINGHAM', 'VINI JR', 'MBAPPÉ'],
  },
  {
    id: 'barcelona',
    league: 'laliga',
    name: 'Barcelona',
    shortName: 'BAR',
    primary: '#1E3A8A',
    secondary: '#DC2626',
    textOnPrimary: '#FACC15',
    shorts: '#1E3A8A',
    socks: '#DC2626',
    gkPrimary: '#10B981',
    gkSecondary: '#FFFFFF',
    accent: '#FACC15',
    rosterNames: ['TER STEGEN', 'CUBARSÍ', 'PEDRI', 'YAMAL', 'LEWA'],
  },
  {
    id: 'atletico',
    league: 'laliga',
    name: 'Atlético Madrid',
    shortName: 'ATM',
    primary: '#DC2626',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#1D4ED8',
    socks: '#DC2626',
    gkPrimary: '#F59E0B',
    gkSecondary: '#0F172A',
    accent: '#93C5FD',
    rosterNames: ['OBLAK', 'GIMÉNEZ', 'DE PAUL', 'GRIEZMANN', 'ÁLVAREZ'],
  },
  {
    id: 'athletic',
    league: 'laliga',
    name: 'Athletic Club',
    shortName: 'ATH',
    primary: '#B91C1C',
    secondary: '#111827',
    textOnPrimary: '#FFFFFF',
    shorts: '#111827',
    socks: '#111827',
    gkPrimary: '#06B6D4',
    gkSecondary: '#FFFFFF',
    accent: '#FCA5A5',
    rosterNames: ['UNAI SIMÓN', 'VIVIAN', 'SANCET', 'NICO W.', 'IÑAKI W.'],
  },
  {
    id: 'betis',
    league: 'laliga',
    name: 'Real Betis',
    shortName: 'BET',
    primary: '#16A34A',
    secondary: '#FFFFFF',
    textOnPrimary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#16A34A',
    gkPrimary: '#7C3AED',
    gkSecondary: '#FFFFFF',
    accent: '#86EFAC',
    rosterNames: ['RUI SILVA', 'BARTRA', 'ISCO', 'LO CELSO', 'V. ROQUE'],
  },
  {
    id: 'sevilla',
    league: 'laliga',
    name: 'Sevilla',
    shortName: 'SEV',
    primary: '#E2E8F0',
    secondary: '#DC2626',
    textOnPrimary: '#991B1B',
    shorts: '#E2E8F0',
    socks: '#18181B',
    gkPrimary: '#EAB308',
    gkSecondary: '#0F172A',
    accent: '#EF4444',
    rosterNames: ['NYLAND', 'BADÉ', 'SOW', 'LUKEBAKIO', 'ISAAC'],
  },
];

export interface Player {
  id: string;
  team: 'home' | 'away';
  role: PlayerRole;
  name: string;
  number: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  stamina: number;
  sprinting: boolean;
  kickTimer: number;
  tackleTimer: number;
  tackleCooldown: number;
  stunTimer: number;
  diveTimer: number;
  diveDirY: number;
  runCycle: number;
  homeX: number;
  homeY: number;
  appearance: PlayerAppearance;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  angle: number;
  ownerId: string | null;
  lastTouchTeam: 'home' | 'away' | null;
  lastTouchName: string | null;
  pickupCooldown: number;
  trail: Array<{ x: number; y: number; z: number; alpha: number }>;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'dust' | 'confetti' | 'ring';
}

export interface MatchStats {
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homePossessionTicks: number;
  awayPossessionTicks: number;
}

export type CelebrationType = 'backflip' | 'knee_slide' | 'airplane' | 'dance' | 'siuuu';

export interface GoalBannerInfo {
  team: 'home' | 'away';
  scorerName: string;
  scorerId: string;
  teamName: string;
  teamColor: string;
  celebration: CelebrationType;
  celebrationLabel: string;
}

export interface Spectator {
  x: number;
  y: number;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  phase: number;
  row: number;
}

export type GameMode = 'quick' | 'career';
export type CareerPosition = 'FWD' | 'MID_TOP' | 'DEF';

export interface CareerAttributes {
  pace: number;
  shooting: number;
  passing: number;
  physical: number;
}

export interface CareerMatchPerformance {
  goals: number;
  assists: number;
  tackles: number;
  shots: number;
  rating: number;
}

export interface LeagueStandingRow {
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  points: number;
}

export interface TransferOffer {
  id: string;
  teamId: string;
  league: LeagueId;
  roleLabel: string;
  bonusPoints: number;
}

export interface CareerSave {
  playerName: string;
  playerNumber: number;
  position: CareerPosition;
  appearance: PlayerAppearance;
  league: LeagueId;
  clubId: string;
  season: number;
  round: number; // 1..5 while active, 6 = season finished
  schedule: string[]; // 5 opponent teamIds for this season
  standings: LeagueStandingRow[];
  attributes: CareerAttributes;
  skillPoints: number;
  totals: {
    matches: number;
    goals: number;
    assists: number;
    tackles: number;
    titles: number;
    bestRating: number;
  };
  lastMatchSummary: {
    opponentId: string;
    homeGoals: number;
    awayGoals: number;
    rating: number;
    goals: number;
    assists: number;
    earnedPoints: number;
  } | null;
  pendingOffers: TransferOffer[];
  championTeamId: string | null;
}

export interface MatchConfig {
  mode?: GameMode;
  homeTeamId: string;
  awayTeamId: string;
  durationSeconds: number;
  difficulty: Difficulty;
  careerPlayer?: {
    name: string;
    number: number;
    position: CareerPosition;
    appearance: PlayerAppearance;
    attributes: CareerAttributes;
  };
}

export interface HudSnapshot {
  mode: GameMode;
  phase: GamePhase;
  timeRemaining: number;
  homeScore: number;
  awayScore: number;
  stats: MatchStats;
  goalBanner: GoalBannerInfo | null;
  shotCharge: number;
  activePlayerName: string;
  activePlayerStamina: number;
  careerPerf: CareerMatchPerformance | null;
  controllerConnected: boolean;
  controllerName: string;
  inputMode: 'gamepad' | 'keyboard';
  muted: boolean;
}
