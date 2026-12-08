import { soundEngine } from './audio';
import { InputState } from './input';
import {
  Ball,
  CareerMatchPerformance,
  CelebrationType,
  Difficulty,
  GameMode,
  GamePhase,
  GoalBannerInfo,
  HairStyle,
  HudSnapshot,
  MatchConfig,
  MatchStats,
  Particle,
  Player,
  PlayerAppearance,
  PlayerRole,
  Spectator,
  TEAM_PRESETS,
  TeamPreset,
} from './types';

const CELEBRATIONS: Array<{ type: CelebrationType; label: string }> = [
  { type: 'airplane', label: 'Aviãozinho!' },
  { type: 'backflip', label: 'Mortal no Ar!' },
  { type: 'knee_slide', label: 'Deslize de Joelho!' },
  { type: 'dance', label: 'Dança do Gol!' },
  { type: 'siuuu', label: 'Salto Triunfante!' },
];
export const GOAL_CELEBRATION_DURATION = 3.5;

export const PITCH_W = 1280;
export const PITCH_H = 740;
export const GOAL_HALF_H = 92;
export const GOAL_DEPTH = 52;
export const GOAL_HEIGHT = 82;
export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 11;

const SKIN_TONES = ['#F6C69B', '#E5A876', '#C68652', '#8D5524', '#FBD3B3'];
const HAIR_COLORS = ['#2A1B12', '#171717', '#5C3824', '#B45309', '#EAB308'];
const HAIR_STYLES: HairStyle[] = ['spiky', 'curly', 'short', 'mohawk', 'fade'];

function makeAppearance(seed: number): PlayerAppearance {
  return {
    skin: SKIN_TONES[seed % SKIN_TONES.length],
    hairColor: HAIR_COLORS[(seed * 3) % HAIR_COLORS.length],
    hairStyle: HAIR_STYLES[(seed * 7) % HAIR_STYLES.length],
  };
}

export class FootballEngine {
  public phase: GamePhase = 'TITLE';
  public config: MatchConfig = {
    homeTeamId: 'flamengo',
    awayTeamId: 'palmeiras',
    durationSeconds: 180,
    difficulty: 'normal',
  };

  public homeTeam: TeamPreset = TEAM_PRESETS[0];
  public awayTeam: TeamPreset = TEAM_PRESETS[1];

  public players: Player[] = [];
  public ball: Ball;
  public particles: Particle[] = [];
  public spectators: Spectator[] = [];

  public mode: GameMode = 'quick';
  public careerPlayerId: string | null = null;
  public careerRigKey = 'quick';
  public careerPerf: CareerMatchPerformance = {
    goals: 0,
    assists: 0,
    tackles: 0,
    shots: 0,
    rating: 6.0,
  };
  private lastHomePasserId: string | null = null;
  private lastHomePassTimer = 0;

  public activePlayerId = 'home-4';
  public shotCharge = 0;
  public isChargingShot = false;

  public timeRemaining = 180;
  public goalTimer = 0;
  public goalSecondBurstFired = false;
  public goalBanner: GoalBannerInfo | null = null;
  private celebrationIdx = 0;
  public netShakeLeft = 0;
  public netShakeRight = 0;
  public cameraShake = 0;

  public camX = PITCH_W / 2;
  public camY = PITCH_H / 2;

  public stats: MatchStats = {
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homePossessionTicks: 0,
    awayPossessionTicks: 0,
  };

  private gkHoldTimer = 0;
  private crowdTime = 0;

  constructor() {
    this.ball = this.createFreshBall();
    this.initSpectators();
    this.setupMatch(this.config, false);
  }

  private createFreshBall(): Ball {
    return {
      x: PITCH_W / 2,
      y: PITCH_H / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      angle: 0,
      ownerId: null,
      lastTouchTeam: null,
      lastTouchName: null,
      pickupCooldown: 0,
      trail: [],
    };
  }

  private initSpectators() {
    this.spectators = [];
    const crowdColors = ['#38BDF8', '#F97316', '#FACC15', '#EF4444', '#FFFFFF', '#22C55E', '#A855F7'];
    for (let row = 0; row < 2; row++) {
      const y = -58 - row * 34;
      for (let x = -40; x <= PITCH_W + 40; x += 34) {
        const idx = Math.abs(Math.floor(x * 7 + row * 13));
        this.spectators.push({
          x: x + (row % 2 === 0 ? 0 : 16),
          y,
          shirtColor: crowdColors[idx % crowdColors.length],
          skinColor: SKIN_TONES[idx % SKIN_TONES.length],
          hairColor: HAIR_COLORS[(idx + 2) % HAIR_COLORS.length],
          phase: (idx * 0.65) % (Math.PI * 2),
          row,
        });
      }
    }
  }

  public setupMatch(config: MatchConfig, startNow = true) {
    this.config = { ...config };
    this.mode = config.mode ?? 'quick';
    this.homeTeam = TEAM_PRESETS.find((t) => t.id === config.homeTeamId) ?? TEAM_PRESETS[0];
    this.awayTeam = TEAM_PRESETS.find((t) => t.id === config.awayTeamId) ?? TEAM_PRESETS[1];

    this.timeRemaining = config.durationSeconds;
    this.stats = {
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homePossessionTicks: 0,
      awayPossessionTicks: 0,
    };
    this.careerPerf = {
      goals: 0,
      assists: 0,
      tackles: 0,
      shots: 0,
      rating: 6.0,
    };
    this.lastHomePasserId = null;
    this.lastHomePassTimer = 0;
    this.goalBanner = null;
    this.goalTimer = 0;
    this.particles = [];
    this.resetKickoff('home');

    if (startNow) {
      this.phase = 'PLAYING';
      soundEngine.unlock();
      soundEngine.playWhistle(false);
    } else {
      this.phase = 'TITLE';
    }
  }

