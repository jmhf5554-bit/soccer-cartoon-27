import {
  BALL_RADIUS,
  FootballEngine,
  GOAL_CELEBRATION_DURATION,
  GOAL_DEPTH,
  GOAL_HALF_H,
  PITCH_H,
  PITCH_W,
  PLAYER_RADIUS,
} from './engine';
import { Ball, CelebrationType, LEAGUES, Player, TeamPreset } from './types';

export type CameraPreset = 'broadcast' | 'close' | 'wide';
export type QualityPreset = 'lite' | 'high';

const OUTLINE = '#0F172A';
const WORLD_PAD_X = 115;
const WORLD_PAD_TOP = 205;
const WORLD_PAD_BOTTOM = 75;
const TOTAL_WORLD_W = PITCH_W + WORLD_PAD_X * 2;
const TOTAL_WORLD_H = PITCH_H + WORLD_PAD_TOP + WORLD_PAD_BOTTOM;

interface DrawItem {
  kind: 'player' | 'ball';
  y: number;
  player?: Player;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class Renderer2D {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public quality: QualityPreset;
  public cameraPreset: CameraPreset = 'broadcast';

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  private camX = PITCH_W / 2;
  private camY = PITCH_H / 2;
  private camZoom = 1;

  // Offscreen static stadium + pitch cache for crisp 60fps performance
  private stadiumCache: HTMLCanvasElement;
  private stadiumCacheCtx: CanvasRenderingContext2D;
  private cacheKey = '';

  // Pre-allocated sort buffer (zero per-frame allocations)
  private sortList: DrawItem[] = [];

  constructor(canvas: HTMLCanvasElement, quality: QualityPreset = 'lite') {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('2D canvas unavailable');
    }
    this.ctx = ctx;
    this.quality = quality;

    this.stadiumCache = document.createElement('canvas');
    this.stadiumCache.width = Math.ceil(TOTAL_WORLD_W);
    this.stadiumCache.height = Math.ceil(TOTAL_WORLD_H);
    const cacheCtx = this.stadiumCache.getContext('2d', { alpha: false });
    if (!cacheCtx) {
      throw new Error('Offscreen 2D cache unavailable');
    }
    this.stadiumCacheCtx = cacheCtx;

    for (let i = 0; i < 12; i++) {
      this.sortList.push({ kind: 'player', y: 0 });
    }

    this.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }

  public setQuality(next: QualityPreset) {
    if (this.quality === next) return;
    this.quality = next;
    this.resize(this.viewW, this.viewH);
  }

  public resize(width: number, height: number) {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    const rawDpr = window.devicePixelRatio || 1;
    this.dpr = this.quality === 'lite' ? 1 : Math.min(rawDpr, 1.75);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
  }

