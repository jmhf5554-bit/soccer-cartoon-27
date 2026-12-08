export type GamePhase = 'TITLE' | 'PLAYING' | 'GOAL' | 'PAUSED' | 'FULL_TIME';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type PlayerRole = 'GK' | 'DEF' | 'MID_TOP' | 'MID_BOT' | 'FWD';

export type HairStyle = 'spiky' | 'curly' | 'short' | 'mohawk' | 'fade';

export interface PlayerAppearance {
  skin: string;
  hairColor: string;
  hairStyle: HairStyle;
}

export interface TeamPreset {
  id: string;
  name: string;
  shortName: string;
  primary: string;
  secondary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
  accent: string;
  rosterNames: [string, string, string, string, string];
}

export const TEAM_PRESETS: TeamPreset[] = [
  {
    id: 'celeste',
    name: 'Azul Celeste',
    shortName: 'AZU',
    primary: '#38BDF8',
    secondary: '#FFFFFF',
    shorts: '#0F172A',
    socks: '#38BDF8',
    gkPrimary: '#10B981',
    gkSecondary: '#ECFDF5',
    accent: '#FACC15',
    rosterNames: ['MURALHA', 'RAFA', 'JUNIOR', 'LUCAS', 'CAIO'],
  },
  {
    id: 'laranja',
    name: 'Laranja Fúria',
    shortName: 'LAR',
    primary: '#F97316',
    secondary: '#FFF7ED',
    shorts: '#1E293B',
    socks: '#F97316',
    gkPrimary: '#10B981',
    gkSecondary: '#ECFDF5',
    accent: '#FDE047',
    rosterNames: ['BRUNO', 'PEDRO', 'VINI', 'DANILO', 'IGOR'],
  },
  {
    id: 'canarinho',
    name: 'Brasil Ouro',
    shortName: 'BRA',
    primary: '#FACC15',
    secondary: '#15803D',
    shorts: '#1D4ED8',
    socks: '#FFFFFF',
    gkPrimary: '#0EA5E9',
    gkSecondary: '#E0F2FE',
    accent: '#16A34A',
    rosterNames: ['ALISSON', 'THIAGO', 'NEI', 'PAQUETÁ', 'ENDRICK'],
  },
  {
    id: 'nacional',
    name: 'Nacional Preto',
    shortName: 'NAC',
    primary: '#18181B',
    secondary: '#FFFFFF',
    shorts: '#FFFFFF',
    socks: '#18181B',
    gkPrimary: '#F59E0B',
    gkSecondary: '#FEF3C7',
    accent: '#E4E4E7',
    rosterNames: ['CÁSSIO', 'FAGNER', 'MATHEUS', 'YURI', 'GARRO'],
  },
  {
    id: 'rubro',
    name: 'Rubro-Negro',
    shortName: 'RUB',
    primary: '#EF4444',
    secondary: '#111827',
    shorts: '#111827',
    socks: '#EF4444',
    gkPrimary: '#8B5CF6',
    gkSecondary: '#F3E8FF',
    accent: '#FCA5A5',
    rosterNames: ['ROSSI', 'LÉO', 'ARRASCA', 'GERSON', 'PEDRO'],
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

export interface MatchConfig {
  homeTeamId: string;
  awayTeamId: string;
  durationSeconds: number;
  difficulty: Difficulty;
}

export interface HudSnapshot {
  phase: GamePhase;
  timeRemaining: number;
  homeScore: number;
  awayScore: number;
  stats: MatchStats;
  goalBanner: GoalBannerInfo | null;
  shotCharge: number;
  activePlayerName: string;
  activePlayerStamina: number;
  controllerConnected: boolean;
  controllerName: string;
  inputMode: 'gamepad' | 'keyboard';
  muted: boolean;
}