  public resetKickoff(kickoffTeam: 'home' | 'away') {
    this.players = [];
    const cy = PITCH_H / 2;

    const homeCoords: Array<{ role: PlayerRole; x: number; y: number; num: number }> = [
      { role: 'GK', x: 58, y: cy, num: 1 },
      { role: 'DEF', x: 280, y: cy, num: 4 },
      { role: 'MID_TOP', x: 455, y: cy - 165, num: 7 },
      { role: 'MID_BOT', x: 455, y: cy + 165, num: 10 },
      { role: 'FWD', x: kickoffTeam === 'home' ? PITCH_W / 2 - 42 : PITCH_W / 2 - 125, y: cy, num: 9 },
    ];

    const awayCoords: Array<{ role: PlayerRole; x: number; y: number; num: number }> = [
      { role: 'GK', x: PITCH_W - 58, y: cy, num: 1 },
      { role: 'DEF', x: PITCH_W - 280, y: cy, num: 4 },
      { role: 'MID_TOP', x: PITCH_W - 455, y: cy - 165, num: 7 },
      { role: 'MID_BOT', x: PITCH_W - 455, y: cy + 165, num: 10 },
      { role: 'FWD', x: kickoffTeam === 'away' ? PITCH_W / 2 + 42 : PITCH_W / 2 + 125, y: cy, num: 9 },
    ];

    const cp = this.mode === 'career' ? this.config.careerPlayer : undefined;
    const careerSlotIdx = cp
      ? cp.position === 'DEF'
        ? 1
        : cp.position === 'MID_TOP'
        ? 2
        : 4
      : -1;

    homeCoords.forEach((slot, i) => {
      const isPro = i === careerSlotIdx && Boolean(cp);
      this.players.push({
        id: `home-${i}`,
        team: 'home',
        role: slot.role,
        name: isPro && cp ? cp.name : this.homeTeam.rosterNames[i],
        number: isPro && cp ? cp.number : slot.num,
        x: slot.x,
        y: slot.y,
        vx: 0,
        vy: 0,
        facingX: 1,
        facingY: 0,
        stamina: 100,
        sprinting: false,
        kickTimer: 0,
        tackleTimer: 0,
        tackleCooldown: 0,
        stunTimer: 0,
        diveTimer: 0,
        diveDirY: 0,
        runCycle: i * 0.9,
        homeX: slot.x,
        homeY: slot.y,
        appearance:
          isPro && cp
            ? { ...cp.appearance }
            : i === 2
            ? { skin: '#E5A876', hairColor: '#2A1B12', hairStyle: 'curly' }
            : makeAppearance(i + 1),
      });
    });

    awayCoords.forEach((slot, i) => {
      this.players.push({
        id: `away-${i}`,
        team: 'away',
        role: slot.role,
        name: this.awayTeam.rosterNames[i],
        number: slot.num,
        x: slot.x,
        y: slot.y,
        vx: 0,
        vy: 0,
        facingX: -1,
        facingY: 0,
        stamina: 100,
        sprinting: false,
        kickTimer: 0,
        tackleTimer: 0,
        tackleCooldown: 0,
        stunTimer: 0,
        diveTimer: 0,
        diveDirY: 0,
        runCycle: i * 1.1,
        homeX: slot.x,
        homeY: slot.y,
        appearance: makeAppearance(i + 11),
      });
    });

    if (cp && careerSlotIdx >= 0) {
      this.careerPlayerId = `home-${careerSlotIdx}`;
      this.activePlayerId = this.careerPlayerId;
      this.careerRigKey = `${cp.name}:${cp.number}:${cp.position}:${cp.appearance.skin}:${cp.appearance.hairStyle}:${cp.appearance.hairColor}`;
    } else {
      this.careerPlayerId = null;
      this.activePlayerId = 'home-4';
      this.careerRigKey = 'quick';
    }
    this.ball = this.createFreshBall();
    this.shotCharge = 0;
    this.isChargingShot = false;
    this.gkHoldTimer = 0;
  }

  public step(dt: number, input: InputState) {
    this.crowdTime += dt;

    if (this.netShakeLeft > 0) this.netShakeLeft = Math.max(0, this.netShakeLeft - dt * 2.5);
    if (this.netShakeRight > 0) this.netShakeRight = Math.max(0, this.netShakeRight - dt * 2.5);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 3);

    this.updateParticles(dt);

    // Ambient title screen camera drift
    if (this.phase === 'TITLE') {
      this.camX = PITCH_W / 2 + Math.sin(this.crowdTime * 0.35) * 95;
      this.camY = PITCH_H / 2 + Math.cos(this.crowdTime * 0.25) * 35;
      return;
    }

    if (this.phase === 'PAUSED' || this.phase === 'FULL_TIME') {
      return;
    }

    if (input.pauseJustPressed && this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      soundEngine.playUiTick();
      return;
    }

    if (this.phase === 'GOAL') {
      this.goalTimer -= dt;
      const elapsed = GOAL_CELEBRATION_DURATION - this.goalTimer;
      this.updateBallPhysics(dt, false);

      if (this.goalBanner) {
        // Allow player to swap celebration style mid-celebration!
        if ((input.passJustPressed || input.shootJustPressed) && this.goalBanner.team === 'home') {
          this.celebrationIdx = (this.celebrationIdx + 1) % CELEBRATIONS.length;
          const nextCel = CELEBRATIONS[this.celebrationIdx];
          this.goalBanner = {
            ...this.goalBanner,
            celebration: nextCel.type,
            celebrationLabel: nextCel.label,
          };
          soundEngine.playUiTick();
        }

        if (!this.goalSecondBurstFired && elapsed > 0.85) {
          this.goalSecondBurstFired = true;
          const scorer = this.players.find((p) => p.id === this.goalBanner?.scorerId);
          const teamObj = this.goalBanner.team === 'home' ? this.homeTeam : this.awayTeam;
          if (scorer) {
            this.spawnConfetti(scorer.x, scorer.y, teamObj.primary, teamObj.accent);
          }
        }

        const scorer = this.players.find((p) => p.id === this.goalBanner?.scorerId);
        this.players.forEach((p) => {
          if (p.team === this.goalBanner!.team) {
            if (p.id === this.goalBanner!.scorerId) {
              // Scorer celebrates toward open midfield / camera!
              const cel = this.goalBanner!.celebration;
              if (cel === 'airplane') {
                const ang = elapsed * 2.5;
                p.vx = Math.cos(ang) * 210;
                p.vy = Math.sin(ang) * 145;
              } else if (cel === 'knee_slide') {
                const decay = Math.max(0.1, 1 - elapsed * 0.45);
                p.vx = (p.team === 'home' ? -1 : 1) * 165 * decay;
                p.vy = 145 * decay;
                if (decay > 0.3 && Math.random() < dt * 16) {
                  this.spawnDust(p.x, p.y, 1);
                }
              } else if (cel === 'dance' || cel === 'siuuu') {
                p.vx *= 0.85;
                p.vy *= 0.85;
                p.facingX = 0;
                p.facingY = 1; // Face camera!
              } else {
                // backflip
                const decay = Math.max(0, 1 - elapsed * 0.6);
                p.vx = (p.team === 'home' ? -1 : 1) * 110 * decay;
                p.vy = 95 * decay;
                if (elapsed > 0.6) {
                  p.facingX = 0;
                  p.facingY = 1;
                }
              }
              if (Math.hypot(p.vx, p.vy) > 15) {
                p.facingX = p.vx / Math.hypot(p.vx, p.vy);
                p.facingY = p.vy / Math.hypot(p.vx, p.vy);
              }
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              this.clampPlayerToPitch(p);
              p.runCycle += dt * 15;
            } else if (scorer && p.role !== 'GK') {
              // Teammates run to celebrate near scorer
              const dx = scorer.x - p.x;
              const dy = scorer.y - p.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d > 68) {
                p.vx = (dx / d) * 185;
                p.vy = (dy / d) * 185;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.facingX = dx / d;
                p.facingY = dy / d;
              } else {
                p.vx = 0;
                p.vy = 0;
                p.facingX = 0;
                p.facingY = 1;
              }
              p.runCycle += dt * 14;
            } else {
              p.runCycle += dt * 10;
            }
          } else {
            // Opponents slow down
            p.vx *= 0.85;
            p.vy *= 0.85;
          }
        });
      }