  private ensureStadiumCache(engine: FootballEngine) {
    const key = `${engine.homeTeam.id}:${engine.awayTeam.id}:${engine.homeTeam.league}`;
    if (key === this.cacheKey) return;
    this.cacheKey = key;

    const c = this.stadiumCacheCtx;
    c.save();
    // Translate so world (0,0) = pitch top-left
    c.translate(WORLD_PAD_X, WORLD_PAD_TOP);

    // 1. Bright stadium sky & atmosphere backdrop
    const skyGrad = c.createLinearGradient(0, -WORLD_PAD_TOP, 0, PITCH_H + WORLD_PAD_BOTTOM);
    skyGrad.addColorStop(0, '#2563EB');
    skyGrad.addColorStop(0.22, '#60A5FA');
    skyGrad.addColorStop(0.28, '#1E542B');
    skyGrad.addColorStop(1, '#2D7737');
    c.fillStyle = skyGrad;
    c.fillRect(-WORLD_PAD_X, -WORLD_PAD_TOP, TOTAL_WORLD_W, TOTAL_WORLD_H);

    // Soft cartoon clouds in the top sky band
    c.fillStyle = 'rgba(255, 255, 255, 0.25)';
    const clouds = [
      [110, -172, 62, 16],
      [420, -184, 78, 18],
      [830, -176, 70, 16],
      [1140, -168, 56, 15],
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.ellipse(cx - rx * 0.42, cy + 4, rx * 0.55, ry * 0.78, 0, 0, Math.PI * 2);
      c.ellipse(cx + rx * 0.44, cy + 5, rx * 0.5, ry * 0.75, 0, 0, Math.PI * 2);
      c.fill();
    }

    // 2. Stadium Grandstand Bowl & Floodlight Towers
    const standLeft = -WORLD_PAD_X + 18;
    const standW = TOTAL_WORLD_W - 36;
    c.fillStyle = '#0F2744';
    drawRoundedRect(c, standLeft, -155, standW, 126, 20);
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#09182C';
    c.stroke();

    // Stadium tier steps
    c.fillStyle = '#163760';
    c.fillRect(standLeft + 10, -142, standW - 20, 44);
    c.fillStyle = '#1C467A';
    c.fillRect(standLeft + 10, -94, standW - 20, 46);

    // Roof overhang trim
    c.fillStyle = '#F8FAFC';
    drawRoundedRect(c, standLeft + 8, -158, standW - 16, 14, 7);
    c.fill();
    c.strokeStyle = '#1E293B';
    c.lineWidth = 2;
    c.stroke();

    // Corner floodlight towers
    const drawTower = (tx: number) => {
      c.fillStyle = '#CBD5E1';
      c.fillRect(tx - 6, -196, 12, 46);
      c.fillStyle = '#1E293B';
      drawRoundedRect(c, tx - 26, -200, 52, 24, 6);
      c.fill();
      c.fillStyle = '#FEF08A';
      for (let lx = -16; lx <= 16; lx += 10.5) {
        c.beginPath();
        c.arc(tx + lx, -188, 3.6, 0, Math.PI * 2);
        c.fill();
      }
    };
    drawTower(18);
    drawTower(PITCH_W - 18);

    // 3. Perimeter Advertising Boards along top touchline
    const leagueMeta = LEAGUES.find((l) => l.id === engine.homeTeam.league) ?? LEAGUES[0];
    const boardLabels = [
      { text: leagueMeta.name.toUpperCase(), bg: '#0F172A', fg: '#FACC15' },
      { text: `${engine.homeTeam.shortName} 5v5`, bg: engine.homeTeam.primary, fg: engine.homeTeam.textOnPrimary },
      { text: 'FUTEBOL CARTOON', bg: '#0284C7', fg: '#FFFFFF' },
      { text: `${engine.awayTeam.shortName} 5v5`, bg: engine.awayTeam.primary, fg: engine.awayTeam.textOnPrimary },
      { text: 'COPA CARTOON', bg: '#16A34A', fg: '#FFFFFF' },
      { text: leagueMeta.name.toUpperCase(), bg: '#1E293B', fg: '#38BDF8' },
    ];
    const boardY = -44;
    const boardH = 26;
    const boardStart = -24;
    const boardTotalW = PITCH_W + 48;
    const segW = boardTotalW / boardLabels.length;

    c.save();
    c.font = '800 13px "Bricolage Grotesque", system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < boardLabels.length; i++) {
      const bx = boardStart + i * segW;
      const b = boardLabels[i];
      c.fillStyle = b.bg;
      c.fillRect(bx, boardY, segW, boardH);
      c.strokeStyle = '#0F172A';
      c.lineWidth = 2;
      c.strokeRect(bx, boardY, segW, boardH);
      c.fillStyle = b.fg;
      c.fillText(b.text, bx + segW / 2, boardY + boardH / 2 + 0.5);
    }
    c.restore();

    // 4. Vibrant Mowed Grass Surround & Pitch Stripes
    c.fillStyle = '#388E3C';
    drawRoundedRect(c, -68, -14, PITCH_W + 136, PITCH_H + 58, 18);
    c.fill();

    // Outer pitch turf border
    c.fillStyle = '#42A447';
    c.fillRect(-16, -10, PITCH_W + 32, PITCH_H + 20);

    // 10 crisp alternating vertical grass stripes
    const stripeCount = 10;
    const stripeW = PITCH_W / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      c.fillStyle = i % 2 === 0 ? '#49B54E' : '#55C45A';
      c.fillRect(i * stripeW, 0, stripeW + 0.5, PITCH_H);
    }

    // Subtle turf wear patches in both 6-yard boxes
    c.fillStyle = 'rgba(139, 109, 59, 0.14)';
    c.beginPath();
    c.ellipse(52, PITCH_H / 2, 42, 76, 0, 0, Math.PI * 2);
    c.ellipse(PITCH_W - 52, PITCH_H / 2, 42, 76, 0, 0, Math.PI * 2);
    c.fill();

    // Subtle sunlit radial sheen across center pitch
    const sunSheen = c.createRadialGradient(PITCH_W * 0.5, PITCH_H * 0.42, 40, PITCH_W * 0.5, PITCH_H * 0.5, 760);
    sunSheen.addColorStop(0, 'rgba(255, 255, 220, 0.11)');
    sunSheen.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    c.fillStyle = sunSheen;
    c.fillRect(0, 0, PITCH_W, PITCH_H);

    // 5. Crisp White Pitch Markings
    const cy = PITCH_H / 2;
    c.strokeStyle = 'rgba(255, 255, 255, 0.93)';
    c.fillStyle = 'rgba(255, 255, 255, 0.93)';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Touchline & goal lines
    c.strokeRect(0, 0, PITCH_W, PITCH_H);

    // Halfway line & center circle
    c.beginPath();
    c.moveTo(PITCH_W / 2, 0);
    c.lineTo(PITCH_W / 2, PITCH_H);
    c.stroke();

    c.beginPath();
    c.arc(PITCH_W / 2, cy, 92, 0, Math.PI * 2);
    c.stroke();

    c.beginPath();
    c.arc(PITCH_W / 2, cy, 6.5, 0, Math.PI * 2);
    c.fill();

    // Left Penalty Area & 6-yard box
    const penW = 185;
    const penHalfH = 195;
    const sixW = 68;
    const sixHalfH = 112;
    c.strokeRect(0, cy - penHalfH, penW, penHalfH * 2);
    c.strokeRect(0, cy - sixHalfH, sixW, sixHalfH * 2);
    c.beginPath();
    c.arc(128, cy, 5.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(128, cy, 76, -0.72, 0.72);
    c.stroke();

    // Right Penalty Area & 6-yard box
    c.strokeRect(PITCH_W - penW, cy - penHalfH, penW, penHalfH * 2);
    c.strokeRect(PITCH_W - sixW, cy - sixHalfH, sixW, sixHalfH * 2);
    c.beginPath();
    c.arc(PITCH_W - 128, cy, 5.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(PITCH_W - 128, cy, 76, Math.PI - 0.72, Math.PI + 0.72);
    c.stroke();

    // Corner arcs
    const cr = 22;
    c.beginPath();
    c.arc(0, 0, cr, 0, Math.PI / 2);
    c.stroke();
    c.beginPath();
    c.arc(PITCH_W, 0, cr, Math.PI / 2, Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(PITCH_W, PITCH_H, cr, Math.PI, Math.PI * 1.5);
    c.stroke();
    c.beginPath();
    c.arc(0, PITCH_H, cr, Math.PI * 1.5, Math.PI * 2);
    c.stroke();

    c.restore();
  }

  public render(engine: FootballEngine, dt: number) {
    this.ensureStadiumCache(engine);
    this.updateCamera(engine, dt);

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Base background fill outside world bounds
    ctx.fillStyle = '#1E542B';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Apply camera transform
    ctx.translate(this.viewW / 2, this.viewH / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // 1. Draw cached stadium, stands, ad-boards, turf & lines in one fast blit
    ctx.drawImage(this.stadiumCache, -WORLD_PAD_X, -WORLD_PAD_TOP);

    const time = engine.getCrowdTime();

    // 2. Animated spectators in the bleachers
    this.drawCrowd(ctx, engine, time);

    // 3. Corner flags fluttering
    this.drawCornerFlags(ctx, engine.homeTeam, engine.awayTeam, time);

    // 4. Goal net backs (drawn behind players/ball when ball enters goal)
    this.drawGoalBack(ctx, 'left', engine.netShakeLeft);
    this.drawGoalBack(ctx, 'right', engine.netShakeRight);

    // 5. Ground particles (pass/kick rings)
    this.drawGroundParticles(ctx, engine);

    // 6. Active player target ring & shot charge arc under feet
    if (engine.phase !== 'TITLE') {
      const active = engine.players.find((p) => p.id === engine.activePlayerId);
      if (active) {
        this.drawActiveRing(ctx, active, engine.isChargingShot ? engine.shotCharge : 0);
      }
    }

    // 7. Contact shadows for all players & ball
    for (let i = 0; i < engine.players.length; i++) {
      this.drawPlayerShadow(ctx, engine.players[i], engine);
    }
    this.drawBallShadow(ctx, engine.ball);

    // 8. Ball motion trail
    this.drawBallTrail(ctx, engine.ball);

    // 9. Depth-sorted players & ball
    const itemCount = engine.players.length + 1;
    while (this.sortList.length < itemCount) {
      this.sortList.push({ kind: 'player', y: 0 });
    }
    for (let i = 0; i < engine.players.length; i++) {
      const slot = this.sortList[i];
      slot.kind = 'player';
      slot.y = engine.players[i].y;
      slot.player = engine.players[i];
    }
    const ballSlot = this.sortList[engine.players.length];
    ballSlot.kind = 'ball';
    ballSlot.y = engine.ball.y;
    ballSlot.player = undefined;

    // Insertion sort on pre-allocated slice (11 items -> fastest, 0 allocations)
    for (let i = 1; i < itemCount; i++) {
      const curKind = this.sortList[i].kind;
      const curY = this.sortList[i].y;
      const curPlayer = this.sortList[i].player;
      let j = i - 1;
      while (j >= 0 && this.sortList[j].y > curY) {
        this.sortList[j + 1].kind = this.sortList[j].kind;
        this.sortList[j + 1].y = this.sortList[j].y;
        this.sortList[j + 1].player = this.sortList[j].player;
        j--;
      }
      this.sortList[j + 1].kind = curKind;
      this.sortList[j + 1].y = curY;
      this.sortList[j + 1].player = curPlayer;
    }

    const celActive = engine.phase === 'GOAL' && Boolean(engine.goalBanner);
    const celElapsed = celActive ? Math.max(0, GOAL_CELEBRATION_DURATION - engine.goalTimer) : 0;

    for (let i = 0; i < itemCount; i++) {
      const item = this.sortList[i];
      if (item.kind === 'ball') {
        this.drawBall(ctx, engine.ball);
      } else if (item.player) {
        const p = item.player;
        const team = p.team === 'home' ? engine.homeTeam : engine.awayTeam;
        const isActive = p.id === engine.activePlayerId && engine.phase !== 'TITLE';
        const isScorer = celActive && engine.goalBanner?.scorerId === p.id;
        const isWinningMate = celActive && engine.goalBanner?.team === p.team && !isScorer;
        this.drawCartoonPlayer(
          ctx,
          p,
          team,
          isActive,
          isScorer ? engine.goalBanner!.celebration : undefined,
          isWinningMate,
          celElapsed,
          time
        );
      }
    }

    // 10. Goal front posts & top crossbar
    this.drawGoalFront(ctx, 'left');
    this.drawGoalFront(ctx, 'right');

    // 11. Airborne particles (dust & confetti)
    this.drawAirParticles(ctx, engine);

    ctx.restore();
  }

  private updateCamera(engine: FootballEngine, dt: number) {
    const fitZoom = Math.min(this.viewW / TOTAL_WORLD_W, this.viewH / TOTAL_WORLD_H);
    const pitchFitZoom = Math.min(this.viewW / (PITCH_W + 170), this.viewH / (PITCH_H + 220));

    let targetZoom = pitchFitZoom;
    let targetX = engine.camX;
    let targetY = engine.camY - 40;

    if (engine.phase === 'TITLE') {
      targetZoom = Math.max(fitZoom, pitchFitZoom * 0.96);
      targetX = engine.camX;
      targetY = PITCH_H * 0.42;
    } else if (engine.phase === 'GOAL' && engine.goalBanner) {
      const scorer = engine.players.find((p) => p.id === engine.goalBanner?.scorerId);
      targetZoom = pitchFitZoom * 1.46;
      targetX = scorer ? scorer.x : engine.camX;
      targetY = (scorer ? scorer.y : engine.camY) - 24;
    } else {
      if (this.cameraPreset === 'wide') {
        targetZoom = Math.max(fitZoom, pitchFitZoom * 0.95);
        targetX = PITCH_W / 2 + (engine.camX - PITCH_W / 2) * 0.25;
        targetY = PITCH_H * 0.44 + (engine.camY - PITCH_H / 2) * 0.2;
      } else if (this.cameraPreset === 'close') {
        targetZoom = pitchFitZoom * 1.38;
        targetX = engine.camX;
        targetY = engine.camY - 12;
      } else {
        targetZoom = pitchFitZoom * 1.14;
        targetX = PITCH_W / 2 + (engine.camX - PITCH_W / 2) * 0.68;
        targetY = PITCH_H * 0.46 + (engine.camY - PITCH_H / 2) * 0.55;
      }
    }

    // Keep camera inside stadium world bounds when zoomed in
    const halfVisW = this.viewW / (2 * targetZoom);
    const halfVisH = this.viewH / (2 * targetZoom);
    const minX = -WORLD_PAD_X + halfVisW;
    const maxX = PITCH_W + WORLD_PAD_X - halfVisW;
    const minY = -WORLD_PAD_TOP + halfVisH;
    const maxY = PITCH_H + WORLD_PAD_BOTTOM - halfVisH;

    if (minX < maxX) targetX = clamp(targetX, minX, maxX);
    else targetX = PITCH_W / 2;

    if (minY < maxY) targetY = clamp(targetY, minY, maxY);
    else targetY = PITCH_H / 2 - 48;

    const shakeX = engine.cameraShake > 0 ? (Math.random() - 0.5) * 18 * engine.cameraShake : 0;
    const shakeY = engine.cameraShake > 0 ? (Math.random() - 0.5) * 14 * engine.cameraShake : 0;

    const lambda = engine.phase === 'TITLE' ? 3.5 : engine.phase === 'GOAL' ? 5.8 : 7.5;
    this.camX = damp(this.camX, targetX, lambda, dt) + shakeX;
    this.camY = damp(this.camY, targetY, lambda, dt) + shakeY;
    this.camZoom = damp(this.camZoom, targetZoom, lambda, dt);
  }

  private drawCrowd(ctx: CanvasRenderingContext2D, engine: FootballEngine, time: number) {
    const isGoal = engine.phase === 'GOAL';
    const jumpSpeed = isGoal ? 11 : 4.2;
    const jumpAmp = isGoal ? 7.5 : 2.2;
    const step = this.quality === 'lite' ? 2 : 1;

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = OUTLINE;

    for (let i = 0; i < engine.spectators.length; i += step) {
      const s = engine.spectators[i];
      const baseY = -66 - s.row * 36;
      const bounce = Math.abs(Math.sin(time * jumpSpeed + s.phase)) * jumpAmp;
      const sx = s.x;
      const sy = baseY - bounce;

      // Little torso
      ctx.fillStyle = s.shirtColor;
      ctx.beginPath();
      ctx.roundRect(sx - 6.5, sy - 6, 13, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Cheering raised arms on GOAL
      if (isGoal) {
        ctx.strokeStyle = s.skinColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy - 2);
        ctx.lineTo(sx - 10, sy - 11 - Math.sin(time * 14 + s.phase) * 2);
        ctx.moveTo(sx + 6, sy - 2);
        ctx.lineTo(sx + 10, sy - 11 + Math.sin(time * 14 + s.phase) * 2);
        ctx.stroke();
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.6;
      }

      // Cartoon head
      ctx.fillStyle = s.skinColor;
      ctx.beginPath();
      ctx.arc(sx, sy - 11, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair cap
      ctx.fillStyle = s.hairColor;
      ctx.beginPath();
      ctx.arc(sx, sy - 13, 5.4, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCornerFlags(ctx: CanvasRenderingContext2D, home: TeamPreset, away: TeamPreset, time: number) {
    const corners: Array<[number, number, string]> = [
      [0, 0, home.primary],
      [0, PITCH_H, home.accent],
      [PITCH_W, 0, away.primary],
      [PITCH_W, PITCH_H, away.accent],
    ];
    for (let i = 0; i < corners.length; i++) {
      const [x, y, color] = corners[i];
      const wave = Math.sin(time * 5 + i) * 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 24);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x + 14, y - 20 + wave * 0.5);
      ctx.lineTo(x, y - 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawGoalBack(ctx: CanvasRenderingContext2D, side: 'left' | 'right', shake: number) {
    const cy = PITCH_H / 2;
    const gx = side === 'left' ? 0 : PITCH_W;
    const dir = side === 'left' ? -1 : 1;
    const bulge = shake * 10 * dir;
    const backX = gx + dir * GOAL_DEPTH + bulge;
    const topY = cy - GOAL_HALF_H;
    const botY = cy + GOAL_HALF_H;

    // Net floor shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(backX, topY - 8);
    ctx.lineTo(backX, botY - 8);
    ctx.lineTo(gx, botY);
    ctx.closePath();
    ctx.fill();

    // Crisp net mesh lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let y = topY; y <= botY; y += 16) {
      ctx.moveTo(gx, y);
      ctx.lineTo(backX, y - 8);
    }
    for (let step = 0.25; step <= 1; step += 0.25) {
      const x = gx + (backX - gx) * step;
      const yShift = -8 * step;
      ctx.moveTo(x, topY + yShift);
      ctx.lineTo(x, botY + yShift);
    }
    ctx.stroke();

    // Back stanchions
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(backX, topY - 12);
    ctx.lineTo(backX, botY - 12);
    ctx.lineTo(gx, botY);
    ctx.stroke();
  }

  private drawGoalFront(ctx: CanvasRenderingContext2D, side: 'left' | 'right') {
    const cy = PITCH_H / 2;
    const gx = side === 'left' ? 0 : PITCH_W;
    const topY = cy - GOAL_HALF_H;
    const botY = cy + GOAL_HALF_H;
    const lift = 18;

    // Angled 2.5D white goal frame with dark cartoon outline
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(gx, topY - lift);
    ctx.lineTo(gx, botY - lift);
    ctx.lineTo(gx, botY);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(gx, topY - lift);
    ctx.lineTo(gx, botY - lift);
    ctx.lineTo(gx, botY);
    ctx.stroke();
  }

  private drawActiveRing(ctx: CanvasRenderingContext2D, p: Player, shotCharge: number) {
    ctx.save();
    // Bright gold ring under player feet
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 21, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (shotCharge > 0.02) {
      ctx.strokeStyle = shotCharge > 0.72 ? '#F97316' : '#38BDF8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 26, 15, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * shotCharge);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPlayerShadow(ctx: CanvasRenderingContext2D, p: Player, engine: FootballEngine) {
    let jumpScale = 1;
    if (engine.phase === 'GOAL' && engine.goalBanner?.scorerId === p.id) {
      const elapsed = Math.max(0, GOAL_CELEBRATION_DURATION - engine.goalTimer);
      if (engine.goalBanner.celebration === 'backflip' || engine.goalBanner.celebration === 'siuuu') {
        const jump = Math.max(0, Math.sin(Math.min(1, elapsed * 1.1) * Math.PI));
        jumpScale = 1 - jump * 0.35;
      }
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 5, 16 * jumpScale, 8.5 * jumpScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawBallShadow(ctx: CanvasRenderingContext2D, ball: Ball) {
    const heightScale = clamp(1 - ball.z * 0.0045, 0.45, 1);
    ctx.fillStyle = `rgba(15, 23, 42, ${0.32 * heightScale})`;
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 5, 12 * heightScale, 6.5 * heightScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawBallTrail(ctx: CanvasRenderingContext2D, ball: Ball) {
    for (let i = 0; i < ball.trail.length; i++) {
      const tr = ball.trail[i];
      if (tr.alpha <= 0.02) continue;
      const r = BALL_RADIUS * (0.45 + 0.45 * tr.alpha);
      ctx.fillStyle = `rgba(255, 255, 255, ${tr.alpha * 0.42})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y - tr.z * 0.65, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
    const bx = ball.x;
    const by = ball.y - ball.z * 0.65;
    const r = BALL_RADIUS * (1 + Math.min(0.25, ball.z * 0.0022));

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ball.angle);

    // Classic white soccer sphere
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle shaded lower crescent
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.arc(1.5, 2, r - 1.5, 0.2, Math.PI - 0.1);
    ctx.fill();

    // Center pentagon & outer patches
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCartoonPlayer(
    ctx: CanvasRenderingContext2D,
    p: Player,
    team: TeamPreset,
    isActive: boolean,
    celebration: CelebrationType | undefined,
    isWinningMate: boolean,
    celElapsed: number,
    time: number
  ) {
    const isGK = p.role === 'GK';
    const shirtColor = isGK ? team.gkPrimary : team.primary;
    const trimColor = isGK ? team.gkSecondary : team.secondary;

    let offsetY = 0;
    let bodyRot = 0;
    let headSquash = 1;
    let armAngleL = 0.28;
    let armAngleR = -0.28;
    let legSwing = Math.sin(p.runCycle) * (Math.hypot(p.vx, p.vy) > 15 ? 7 : 0);

    // Dive, tackle, or celebration transforms
    if (p.diveTimer > 0) {
      bodyRot = p.diveDirY * 1.15;
      offsetY = -6;
      armAngleL = -2.2;
      armAngleR = 2.2;
    } else if (p.tackleTimer > 0) {
      bodyRot = -0.65 * (p.facingX >= 0 ? 1 : -1);
      offsetY = 3;
    } else if (celebration) {
      if (celebration === 'airplane') {
        armAngleL = 1.45;
        armAngleR = -1.45;
        bodyRot = Math.sin(celElapsed * 7) * 0.16;
        offsetY = -Math.abs(Math.sin(celElapsed * 8)) * 5;
      } else if (celebration === 'backflip') {
        const jumpT = clamp(celElapsed / 1.05, 0, 1);
        offsetY = -Math.sin(jumpT * Math.PI) * 34;
        bodyRot = -jumpT * Math.PI * 2;
      } else if (celebration === 'knee_slide') {
        bodyRot = -0.32 * (p.facingX >= 0 ? 1 : -1);
        offsetY = 6;
        armAngleL = 1.1;
        armAngleR = -1.1;
        legSwing = 0;
      } else if (celebration === 'dance') {
        const beat = Math.sin(celElapsed * 12);
        offsetY = -Math.abs(beat) * 6;
        bodyRot = beat * 0.14;
        armAngleL = 0.9 + beat * 0.55;
        armAngleR = -0.9 + beat * 0.55;
      } else if (celebration === 'siuuu') {
        const jump = Math.max(0, Math.sin(clamp(celElapsed * 1.3, 0, 1) * Math.PI));
        offsetY = -jump * 26;
        armAngleL = 2.15;
        armAngleR = -2.15;
        headSquash = 1 + jump * 0.05;
      }
    } else if (isWinningMate) {
      offsetY = -Math.abs(Math.sin(time * 9 + p.homeX)) * 5;
      armAngleL = 1.8;
      armAngleR = -1.8;
    } else if (p.kickTimer > 0) {
      legSwing = 9;
    } else {
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 20) {
        const swing = Math.sin(p.runCycle) * 0.55;
        armAngleL = 0.25 + swing;
        armAngleR = -0.25 + swing;
        offsetY = -Math.abs(Math.sin(p.runCycle)) * 2.5;
      }
    }

    ctx.save();
    ctx.translate(p.x, p.y + offsetY);

    // Subtle flash if stunned
    if (p.stunTimer > 0 && Math.floor(time * 18) % 2 === 0) {
      ctx.globalAlpha = 0.65;
    }

    ctx.save();
    ctx.rotate(bodyRot);
    ctx.scale(1, headSquash);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Legs, Socks & Boots
    const drawLeg = (lx: number, swingY: number) => {
      // Sock
      ctx.fillStyle = isGK ? trimColor : team.socks;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, lx - 3.5, -5 + swingY * 0.4, 7, 9, 3);
      ctx.fill();
      ctx.stroke();

      // Cleat
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(lx + (p.facingX >= 0 ? 1.5 : -1.5), 4.5 + swingY * 0.5, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawLeg(-5, legSwing);
    drawLeg(5, -legSwing);

    // 2. Shorts
    ctx.fillStyle = isGK ? '#1E293B' : team.shorts;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -10.5, -11, 21, 9, 4);
    ctx.fill();
    ctx.stroke();

    // 3. Arms (behind/beside torso)
    const drawArm = (ax: number, angle: number) => {
      ctx.save();
      ctx.translate(ax, -22);
      ctx.rotate(angle);
      // Sleeve
      ctx.fillStyle = shirtColor;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -3.5, -1, 7, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Forearm skin
      ctx.fillStyle = p.appearance.skin;
      drawRoundedRect(ctx, -3, 4.5, 6, 8, 3);
      ctx.fill();
      ctx.stroke();
      // Hand / GK Glove
      ctx.fillStyle = isGK ? '#FACC15' : p.appearance.skin;
      ctx.beginPath();
      ctx.arc(0, 13.5, isGK ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawArm(-11, armAngleL);
    drawArm(11, armAngleR);

    // 4. Cartoon Jersey Torso
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -11.5, -26, 23, 17, 6);
    ctx.fill();
    ctx.stroke();

    // Chest sash / stripe detail & crisp collar trim
    ctx.fillStyle = trimColor;
    ctx.fillRect(-3.5, -24.5, 7, 14);
    ctx.beginPath();
    ctx.arc(0, -25.5, 5, 0, Math.PI);
    ctx.fill();

    // Shirt number cleanly centered if back/chest visible
    ctx.fillStyle = isGK ? '#0F172A' : team.textOnPrimary;
    ctx.font = '800 9px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), 0, -17);

    // 5. Big Charming Cartoon Head
    const headY = -36.5;
    const headR = 13.5;

    ctx.fillStyle = p.appearance.skin;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle rosy cheek warmth
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-7, headY + 3, 2.8, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(7, headY + 3, 2.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Cartoon Eyes + Thick Eyebrows looking toward facing direction
    const lookX = clamp(p.facingX * 2.6, -2.6, 2.6);
    const lookY = clamp(p.facingY * 1.4, -1.2, 1.4);

    // White sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-4.6 + lookX * 0.5, headY - 0.5 + lookY * 0.4, 3.1, 3.7, 0, 0, Math.PI * 2);
    ctx.ellipse(4.6 + lookX * 0.5, headY - 0.5 + lookY * 0.4, 3.1, 3.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark pupils
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-4.6 + lookX * 0.85, headY - 0.3 + lookY * 0.65, 2.05, 0, Math.PI * 2);
    ctx.arc(4.6 + lookX * 0.85, headY - 0.3 + lookY * 0.65, 2.05, 0, Math.PI * 2);
    ctx.fill();

    // Catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.3 + lookX * 0.7, headY - 1.3 + lookY * 0.5, 0.85, 0, Math.PI * 2);
    ctx.arc(3.9 + lookX * 0.7, headY - 1.3 + lookY * 0.5, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyebrows
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7.5 + lookX * 0.4, headY - 5.2);
    ctx.lineTo(-2.2 + lookX * 0.4, headY - 5.6);
    ctx.moveTo(2.2 + lookX * 0.4, headY - 5.6);
    ctx.lineTo(7.5 + lookX * 0.4, headY - 5.2);
    ctx.stroke();

    // Smile (big celebratory grin or calm smile)
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.8;
    if (celebration || isWinningMate) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lookX * 0.4, headY + 5.2, 4, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(lookX * 0.4, headY + 4.8, 3.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // 6. Layered Cartoon Hairstyles
    this.drawHair(ctx, p.appearance.hairStyle, p.appearance.hairColor, headY, headR);

    ctx.restore(); // undo body rotation before drawing overhead UI

    // 7. Active player yellow cartoon arrow & stamina bar
    if (isActive) {
      const bob = Math.sin(time * 7) * 2.5;
      const ay = -58 + bob;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ay + 8);
      ctx.lineTo(-6.5, ay);
      ctx.lineTo(6.5, ay);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Compact stamina bar right below feet
      const barW = 28;
      const barY = 11;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      drawRoundedRect(ctx, -barW / 2, barY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = p.stamina > 28 ? '#38BDF8' : '#F97316';
      drawRoundedRect(ctx, -barW / 2, barY, Math.max(2, (barW * p.stamina) / 100), 4, 2);
      ctx.fill();
    }

    // 8. Clean legible player name under feet (or under stamina bar)
    const nameY = isActive ? 23 : 16;
    ctx.font = '800 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(p.name, 0, nameY);
    ctx.fillStyle = isActive ? '#FEF08A' : '#FFFFFF';
    ctx.fillText(p.name, 0, nameY);

    ctx.restore();
  }

  private drawHair(
    ctx: CanvasRenderingContext2D,
    style: Player['appearance']['hairStyle'],
    color: string,
    headY: number,
    r: number
  ) {
    ctx.fillStyle = color;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;

    if (style === 'curly') {
      const puffs = [
        [-10, -7, 5.2],
        [-5, -12, 6],
        [1, -13, 6.2],
        [7, -11, 5.8],
        [11, -6, 5],
      ];
      ctx.beginPath();
      for (const [px, py, pr] of puffs) {
        ctx.moveTo(px + pr, headY + py);
        ctx.arc(px, headY + py, pr, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    } else if (style === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-r + 1, headY - 5);
      ctx.lineTo(-11, headY - 16);
      ctx.lineTo(-5, headY - 12);
      ctx.lineTo(-1, headY - 20);
      ctx.lineTo(4, headY - 13);
      ctx.lineTo(10, headY - 17);
      ctx.lineTo(r - 1, headY - 5);
      ctx.quadraticCurveTo(0, headY - 10, -r + 1, headY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-4.5, headY - 9);
      ctx.lineTo(-5.5, headY - 21);
      ctx.lineTo(0, headY - 23);
      ctx.lineTo(5.5, headY - 21);
      ctx.lineTo(4.5, headY - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'fade') {
      ctx.beginPath();
      ctx.roundRect(-10.5, headY - 16.5, 21, 8.5, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      // short
      ctx.beginPath();
      ctx.arc(0, headY - 2.5, r + 0.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(0, headY - 9.5, -r + 0.8, headY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawGroundParticles(ctx: CanvasRenderingContext2D, engine: FootballEngine) {
    for (let i = 0; i < engine.particles.length; i++) {
      const pt = engine.particles[i];
      if (pt.kind !== 'ring') continue;
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size, pt.size * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawAirParticles(ctx: CanvasRenderingContext2D, engine: FootballEngine) {
    for (let i = 0; i < engine.particles.length; i++) {
      const pt = engine.particles[i];
      if (pt.kind === 'ring') continue;
      const py = pt.y - pt.z * 0.65;
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      if (pt.kind === 'confetti') {
        ctx.translate(pt.x, py);
        ctx.rotate(pt.life * 8);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size * 0.6, -pt.size * 0.35, pt.size * 1.2, pt.size * 0.7);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, py, pt.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose() {
    this.stadiumCache.width = 1;
    this.stadiumCache.height = 1;
  }
}