      if (this.goalTimer <= 0) {
        const concededBy = this.goalBanner?.team === 'home' ? 'away' : 'home';
        this.goalBanner = null;
        this.resetKickoff(concededBy);
        this.phase = 'PLAYING';
        soundEngine.playWhistle(false);
      }
      this.updateCamera(dt);
      return;
    }

    // Active PLAYING state
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.phase = 'FULL_TIME';
      this.isChargingShot = false;
      this.shotCharge = 0;
      soundEngine.playWhistle(true);
      return;
    }

    if (this.ball.pickupCooldown > 0) {
      this.ball.pickupCooldown = Math.max(0, this.ball.pickupCooldown - dt);
    }
    if (this.lastHomePassTimer > 0) {
      this.lastHomePassTimer = Math.max(0, this.lastHomePassTimer - dt);
    }

    // Update possession stats
    if (this.ball.ownerId) {
      if (this.ball.ownerId.startsWith('home')) this.stats.homePossessionTicks++;
      else this.stats.awayPossessionTicks++;
    }

    this.handleHumanInput(dt, input);
    this.updatePlayers(dt, input);
    this.updateBallPhysics(dt, true);
    this.resolveCollisions();
    this.updateCamera(dt);
  }

  private getActivePlayer(): Player {
    return this.players.find((p) => p.id === this.activePlayerId) ?? this.players[4];
  }

  private handleHumanInput(dt: number, input: InputState) {
    let active = this.getActivePlayer();

    if (this.mode === 'career' && this.careerPlayerId) {
      this.activePlayerId = this.careerPlayerId;
      active = this.getActivePlayer();
    } else if (this.ball.ownerId && this.ball.ownerId.startsWith('home')) {
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner && owner.role !== 'GK') {
        this.activePlayerId = owner.id;
        active = owner;
      }
    }

    const activeHasBall = this.ball.ownerId === active.id;

    // Pass / Switch Player / Call for Pass in Career (A / Space)
    if (input.passJustPressed) {
      if (activeHasBall) {
        this.performPass(active, input.moveX, input.moveY);
        this.isChargingShot = false;
        this.shotCharge = 0;
      } else if (this.mode === 'career') {
        const owner = this.ball.ownerId ? this.players.find((p) => p.id === this.ball.ownerId) : null;
        if (owner && owner.team === 'home' && owner.id !== active.id) {
          this.passBallToTarget(owner, active);
        }
      } else {
        this.switchToNearestOutfielder();
      }
    }

    // Shoot / Tackle (B / X / K)
    if (activeHasBall) {
      if (input.shootHeld) {
        this.isChargingShot = true;
        this.shotCharge = Math.min(1, this.shotCharge + dt * 1.65);
      }
      if (input.shootJustReleased && this.isChargingShot) {
        this.performShot(active, Math.max(0.28, this.shotCharge), input.moveX, input.moveY);
        this.isChargingShot = false;
        this.shotCharge = 0;
      }
    } else {
      this.isChargingShot = false;
      this.shotCharge = 0;
      if (input.shootJustPressed && active.tackleCooldown <= 0 && active.stunTimer <= 0) {
        const distToBall = Math.hypot(this.ball.x - active.x, this.ball.y - active.y);
        if (!this.ball.ownerId && distToBall < 44) {
          this.performShot(active, 0.72, input.moveX, input.moveY);
        } else {
          this.performTackle(active, input.moveX, input.moveY);
        }
      }
    }
  }

  private passBallToTarget(passer: Player, target: Player) {
    const leadX = target.x + target.vx * 0.24 - passer.x;
    const leadY = target.y + target.vy * 0.24 - passer.y;
    const dist = Math.hypot(leadX, leadY) || 1;
    const speed = Math.min(760, Math.max(480, dist * 1.7));
    this.releaseBall(passer, (leadX / dist) * speed, (leadY / dist) * speed, 50);
    passer.kickTimer = 0.22;
    soundEngine.playPass();
    this.spawnRing(this.ball.x, this.ball.y, '#38BDF8');
  }

  private switchToNearestOutfielder() {
    let best: Player | null = null;
    let bestDist = Infinity;
    for (const p of this.players) {
      if (p.team !== 'home' || p.role === 'GK' || p.id === this.activePlayerId) continue;
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (best) {
      this.activePlayerId = best.id;
      soundEngine.playUiTick();
    }
  }

  private performPass(passer: Player, aimX: number, aimY: number) {
    const hasAim = Math.hypot(aimX, aimY) > 0.2;
    const dirX = hasAim ? aimX : passer.facingX;
    const dirY = hasAim ? aimY : passer.facingY;
    const dirLen = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / dirLen;
    const ny = dirY / dirLen;

    let bestTarget: Player | null = null;
    let bestScore = -Infinity;

    for (const mate of this.players) {
      if (mate.team !== passer.team || mate.id === passer.id) continue;
      const dx = mate.x - passer.x;
      const dy = mate.y - passer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10 || dist > 860) continue;
      const dot = (dx / dist) * nx + (dy / dist) * ny;
      if (dot < -0.15) continue;
      const score = dot * 2.2 - dist / 680 + (mate.role !== 'GK' ? 0.25 : -0.4);
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    const passStatBonus =
      passer.id === this.careerPlayerId && this.config.careerPlayer
        ? 1 + (this.config.careerPlayer.attributes.passing - 70) * 0.006
        : 1;

    let vx: number;
    let vy: number;
    if (bestTarget) {
      const leadX = bestTarget.x + bestTarget.vx * 0.22 - passer.x;
      const leadY = bestTarget.y + bestTarget.vy * 0.22 - passer.y;
      const dist = Math.hypot(leadX, leadY) || 1;
      const speed = Math.min(760, Math.max(460, dist * 1.65)) * passStatBonus;
      vx = (leadX / dist) * speed;
      vy = (leadY / dist) * speed;
      if (this.mode !== 'career' && passer.team === 'home' && bestTarget.role !== 'GK') {
        this.activePlayerId = bestTarget.id;
      }
    } else {
      vx = nx * 560 * passStatBonus;
      vy = ny * 560 * passStatBonus;
    }

    if (passer.team === 'home') {
      this.lastHomePasserId = passer.id;
      this.lastHomePassTimer = 4.5;
    }

    this.releaseBall(passer, vx, vy, 55);
    passer.kickTimer = 0.22;
    soundEngine.playPass();
    this.spawnRing(this.ball.x, this.ball.y, '#FFFFFF');
  }

  private performShot(shooter: Player, power: number, aimX: number, aimY: number) {
    const targetGoalX = shooter.team === 'home' ? PITCH_W + 14 : -14;
    const baseCenterY = PITCH_H / 2;

    const aimOffsetY = Math.abs(aimY) > 0.15 ? aimY * (GOAL_HALF_H - 16) : (Math.random() - 0.5) * 44;
    const dx = targetGoalX - shooter.x;
    const dy = baseCenterY + aimOffsetY - shooter.y;
    const dist = Math.hypot(dx, dy) || 1;

    let dirX = dx / dist;
    let dirY = dy / dist;
    if (Math.hypot(aimX, aimY) > 0.25 && ((shooter.team === 'home' && aimX < -0.5) || (shooter.team === 'away' && aimX > 0.5))) {
      dirX = aimX;
      dirY = aimY;
      const l = Math.hypot(dirX, dirY) || 1;
      dirX /= l;
      dirY /= l;
    }

    const shootStatBonus =
      shooter.id === this.careerPlayerId && this.config.careerPlayer
        ? 1 + (this.config.careerPlayer.attributes.shooting - 70) * 0.007
        : 1;

    const speed = (640 + power * 430) * shootStatBonus;
    const loft = 140 + power * 195;

    this.releaseBall(shooter, dirX * speed, dirY * speed, loft);
    shooter.kickTimer = 0.28;
    shooter.facingX = dirX;
    shooter.facingY = dirY;

    if (shooter.team === 'home') this.stats.homeShots++;
    else this.stats.awayShots++;

    if (this.mode === 'career' && shooter.id === this.careerPlayerId) {
      this.careerPerf.shots++;
      this.recomputeCareerRating();
    }

    soundEngine.playKick(power);
    this.spawnRing(this.ball.x, this.ball.y, power > 0.75 ? '#FACC15' : '#FFFFFF');
    this.spawnDust(shooter.x, shooter.y, 5);
  }

  private performTackle(player: Player, aimX: number, aimY: number) {
    let dirX = Math.hypot(aimX, aimY) > 0.2 ? aimX : this.ball.x - player.x;
    let dirY = Math.hypot(aimX, aimY) > 0.2 ? aimY : this.ball.y - player.y;
    const len = Math.hypot(dirX, dirY) || 1;
    dirX /= len;
    dirY /= len;

    const physBonus =
      player.id === this.careerPlayerId && this.config.careerPlayer
        ? 1 + (this.config.careerPlayer.attributes.physical - 70) * 0.006
        : 1;

    player.facingX = dirX;
    player.facingY = dirY;
    player.tackleTimer = 0.26;
    player.tackleCooldown = 0.72;
    player.vx = dirX * 485 * physBonus;
    player.vy = dirY * 485 * physBonus;

    soundEngine.playTackle();
    this.spawnDust(player.x, player.y, 7);
  }

  private releaseBall(player: Player, vx: number, vy: number, vz: number) {
    this.ball.ownerId = null;
    this.ball.pickupCooldown = 0.16;
    this.ball.vx = vx;
    this.ball.vy = vy;
    this.ball.vz = vz;
    this.ball.lastTouchTeam = player.team;
    this.ball.lastTouchName = player.name;
    this.ball.x = player.x + (vx / (Math.hypot(vx, vy) || 1)) * 22;
    this.ball.y = player.y + (vy / (Math.hypot(vx, vy) || 1)) * 22;
  }

  private updatePlayers(dt: number, input: InputState) {
    const diffMult = this.getDifficultyMult();

    // Pick closest AI presser for each team
    const awayPresser = this.findNearestOutfielder('away');
    const homePresser = this.findNearestOutfielder('home', this.activePlayerId);

    for (const p of this.players) {
      if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
      if (p.tackleCooldown > 0) p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
      if (p.diveTimer > 0) p.diveTimer = Math.max(0, p.diveTimer - dt);

      if (p.tackleTimer > 0) {
        p.tackleTimer = Math.max(0, p.tackleTimer - dt);
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.08, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        this.clampPlayerToPitch(p);
        this.checkTackleSteal(p);
        continue;
      }

      if (p.stunTimer > 0) {
        p.vx *= Math.pow(0.05, dt);
        p.vy *= Math.pow(0.05, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        this.clampPlayerToPitch(p);
        continue;
      }

      if (p.role === 'GK') {
        this.updateGoalkeeper(p, dt, diffMult);
        continue;
      }

      let moveX = 0;
      let moveY = 0;
      let wantsSprint = false;

      if (p.id === this.activePlayerId) {
        moveX = input.moveX;
        moveY = input.moveY;
        wantsSprint = input.sprint;
      } else {
        const ai = this.computeOutfieldAI(p, dt, diffMult, p.id === awayPresser?.id || p.id === homePresser?.id);
        moveX = ai.moveX;
        moveY = ai.moveY;
        wantsSprint = ai.sprint;
      }

      const moveMag = Math.hypot(moveX, moveY);
      const isMoving = moveMag > 0.08;

      const physBonus =
        p.id === this.careerPlayerId && this.config.careerPlayer
          ? 1 + (this.config.careerPlayer.attributes.physical - 70) * 0.01
          : 1;

      if (wantsSprint && isMoving && p.stamina > 6) {
        p.sprinting = true;
        p.stamina = Math.max(0, p.stamina - (dt * 32) / physBonus);
        if (Math.random() < dt * 10) {
          this.spawnDust(p.x, p.y + 8, 1);
        }
      } else {
        p.sprinting = false;
        p.stamina = Math.min(100, p.stamina + dt * (isMoving ? 15 : 28) * physBonus);
      }

      const hasBall = this.ball.ownerId === p.id;
      const paceBonus =
        p.id === this.careerPlayerId && this.config.careerPlayer
          ? 1 + (this.config.careerPlayer.attributes.pace - 70) * 0.008
          : 1;
      const baseSpeed = (p.team === 'home' ? 245 : 232 * diffMult.speed) * paceBonus;
      const sprintBonus = p.sprinting ? 1.36 : 1.0;
      const dribblePenalty = hasBall ? 0.9 : 1.0;
      const chargePenalty = p.id === this.activePlayerId && this.isChargingShot ? 0.78 : 1.0;

      const maxSpeed = baseSpeed * sprintBonus * dribblePenalty * chargePenalty;
      const targetVx = moveX * maxSpeed;
      const targetVy = moveY * maxSpeed;

      const accel = 14;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
      p.vy += (targetVy - p.vy) * Math.min(1, dt * accel);

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this.clampPlayerToPitch(p);

      const speedNow = Math.hypot(p.vx, p.vy);
      if (speedNow > 16) {
        p.facingX = p.vx / speedNow;
        p.facingY = p.vy / speedNow;
        p.runCycle += dt * (speedNow * 0.055);
      }
    }
  }

  private getDifficultyMult(): { speed: number; reaction: number; shotPower: number } {
    if (this.config.difficulty === 'easy') return { speed: 0.85, reaction: 0.72, shotPower: 0.58 };
    if (this.config.difficulty === 'hard') return { speed: 1.06, reaction: 1.15, shotPower: 0.88 };
    return { speed: 0.96, reaction: 0.95, shotPower: 0.74 };
  }

  private findNearestOutfielder(team: 'home' | 'away', excludeId?: string): Player | null {
    let best: Player | null = null;
    let bestDist = Infinity;
    for (const p of this.players) {
      if (p.team !== team || p.role === 'GK' || p.id === excludeId) continue;
      const d = Math.hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private updateGoalkeeper(gk: Player, dt: number, diffMult: { speed: number; reaction: number }) {
    const isHome = gk.team === 'home';
    const goalX = isHome ? 46 : PITCH_W - 46;
    const cy = PITCH_H / 2;

    if (this.ball.ownerId === gk.id) {
      this.gkHoldTimer += dt;
      gk.facingX = isHome ? 1 : -1;
      gk.facingY = 0;
      gk.vx *= 0.8;
      gk.vy *= 0.8;
      if (this.gkHoldTimer > 0.6) {
        this.gkHoldTimer = 0;
        const aimX = isHome ? 1 : -1;
        const aimY = Math.random() > 0.5 ? -0.45 : 0.45;
        this.performPass(gk, aimX, aimY);
      }
      return;
    }

    // Track ball Y clamped to goal mouth
    const targetY = Math.max(cy - GOAL_HALF_H + 18, Math.min(cy + GOAL_HALF_H - 18, this.ball.y));
    const ballNearBox = isHome ? this.ball.x < 230 : this.ball.x > PITCH_W - 230;
    const targetX = ballNearBox && !this.ball.ownerId ? (isHome ? Math.min(150, this.ball.x) : Math.max(PITCH_W - 150, this.ball.x)) : goalX;

    // Trigger dive if fast shot incoming
    const fastShotTowardMe =
      !this.ball.ownerId &&
      ((isHome && this.ball.vx < -280 && this.ball.x < 340) || (!isHome && this.ball.vx > 280 && this.ball.x > PITCH_W - 340));

    if (fastShotTowardMe && gk.diveTimer <= 0 && Math.abs(this.ball.y - gk.y) > 22) {
      gk.diveTimer = 0.42;
      gk.diveDirY = Math.sign(this.ball.y - gk.y);
      gk.vy = gk.diveDirY * 320 * diffMult.reaction;
    }

    if (gk.diveTimer > 0) {
      gk.y += gk.vy * dt;
      gk.vy *= Math.pow(0.15, dt);
    } else {
      const dx = targetX - gk.x;
      const dy = targetY - gk.y;
      const dist = Math.hypot(dx, dy);
      const maxSpeed = 205 * diffMult.reaction;
      if (dist > 4) {
        gk.vx = (dx / dist) * Math.min(maxSpeed, dist * 5);
        gk.vy = (dy / dist) * Math.min(maxSpeed, dist * 5);
      } else {
        gk.vx = 0;
        gk.vy = 0;
      }
      gk.x += gk.vx * dt;
      gk.y += gk.vy * dt;
      gk.facingX = isHome ? 1 : -1;
      gk.facingY = (this.ball.y - gk.y) * 0.01;
      if (Math.hypot(gk.vx, gk.vy) > 12) {
        gk.runCycle += dt * 9;
      }
    }

    this.clampPlayerToPitch(gk);
  }

  private computeOutfieldAI(
    p: Player,
    _dt: number,
    diffMult: { speed: number; reaction: number; shotPower: number },
    isPresser: boolean
  ): { moveX: number; moveY: number; sprint: boolean } {
    const isHome = p.team === 'home';
    const attackDir = isHome ? 1 : -1;
    const owner = this.ball.ownerId ? this.players.find((pl) => pl.id === this.ball.ownerId) : null;
    const teamHasBall = owner?.team === p.team;
    const oppHasBall = owner && owner.team !== p.team;

    // If THIS AI player has the ball (Away team)
    if (owner?.id === p.id) {
      const goalX = isHome ? PITCH_W : 0;
      const goalY = PITCH_H / 2;
      const distToGoal = Math.hypot(goalX - p.x, goalY - p.y);

      // Shoot when in range!
      if (distToGoal < 330) {
        this.performShot(p, diffMult.shotPower + Math.random() * 0.2, attackDir, (Math.random() - 0.5) * 0.8);
        return { moveX: 0, moveY: 0, sprint: false };
      }

      // Check if an opponent is closely pressing -> pass to open teammate forward!
      let nearestOpp = Infinity;
      for (let i = 0; i < this.players.length; i++) {
        const o = this.players[i];
        if (o.team !== p.team) {
          const od = Math.hypot(o.x - p.x, o.y - p.y);
          if (od < nearestOpp) nearestOpp = od;
        }
      }

      if (nearestOpp < 78 && Math.random() < 0.08 * diffMult.reaction) {
        this.performPass(p, attackDir, (Math.random() - 0.5) * 0.9);
        return { moveX: 0, moveY: 0, sprint: false };
      }

      // Dribble toward goal, weaving slightly around defenders
      let dx = goalX - p.x;
      let dy = goalY - p.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;

      // Avoid close opponent
      for (const o of this.players) {
        if (o.team === p.team) continue;
        const od = Math.hypot(o.x - p.x, o.y - p.y);
        if (od < 95 && od > 1) {
          dy += ((p.y - o.y) / od) * 0.75;
        }
      }

      const l2 = Math.hypot(dx, dy) || 1;
      return { moveX: dx / l2, moveY: dy / l2, sprint: p.stamina > 35 };
    }

    // If opponent has ball and this AI is the designated presser
    if ((oppHasBall || !owner) && isPresser) {
      const dx = this.ball.x - p.x;
      const dy = this.ball.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;

      // Away AI occasionally lunges for a tackle when close
      if (p.team === 'away' && oppHasBall && dist < 58 && p.tackleCooldown <= 0 && Math.random() < 0.045 * diffMult.reaction) {
        this.performTackle(p, dx / dist, dy / dist);
      }

      return { moveX: dx / dist, moveY: dy / dist, sprint: dist > 110 && p.stamina > 25 };
    }

    // Tactical formation positioning
    const ballShiftX = (this.ball.x - PITCH_W / 2) * 0.45;
    const attackPush = teamHasBall ? attackDir * 165 : -attackDir * 95;
    let targetX = p.homeX + ballShiftX * 0.5 + attackPush;
    let targetY = p.homeY + (this.ball.y - PITCH_H / 2) * 0.3;

    if (p.role === 'DEF') {
      targetX = isHome ? Math.max(180, Math.min(PITCH_W * 0.56, this.ball.x - 190)) : Math.min(PITCH_W - 180, Math.max(PITCH_W * 0.44, this.ball.x + 190));
      targetY = PITCH_H / 2 + (this.ball.y - PITCH_H / 2) * 0.48;
    } else if (p.role === 'FWD') {
      targetX = isHome ? Math.min(PITCH_W - 135, Math.max(PITCH_W * 0.46, this.ball.x + 185)) : Math.max(135, Math.min(PITCH_W * 0.54, this.ball.x - 185));
    }

    targetX = Math.max(85, Math.min(PITCH_W - 85, targetX));
    targetY = Math.max(70, Math.min(PITCH_H - 70, targetY));

    const dx = targetX - p.x;
    const dy = targetY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) return { moveX: 0, moveY: 0, sprint: false };
    return { moveX: dx / dist, moveY: dy / dist, sprint: dist > 190 && p.stamina > 50 };
  }

  private checkTackleSteal(tackler: Player) {
    const ballDist = Math.hypot(this.ball.x - tackler.x, this.ball.y - tackler.y);
    if (ballDist < PLAYER_RADIUS + BALL_RADIUS + 10) {
      if (this.ball.ownerId && this.ball.ownerId !== tackler.id) {
        const victim = this.players.find((p) => p.id === this.ball.ownerId);
        if (victim && victim.team !== tackler.team) {
          victim.stunTimer = 0.55;
          this.ball.ownerId = tackler.id;
          this.ball.lastTouchTeam = tackler.team;
          this.ball.lastTouchName = tackler.name;
          if (tackler.team === 'home' && tackler.role !== 'GK' && this.mode !== 'career') {
            this.activePlayerId = tackler.id;
          }
          if (this.mode === 'career' && tackler.id === this.careerPlayerId) {
            this.careerPerf.tackles++;
            this.recomputeCareerRating();
          }
          soundEngine.playPass();
          this.spawnRing(this.ball.x, this.ball.y, '#FACC15');
        }
      } else if (!this.ball.ownerId) {
        this.ball.ownerId = tackler.id;
        this.ball.lastTouchTeam = tackler.team;
        this.ball.lastTouchName = tackler.name;
        if (tackler.team === 'home' && tackler.role !== 'GK' && this.mode !== 'career') {
          this.activePlayerId = tackler.id;
        }
      }
    }
  }

  private clampPlayerToPitch(p: Player) {
    const margin = 16;
    p.x = Math.max(margin, Math.min(PITCH_W - margin, p.x));
    p.y = Math.max(margin, Math.min(PITCH_H - margin, p.y));
  }

  private updateBallPhysics(dt: number, checkGoals: boolean) {
    // Record motion trail for fast shots without allocating arrays every frame
    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    if (!this.ball.ownerId && speed > 440 && this.ball.trail.length < 6) {
      this.ball.trail.push({ x: this.ball.x, y: this.ball.y, z: this.ball.z, alpha: 0.55 });
    }
    for (let i = this.ball.trail.length - 1; i >= 0; i--) {
      const tr = this.ball.trail[i];
      tr.alpha -= dt * 3.2;
      if (tr.alpha <= 0.02) {
        this.ball.trail.splice(i, 1);
      }
    }

    if (this.ball.ownerId) {
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner) {
        const dribbleOffset = 18 + Math.sin(owner.runCycle * 2) * 2.5;
        const targetX = owner.x + owner.facingX * dribbleOffset;
        const targetY = owner.y + owner.facingY * dribbleOffset;
        this.ball.x += (targetX - this.ball.x) * Math.min(1, dt * 26);
        this.ball.y += (targetY - this.ball.y) * Math.min(1, dt * 26);
        this.ball.z = Math.max(0, this.ball.z - dt * 120);
        this.ball.vx = owner.vx;
        this.ball.vy = owner.vy;
        this.ball.angle += Math.hypot(owner.vx, owner.vy) * dt * 0.05;
        return;
      } else {
        this.ball.ownerId = null;
      }
    }

    // Free ball physics
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;

    if (this.ball.z > 0 || this.ball.vz > 0) {
      this.ball.vz -= 780 * dt; // Gravity
      if (this.ball.z <= 0) {
        this.ball.z = 0;
        if (Math.abs(this.ball.vz) > 75) {
          this.ball.vz = -this.ball.vz * 0.52;
        } else {
          this.ball.vz = 0;
        }
      }
    }

    const friction = this.ball.z > 2 ? 0.65 : 0.22;
    this.ball.vx *= Math.pow(friction, dt);
    this.ball.vy *= Math.pow(friction, dt);
    this.ball.angle += Math.hypot(this.ball.vx, this.ball.vy) * dt * 0.045;

    const cy = PITCH_H / 2;
    const inGoalMouthY = Math.abs(this.ball.y - cy) < GOAL_HALF_H - BALL_RADIUS * 0.4;

    // Goal detection
    if (checkGoals && inGoalMouthY && this.ball.z < GOAL_HEIGHT) {
      if (this.ball.x < -BALL_RADIUS * 0.4) {
        this.triggerGoal('away');
        return;
      }
      if (this.ball.x > PITCH_W + BALL_RADIUS * 0.4) {
        this.triggerGoal('home');
        return;
      }
    }

    // Top & bottom sideline cushions
    if (this.ball.y < BALL_RADIUS) {
      this.ball.y = BALL_RADIUS;
      this.ball.vy = Math.abs(this.ball.vy) * 0.78;
      this.spawnDust(this.ball.x, this.ball.y, 3);
    } else if (this.ball.y > PITCH_H - BALL_RADIUS) {
      this.ball.y = PITCH_H - BALL_RADIUS;
      this.ball.vy = -Math.abs(this.ball.vy) * 0.78;
      this.spawnDust(this.ball.x, this.ball.y, 3);
    }

    // Goalposts & Endline walls (no per-frame array allocation)
    for (let i = 0; i < 4; i++) {
      const postX = i < 2 ? 0 : PITCH_W;
      const postY = i % 2 === 0 ? cy - GOAL_HALF_H : cy + GOAL_HALF_H;
      const dx = this.ball.x - postX;
      const dy = this.ball.y - postY;
      const dist = Math.hypot(dx, dy);
      const minD = BALL_RADIUS + 6;
      if (dist < minD && dist > 0.001 && this.ball.z < GOAL_HEIGHT) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.ball.x = postX + nx * minD;
        this.ball.y = postY + ny * minD;
        const dot = this.ball.vx * nx + this.ball.vy * ny;
        if (dot < 0) {
          this.ball.vx = (this.ball.vx - 2 * dot * nx) * 0.8;
          this.ball.vy = (this.ball.vy - 2 * dot * ny) * 0.8;
          soundEngine.playPostHit();
        }
      }
    }

    // Inside goal net bounds (during GOAL celebration)
    if (!checkGoals) {
      if (this.ball.x < -GOAL_DEPTH + BALL_RADIUS) {
        this.ball.x = -GOAL_DEPTH + BALL_RADIUS;
        this.ball.vx = Math.abs(this.ball.vx) * 0.25;
      }
      if (this.ball.x > PITCH_W + GOAL_DEPTH - BALL_RADIUS) {
        this.ball.x = PITCH_W + GOAL_DEPTH - BALL_RADIUS;
        this.ball.vx = -Math.abs(this.ball.vx) * 0.25;
      }
      if (this.ball.x < 0 || this.ball.x > PITCH_W) {
        if (this.ball.y < cy - GOAL_HALF_H + BALL_RADIUS) {
          this.ball.y = cy - GOAL_HALF_H + BALL_RADIUS;
          this.ball.vy = Math.abs(this.ball.vy) * 0.35;
        }
        if (this.ball.y > cy + GOAL_HALF_H - BALL_RADIUS) {
          this.ball.y = cy + GOAL_HALF_H - BALL_RADIUS;
          this.ball.vy = -Math.abs(this.ball.vy) * 0.35;
        }
      }
      return;
    }

    // Endlines outside goal mouth
    if (!inGoalMouthY) {
      if (this.ball.x < BALL_RADIUS) {
        this.ball.x = BALL_RADIUS;
        this.ball.vx = Math.abs(this.ball.vx) * 0.78;
      } else if (this.ball.x > PITCH_W - BALL_RADIUS) {
        this.ball.x = PITCH_W - BALL_RADIUS;
        this.ball.vx = -Math.abs(this.ball.vx) * 0.78;
      }
    }

    // Pickup loose ball
    if (this.ball.pickupCooldown <= 0 && this.ball.z < 36) {
      for (const p of this.players) {
        if (p.stunTimer > 0) continue;
        const reach = p.role === 'GK' && p.diveTimer > 0 ? 34 : PLAYER_RADIUS + BALL_RADIUS + 4;
        const d = Math.hypot(this.ball.x - p.x, this.ball.y - p.y);
        if (d < reach) {
          this.ball.ownerId = p.id;
          this.ball.lastTouchTeam = p.team;
          this.ball.lastTouchName = p.name;
          if (p.role === 'GK') {
            this.gkHoldTimer = 0;
          }
          if (p.team === 'home' && p.role !== 'GK' && this.mode !== 'career') {
            this.activePlayerId = p.id;
          }
          break;
        }
      }
    }
  }

  private triggerGoal(scoringTeam: 'home' | 'away') {
    this.phase = 'GOAL';
    this.goalTimer = GOAL_CELEBRATION_DURATION;
    this.goalSecondBurstFired = false;
    this.isChargingShot = false;
    this.shotCharge = 0;
    this.ball.ownerId = null;
    this.ball.vx *= 0.35;
    this.ball.vy *= 0.35;

    if (scoringTeam === 'home') {
      this.stats.homeGoals++;
      this.netShakeRight = 1;
    } else {
      this.stats.awayGoals++;
      this.netShakeLeft = 1;
    }

    this.cameraShake = 1;
    const teamObj = scoringTeam === 'home' ? this.homeTeam : this.awayTeam;
    const matchedScorer =
      this.ball.lastTouchTeam === scoringTeam && this.ball.lastTouchName
        ? this.players.find((p) => p.team === scoringTeam && p.name === this.ball.lastTouchName)
        : undefined;
    const fallbackScorer = this.players.find((p) => p.team === scoringTeam && p.role === 'FWD') ?? this.players[0];
    const scorer = matchedScorer ?? fallbackScorer;

    if (this.mode === 'career' && scoringTeam === 'home') {
      if (scorer.id === this.careerPlayerId) {
        this.careerPerf.goals++;
      } else if (this.lastHomePasserId === this.careerPlayerId && this.lastHomePassTimer > 0) {
        this.careerPerf.assists++;
      }
      this.recomputeCareerRating();
    } else if (this.mode === 'career') {
      this.recomputeCareerRating();
    }

    this.celebrationIdx = (this.celebrationIdx + 1) % CELEBRATIONS.length;
    const cel = CELEBRATIONS[this.celebrationIdx];

    this.goalBanner = {
      team: scoringTeam,
      scorerName: scorer.name,
      scorerId: scorer.id,
      teamName: teamObj.name,
      teamColor: teamObj.primary,
      celebration: cel.type,
      celebrationLabel: cel.label,
    };

    soundEngine.playWhistle(false);
    soundEngine.playGoalCheer();
    this.spawnConfetti(this.ball.x, this.ball.y, teamObj.primary, teamObj.accent);
  }

  private resolveCollisions() {
    // Soft player-to-player separation
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = PLAYER_RADIUS * 1.85;
        if (dist < minD && dist > 0.001) {
          const overlap = (minD - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Body-check steal if dribbling directly into opponent
          if (this.ball.ownerId === a.id && a.team !== b.team && Math.random() < 0.045) {
            this.ball.ownerId = b.id;
            this.ball.lastTouchTeam = b.team;
            this.ball.lastTouchName = b.name;
            a.stunTimer = 0.3;
            if (b.team === 'home' && b.role !== 'GK' && this.mode !== 'career') this.activePlayerId = b.id;
            soundEngine.playPass();
          } else if (this.ball.ownerId === b.id && a.team !== b.team && Math.random() < 0.045) {
            this.ball.ownerId = a.id;
            this.ball.lastTouchTeam = a.team;
            this.ball.lastTouchName = a.name;
            b.stunTimer = 0.3;
            if (a.team === 'home' && a.role !== 'GK' && this.mode !== 'career') this.activePlayerId = a.id;
            soundEngine.playPass();
          }
        }
      }
    }
  }

  private updateCamera(dt: number) {
    const active = this.getActivePlayer();
    const targetX = this.ball.x * 0.72 + active.x * 0.28;
    const targetY = this.ball.y * 0.72 + active.y * 0.28;
    this.camX += (targetX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetY - this.camY) * Math.min(1, dt * 6.5);
  }

  private spawnDust(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        z: 2,
        vx: (Math.random() - 0.5) * 55,
        vy: (Math.random() - 0.5) * 35,
        vz: 25 + Math.random() * 40,
        size: 3 + Math.random() * 4,
        color: '#E7F5DC',
        alpha: 0.75,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        kind: 'dust',
      });
    }
  }

  private spawnRing(x: number, y: number, color: string) {
    this.particles.push({
      x,
      y,
      z: 1,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 12,
      color,
      alpha: 0.85,
      life: 0,
      maxLife: 0.28,
      kind: 'ring',
    });
  }

  private spawnConfetti(x: number, y: number, colorA: string, colorB: string) {
    const colors = [colorA, colorB, '#FFFFFF', '#FACC15', '#38BDF8'];
    for (let i = 0; i < 48; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        z: 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65,
        vz: 140 + Math.random() * 220,
        size: 4 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.9,
        kind: 'confetti',
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.kind === 'ring') {
        pt.size += dt * 115;
        pt.alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z = Math.max(0, pt.z + pt.vz * dt);
        pt.vz -= (pt.kind === 'confetti' ? 320 : 180) * dt;
        pt.alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      }
    }
  }

  private recomputeCareerRating() {
    const winBonus = this.stats.homeGoals > this.stats.awayGoals ? 0.5 : 0;
    const raw =
      6.0 +
      this.careerPerf.goals * 1.25 +
      this.careerPerf.assists * 0.9 +
      this.careerPerf.tackles * 0.45 +
      this.careerPerf.shots * 0.15 +
      winBonus;
    this.careerPerf.rating = Math.min(10, Math.max(5.0, Math.round(raw * 10) / 10));
  }

  public getHudSnapshot(input: InputState): HudSnapshot {
    const active = this.getActivePlayer();
    if (this.mode === 'career') {
      this.recomputeCareerRating();
    }
    return {
      mode: this.mode,
      phase: this.phase,
      timeRemaining: this.timeRemaining,
      homeScore: this.stats.homeGoals,
      awayScore: this.stats.awayGoals,
      stats: { ...this.stats },
      goalBanner: this.goalBanner,
      shotCharge: this.isChargingShot ? this.shotCharge : 0,
      activePlayerName: active.name,
      activePlayerStamina: active.stamina,
      careerPerf: this.mode === 'career' ? { ...this.careerPerf } : null,
      controllerConnected: input.controllerConnected,
      controllerName: input.controllerName,
      inputMode: input.inputMode,
      muted: soundEngine.muted,
    };
  }

  public getCrowdTime(): number {
    return this.crowdTime;
  }
}
