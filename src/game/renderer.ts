import {
  BALL_RADIUS,
  FootballEngine,
  GOAL_DEPTH,
  GOAL_HALF_H,
  GOAL_HEIGHT,
  PITCH_H,
  PITCH_W,
} from './engine';
import { Ball, Player, TeamPreset } from './types';

const Y_SCALE = 0.78;
const OUTLINE = '#181826';

export function renderGame(ctx: CanvasRenderingContext2D, engine: FootballEngine, width: number, height: number) {
  ctx.save();

  // Compute responsive camera scale so the pitch feels vivid & well-framed on any desktop/tablet screen
  const baseScale = Math.min(width / 1180, height / 700);
  const scale = Math.max(0.62, Math.min(1.22, baseScale));

  const shakeX = engine.cameraShake > 0 ? (Math.random() - 0.5) * 14 * engine.cameraShake : 0;
  const shakeY = engine.cameraShake > 0 ? (Math.random() - 0.5) * 10 * engine.cameraShake : 0;

  // Clamp camera so we don't pan way off the stadium
  const halfViewW = width / (2 * scale);
  const halfViewH = height / (2 * scale * Y_SCALE);
  const minCamX = Math.min(PITCH_W / 2, halfViewW - 115);
  const maxCamX = Math.max(PITCH_W / 2, PITCH_W - halfViewW + 115);
  const minCamY = Math.min(PITCH_H / 2, halfViewH - 135);
  const maxCamY = Math.max(PITCH_H / 2, PITCH_H - halfViewH + 75);

  const camX = Math.max(minCamX, Math.min(maxCamX, engine.camX));
  const camY = Math.max(minCamY, Math.min(maxCamY, engine.camY));

  const toScreenX = (wx: number) => width / 2 + (wx - camX) * scale + shakeX;
  const toScreenY = (wy: number, wz = 0) => height / 2 + (wy - camY) * scale * Y_SCALE - wz * scale + shakeY + 26 * scale;

  // 1. Stadium sky & concrete apron
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#1B4B7A');
  bgGrad.addColorStop(0.28, '#2C6CA8');
  bgGrad.addColorStop(0.32, '#8CA3B5');
  bgGrad.addColorStop(1, '#4A6B52');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. North Grandstand & Spectators
  drawGrandstand(ctx, engine, toScreenX, toScreenY, scale);

  // 3. Outer turf apron & alternating mowed grass stripes
  drawPitchSurface(ctx, toScreenX, toScreenY, scale);

  // 4. Advertising boards along north touchline
  drawAdBoards(ctx, toScreenX, toScreenY, scale);

  // 5. Goal back nets (drawn before Y-sorted entities inside goals)
  drawGoalBackAndNet(ctx, 'left', engine.netShakeLeft, toScreenX, toScreenY, scale);
  drawGoalBackAndNet(ctx, 'right', engine.netShakeRight, toScreenX, toScreenY, scale);

  // 6. Ground-level particles (rings)
  for (const pt of engine.particles) {
    if (pt.kind !== 'ring') continue;
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.ellipse(toScreenX(pt.x), toScreenY(pt.y, 0), pt.size * scale, pt.size * scale * Y_SCALE, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Y-sorted entities: players, ball, corner flags, goal front frames
  type DrawItem = { sortY: number; draw: () => void };
  const drawList: DrawItem[] = [];

  // Corner flags
  const corners = [
    { x: 0, y: 0 },
    { x: PITCH_W, y: 0 },
    { x: 0, y: PITCH_H },
    { x: PITCH_W, y: PITCH_H },
  ];
  corners.forEach((c) => {
    drawList.push({
      sortY: c.y,
      draw: () => drawCornerFlag(ctx, toScreenX(c.x), toScreenY(c.y), scale, engine.getCrowdTime()),
    });
  });

  // Goal posts (top post and bottom post sorted independently!)
  const cy = PITCH_H / 2;
  drawList.push({
    sortY: cy - GOAL_HALF_H,
    draw: () => drawGoalPost(ctx, 'left', 'top', toScreenX, toScreenY, scale),
  });
  drawList.push({
    sortY: cy + GOAL_HALF_H,
    draw: () => drawGoalPost(ctx, 'left', 'bottom', toScreenX, toScreenY, scale),
  });
  drawList.push({
    sortY: cy - GOAL_HALF_H,
    draw: () => drawGoalPost(ctx, 'right', 'top', toScreenX, toScreenY, scale),
  });
  drawList.push({
    sortY: cy + GOAL_HALF_H,
    draw: () => drawGoalPost(ctx, 'right', 'bottom', toScreenX, toScreenY, scale),
  });

  // Players
  for (const p of engine.players) {
    const teamPreset = p.team === 'home' ? engine.homeTeam : engine.awayTeam;
    const isActive = p.id === engine.activePlayerId && engine.phase !== 'TITLE';
    const hasBall = engine.ball.ownerId === p.id;
    drawList.push({
      sortY: p.y,
      draw: () =>
        drawCartoonPlayer(
          ctx,
          p,
          teamPreset,
          isActive,
          hasBall,
          isActive && engine.isChargingShot ? engine.shotCharge : 0,
          toScreenX(p.x),
          toScreenY(p.y),
          scale
        ),
    });
  }

  // Ball
  drawList.push({
    sortY: engine.ball.y + 2,
    draw: () => drawBall(ctx, engine.ball, toScreenX, toScreenY, scale),
  });

  // Airborne particles (dust & confetti)
  for (const pt of engine.particles) {
    if (pt.kind === 'ring') continue;
    drawList.push({
      sortY: pt.y + 4,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y, pt.z);
        if (pt.kind === 'confetti') {
          ctx.translate(sx, sy);
          ctx.rotate(pt.life * 8);
          ctx.fillRect((-pt.size * scale) / 2, (-pt.size * scale) / 2, pt.size * scale, pt.size * 0.65 * scale);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, pt.size * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  drawList.sort((a, b) => a.sortY - b.sortY);
  for (const item of drawList) {
    item.draw();
  }

  // 8. Goal crossbars drawn above players/ball near goal mouth
  drawGoalCrossbar(ctx, 'left', toScreenX, toScreenY, scale);
  drawGoalCrossbar(ctx, 'right', toScreenX, toScreenY, scale);

  ctx.restore();
}

function drawGrandstand(
  ctx: CanvasRenderingContext2D,
  engine: FootballEngine,
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  const left = toScreenX(-140);
  const right = toScreenX(PITCH_W + 140);
  const topY = toScreenY(-135);
  const botY = toScreenY(-22);

  // Tiered bleacher steps
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(left, topY, right - left, botY - topY);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(left, topY, right - left, (botY - topY) * 0.52);

  // Subtle horizontal step lines
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = Math.max(1, 1.5 * scale);
  ctx.beginPath();
  ctx.moveTo(left, (topY + botY) * 0.5);
  ctx.lineTo(right, (topY + botY) * 0.5);
  ctx.stroke();

  // Spectators cheering
  const t = engine.getCrowdTime();
  const bounceSpeed = engine.phase === 'GOAL' ? 14 : 4.2;
  const bounceAmp = engine.phase === 'GOAL' ? 9 : 2.2;

  for (const spec of engine.spectators) {
    const bounce = Math.abs(Math.sin(t * bounceSpeed + spec.phase)) * bounceAmp;
    const sx = toScreenX(spec.x);
    const sy = toScreenY(spec.y, bounce);

    // Torso
    ctx.fillStyle = spec.shirtColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.beginPath();
    ctx.roundRect(sx - 7 * scale, sy - 9 * scale, 14 * scale, 12 * scale, 4 * scale);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = spec.skinColor;
    ctx.beginPath();
    ctx.arc(sx, sy - 14 * scale, 6.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = spec.hairColor;
    ctx.beginPath();
    ctx.arc(sx, sy - 16 * scale, 6.4 * scale, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawAdBoards(
  ctx: CanvasRenderingContext2D,
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  const boards = [
    { label: 'FUTEBOL 5v5', bg: '#0F172A', fg: '#FACC15' },
    { label: 'ARENA CARTOON', bg: '#DC2626', fg: '#FFFFFF' },
    { label: 'JOGO RÁPIDO', bg: '#0284C7', fg: '#FFFFFF' },
    { label: 'GOLAÇO!', bg: '#16A34A', fg: '#FEF08A' },
    { label: 'CHUTE FORTE', bg: '#EA580C', fg: '#FFFFFF' },
    { label: 'FAIR PLAY', bg: '#1E293B', fg: '#38BDF8' },
  ];

  const boardW = PITCH_W / boards.length;
  const y = toScreenY(-22);
  const h = 22 * scale;

  boards.forEach((b, i) => {
    const x1 = toScreenX(i * boardW);
    const x2 = toScreenX((i + 1) * boardW);
    const w = x2 - x1;

    ctx.fillStyle = b.bg;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.fillRect(x1, y - h, w, h);
    ctx.strokeRect(x1, y - h, w, h);

    ctx.fillStyle = b.fg;
    ctx.font = `800 ${Math.max(8, Math.round(11 * scale))}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, x1 + w / 2, y - h / 2 + 1);
  });
}

function drawPitchSurface(
  ctx: CanvasRenderingContext2D,
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  // Outer grass apron
  const apronPadX = 95;
  const apronPadY = 34;
  const ax1 = toScreenX(-apronPadX);
  const ay1 = toScreenY(-22);
  const ax2 = toScreenX(PITCH_W + apronPadX);
  const ay2 = toScreenY(PITCH_H + apronPadY);

  ctx.fillStyle = '#4A9C44';
  ctx.fillRect(ax1, ay1, ax2 - ax1, ay2 - ay1);

  // Mowed vertical pitch stripes
  const stripeCount = 12;
  const stripeW = PITCH_W / stripeCount;
  const py1 = toScreenY(0);
  const py2 = toScreenY(PITCH_H);

  for (let i = 0; i < stripeCount; i++) {
    const sx1 = toScreenX(i * stripeW);
    const sx2 = toScreenX((i + 1) * stripeW);
    ctx.fillStyle = i % 2 === 0 ? '#5EC256' : '#69CE60';
    ctx.fillRect(sx1, py1, sx2 - sx1 + 1, py2 - py1);
  }

  // Crisp white pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = Math.max(2, 3 * scale);

  const px1 = toScreenX(0);
  const px2 = toScreenX(PITCH_W);
  const midX = toScreenX(PITCH_W / 2);
  const midY = toScreenY(PITCH_H / 2);

  // Perimeter
  ctx.strokeRect(px1, py1, px2 - px1, py2 - py1);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(midX, py1);
  ctx.lineTo(midX, py2);
  ctx.stroke();

  // Center circle (2.5D ellipse)
  ctx.beginPath();
  ctx.ellipse(midX, midY, 92 * scale, 92 * scale * Y_SCALE, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(midX, midY, 5.5 * scale, 5.5 * scale * Y_SCALE, 0, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty boxes
  const boxW = 165;
  const boxHalfH = 165;
  const boxTopY = toScreenY(PITCH_H / 2 - boxHalfH);
  const boxBotY = toScreenY(PITCH_H / 2 + boxHalfH);

  // Left box
  ctx.strokeRect(px1, boxTopY, boxW * scale, boxBotY - boxTopY);
  // Right box
  ctx.strokeRect(px2 - boxW * scale, boxTopY, boxW * scale, boxBotY - boxTopY);

  // Small 6-yard goal areas
  const sixW = 64;
  const sixHalfH = 104;
  const sixTopY = toScreenY(PITCH_H / 2 - sixHalfH);
  const sixBotY = toScreenY(PITCH_H / 2 + sixHalfH);
  ctx.strokeRect(px1, sixTopY, sixW * scale, sixBotY - sixTopY);
  ctx.strokeRect(px2 - sixW * scale, sixTopY, sixW * scale, sixBotY - sixTopY);

  // Penalty spots
  ctx.beginPath();
  ctx.ellipse(toScreenX(118), midY, 4.5 * scale, 4.5 * scale * Y_SCALE, 0, 0, Math.PI * 2);
  ctx.ellipse(toScreenX(PITCH_W - 118), midY, 4.5 * scale, 4.5 * scale * Y_SCALE, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoalBackAndNet(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  shake: number,
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  const cy = PITCH_H / 2;
  const frontX = side === 'left' ? 0 : PITCH_W;
  const backX = side === 'left' ? -GOAL_DEPTH : PITCH_W + GOAL_DEPTH;
  const wobble = shake > 0 ? Math.sin(shake * 28) * 6 * shake : 0;

  const fx = toScreenX(frontX);
  const bx = toScreenX(backX + wobble);
  const topGroundY = toScreenY(cy - GOAL_HALF_H, 0);
  const botGroundY = toScreenY(cy + GOAL_HALF_H, 0);
  const topHighY = toScreenY(cy - GOAL_HALF_H, GOAL_HEIGHT);
  const botHighY = toScreenY(cy + GOAL_HALF_H, GOAL_HEIGHT);

  // Net shadow inside goal
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.moveTo(fx, topGroundY);
  ctx.lineTo(bx, topGroundY);
  ctx.lineTo(bx, botGroundY);
  ctx.lineTo(fx, botGroundY);
  ctx.closePath();
  ctx.fill();

  // Net mesh lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = Math.max(1, 1.3 * scale);

  // Back wall mesh
  const rows = 5;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const y1 = topHighY + (topGroundY - topHighY) * t;
    const y2 = botHighY + (botGroundY - botHighY) * t;
    // Horizontal net lines on back
    ctx.beginPath();
    ctx.moveTo(bx, y1);
    ctx.lineTo(bx, y2);
    ctx.stroke();
  }

  const cols = 8;
  for (let c = 0; c <= cols; c++) {
    const t = c / cols;
    const gy = topGroundY + (botGroundY - topGroundY) * t;
    const hy = topHighY + (botHighY - topHighY) * t;
    ctx.beginPath();
    ctx.moveTo(bx, hy);
    ctx.lineTo(bx, gy);
    ctx.stroke();
    // Roof net lines
    ctx.beginPath();
    ctx.moveTo(fx, hy);
    ctx.lineTo(bx, hy);
    ctx.stroke();
  }

  // Side net triangles / walls
  ctx.beginPath();
  ctx.moveTo(fx, topHighY);
  ctx.lineTo(bx, topHighY);
  ctx.lineTo(bx, topGroundY);
  ctx.lineTo(fx, topGroundY);
  ctx.moveTo(fx, botHighY);
  ctx.lineTo(bx, botHighY);
  ctx.lineTo(bx, botGroundY);
  ctx.lineTo(fx, botGroundY);
  ctx.stroke();

  // Back frame bars
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = Math.max(2.5, 4 * scale);
  ctx.beginPath();
  ctx.moveTo(bx, topGroundY);
  ctx.lineTo(bx, topHighY);
  ctx.lineTo(bx, botHighY);
  ctx.lineTo(bx, botGroundY);
  ctx.stroke();
}

function drawGoalPost(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  which: 'top' | 'bottom',
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  const cy = PITCH_H / 2;
  const frontX = side === 'left' ? 0 : PITCH_W;
  const wy = which === 'top' ? cy - GOAL_HALF_H : cy + GOAL_HALF_H;
  const sx = toScreenX(frontX);
  const gy = toScreenY(wy, 0);
  const hy = toScreenY(wy, GOAL_HEIGHT);

  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 8.5 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, gy);
  ctx.lineTo(sx, hy);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5.5 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, gy);
  ctx.lineTo(sx, hy);
  ctx.stroke();
}

function drawGoalCrossbar(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  const cy = PITCH_H / 2;
  const frontX = side === 'left' ? 0 : PITCH_W;
  const sx = toScreenX(frontX);
  const topY = toScreenY(cy - GOAL_HALF_H, GOAL_HEIGHT);
  const botY = toScreenY(cy + GOAL_HALF_H, GOAL_HEIGHT);

  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 9 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, topY);
  ctx.lineTo(sx, botY);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, topY);
  ctx.lineTo(sx, botY);
  ctx.stroke();
}

function drawCornerFlag(ctx: CanvasRenderingContext2D, sx: number, sy: number, scale: number, time: number) {
  const poleH = 24 * scale;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx, sy - poleH);
  ctx.stroke();

  const wave = Math.sin(time * 5 + sx) * 2.5 * scale;
  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(sx, sy - poleH);
  ctx.lineTo(sx + 13 * scale, sy - poleH + 4 * scale + wave);
  ctx.lineTo(sx, sy - poleH + 9 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: Ball,
  toScreenX: (x: number) => number,
  toScreenY: (y: number, z?: number) => number,
  scale: number
) {
  // Motion trail
  for (const tr of ball.trail) {
    ctx.save();
    ctx.globalAlpha = tr.alpha * 0.45;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(toScreenX(tr.x), toScreenY(tr.y, tr.z), BALL_RADIUS * 0.78 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const gx = toScreenX(ball.x);
  const gy = toScreenY(ball.y, 0);
  const shadowScale = Math.max(0.45, 1 - ball.z / 180);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 3 * scale, BALL_RADIUS * 1.08 * shadowScale * scale, BALL_RADIUS * 0.62 * shadowScale * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball sphere
  const bx = gx;
  const by = toScreenY(ball.y, ball.z) - BALL_RADIUS * 0.4 * scale;
  const r = BALL_RADIUS * scale;

  ctx.save();
  ctx.translate(bx, by);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating pentagon pattern
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.rotate(ball.angle);
  ctx.fillStyle = '#1E293B';
  drawPentagon(ctx, 0, 0, r * 0.36);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    drawPentagon(ctx, Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.28);
  }
  ctx.restore();

  // Gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.32, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPentagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawCartoonPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  team: TeamPreset,
  isActive: boolean,
  hasBall: boolean,
  shotCharge: number,
  sx: number,
  sy: number,
  scale: number
) {
  const isGK = p.role === 'GK';
  const jersey = isGK ? team.gkPrimary : team.primary;
  const collar = isGK ? team.gkSecondary : team.secondary;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2 * scale, 15 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Active selection ring on turf
  if (isActive) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2 * scale, 21 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hasBall) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2 * scale, 18 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);

  // Dive or tackle tilt
  if (p.diveTimer > 0) {
    ctx.translate(0, -14 * scale);
    ctx.rotate(p.diveDirY * 1.15);
    ctx.translate(0, 14 * scale);
  } else if (p.tackleTimer > 0) {
    ctx.translate(0, -6 * scale);
    ctx.rotate((p.facingX >= 0 ? 1 : -1) * 0.55);
    ctx.translate(0, 6 * scale);
  }

  const speed = Math.hypot(p.vx, p.vy);
  const runAmp = speed > 18 ? Math.min(1, speed / 220) : 0;
  const swing = Math.sin(p.runCycle) * runAmp;
  const bounce = Math.abs(Math.cos(p.runCycle)) * 2.8 * runAmp * scale;
  const dirSign = p.facingX >= 0 ? 1 : -1;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- LEGS ---
  const drawLeg = (offsetX: number, swingOffset: number) => {
    const legTopY = -16 * scale - bounce;
    const footX = offsetX + swingOffset * 7 * scale;
    const footY = -1 * scale - Math.max(0, swingOffset) * 3.5 * scale;

    // Sock
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6.5 * scale;
    ctx.beginPath();
    ctx.moveTo(offsetX, legTopY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 3.8 * scale;
    ctx.beginPath();
    ctx.moveTo(offsetX, legTopY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Boot
    ctx.fillStyle = '#181826';
    ctx.beginPath();
    ctx.ellipse(footX + dirSign * 2.2 * scale, footY + 1 * scale, 4.5 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLeg(-4.5 * scale, swing);
  drawLeg(4.5 * scale, -swing);

  // --- SHORTS ---
  ctx.fillStyle = team.shorts;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.roundRect(-9.5 * scale, -21 * scale - bounce, 19 * scale, 8 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();

  // --- BACK ARM ---
  const armSwing = -swing * 6 * scale;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-9 * scale, -33 * scale - bounce);
  ctx.lineTo(-12 * scale - armSwing * 0.4, -22 * scale - bounce);
  ctx.stroke();
  ctx.strokeStyle = p.appearance.skin;
  ctx.lineWidth = 3.6 * scale;
  ctx.beginPath();
  ctx.moveTo(-9 * scale, -33 * scale - bounce);
  ctx.lineTo(-12 * scale - armSwing * 0.4, -22 * scale - bounce);
  ctx.stroke();

  // --- JERSEY TORSO (inspired by screenshot 1 black/trim shirt) ---
  ctx.fillStyle = jersey;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.roundRect(-10.5 * scale, -36 * scale - bounce, 21 * scale, 17 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // White collar & sleeve trim
  ctx.strokeStyle = collar;
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.arc(0, -35.5 * scale - bounce, 4.8 * scale, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Jersey number
  ctx.fillStyle = collar;
  ctx.font = `800 ${Math.max(8, Math.round(9.5 * scale))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), 0, -27.5 * scale - bounce);

  // --- FRONT ARM + GLOVE IF GK ---
  const frontHandX = 12.5 * scale + armSwing * 0.4;
  const frontHandY = (p.diveTimer > 0 ? -38 : -22) * scale - bounce;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6.2 * scale;
  ctx.beginPath();
  ctx.moveTo(9 * scale, -33 * scale - bounce);
  ctx.lineTo(frontHandX, frontHandY);
  ctx.stroke();

  ctx.strokeStyle = p.appearance.skin;
  ctx.lineWidth = 3.6 * scale;
  ctx.beginPath();
  ctx.moveTo(9 * scale, -33 * scale - bounce);
  ctx.lineTo(frontHandX, frontHandY);
  ctx.stroke();

  if (isGK) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.arc(frontHandX, frontHandY, 3.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // --- BIG CARTOON HEAD ---
  const headY = -49 * scale - bounce;
  const headR = 13.5 * scale;

  // Head shape
  ctx.fillStyle = p.appearance.skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.3 * scale;
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes looking toward facing direction
  const lookX = p.facingX * 2.6 * scale;
  const lookY = p.facingY * 1.4 * scale;

  // Eye whites
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-4.3 * scale + lookX, headY + 0.5 * scale + lookY, 2.9 * scale, 3.3 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(4.3 * scale + lookX, headY + 0.5 * scale + lookY, 2.9 * scale, 3.3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupils
  ctx.fillStyle = '#181826';
  ctx.beginPath();
  ctx.arc(-4.1 * scale + lookX * 1.2, headY + 0.7 * scale + lookY, 1.9 * scale, 0, Math.PI * 2);
  ctx.arc(4.1 * scale + lookX * 1.2, headY + 0.7 * scale + lookY, 1.9 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Tiny eye sparkle dot
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-4.8 * scale + lookX * 1.2, headY - 0.1 * scale + lookY, 0.75 * scale, 0, Math.PI * 2);
  ctx.arc(3.4 * scale + lookX * 1.2, headY - 0.1 * scale + lookY, 0.75 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Thick cartoon eyebrows (like screenshot 1!)
  ctx.strokeStyle = p.appearance.hairColor;
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-6.8 * scale + lookX, headY - 3.6 * scale + lookY);
  ctx.lineTo(-2.1 * scale + lookX, headY - 3.4 * scale + lookY);
  ctx.moveTo(2.1 * scale + lookX, headY - 3.4 * scale + lookY);
  ctx.lineTo(6.8 * scale + lookX, headY - 3.6 * scale + lookY);
  ctx.stroke();

  // Smile / expression
  ctx.strokeStyle = '#7C4A2D';
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.arc(lookX, headY + 5.2 * scale + lookY, 3 * scale, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // --- HAIR ---
  drawHair(ctx, p.appearance.hairStyle, p.appearance.hairColor, headY, headR, scale);

  // Stun stars if tackled
  if (p.stunTimer > 0) {
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 3; i++) {
      const a = p.stunTimer * 12 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11 * scale, headY - headR - 6 * scale + Math.sin(a) * 3 * scale, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // --- FLOATING UI ABOVE HEAD (Triangle, Name, Stamina, Shot Charge) ---
  const topY = sy - 68 * scale - bounce;

  if (isActive) {
    // Shot power charge bar above active player
    if (shotCharge > 0) {
      const bw = 40 * scale;
      const bh = 6 * scale;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(sx - bw / 2, topY - 34 * scale, bw, bh, 3 * scale);
      ctx.fill();

      const chargeColor = shotCharge > 0.78 ? '#EF4444' : shotCharge > 0.45 ? '#FACC15' : '#22C55E';
      ctx.fillStyle = chargeColor;
      ctx.beginPath();
      ctx.roundRect(sx - bw / 2 + 1, topY - 34 * scale + 1, (bw - 2) * shotCharge, bh - 2, 2 * scale);
      ctx.fill();
    }

    // Yellow triangle indicator (exact match to screenshot 2!)
    const triY = topY - 16 * scale;
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.moveTo(sx - 6.5 * scale, triY - 8 * scale);
    ctx.lineTo(sx + 6.5 * scale, triY - 8 * scale);
    ctx.lineTo(sx, triY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Player name with crisp dark outline
    ctx.font = `800 ${Math.max(10, Math.round(11 * scale))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2 * scale;
    ctx.strokeText(p.name, sx, topY - 3 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(p.name, sx, topY - 3 * scale);

    // Compact stamina bar
    const sw = 32 * scale;
    const sh = 3.6 * scale;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(sx - sw / 2, topY - 1 * scale, sw, sh);
    ctx.fillStyle = p.stamina > 30 ? '#4ADE80' : '#F97316';
    ctx.fillRect(sx - sw / 2, topY - 1 * scale, sw * (p.stamina / 100), sh);
  } else if (hasBall) {
    // Show opponent/teammate name cleanly when they hold the ball
    ctx.font = `700 ${Math.max(9, Math.round(10 * scale))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8 * scale;
    ctx.strokeText(p.name, sx, topY - 2 * scale);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(p.name, sx, topY - 2 * scale);
  }
}

function drawHair(
  ctx: CanvasRenderingContext2D,
  style: Player['appearance']['hairStyle'],
  color: string,
  headY: number,
  r: number,
  scale: number
) {
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8 * scale;

  if (style === 'curly') {
    const puffs = [
      { dx: -9, dy: -8, pr: 5.2 },
      { dx: -4.5, dy: -11.5, pr: 5.5 },
      { dx: 0.5, dy: -12.5, pr: 5.8 },
      { dx: 5.5, dy: -11.2, pr: 5.4 },
      { dx: 9.5, dy: -7.8, pr: 5 },
    ];
    ctx.beginPath();
    puffs.forEach((pf) => {
      ctx.moveTo(pf.dx * scale + pf.pr * scale, headY + pf.dy * scale);
      ctx.arc(pf.dx * scale, headY + pf.dy * scale, pf.pr * scale, 0, Math.PI * 2);
    });
    ctx.fill();
    ctx.stroke();
  } else if (style === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, headY - r * 0.2);
    ctx.lineTo(-r * 0.8, headY - r * 0.95);
    ctx.lineTo(-r * 0.4, headY - r * 0.72);
    ctx.lineTo(-r * 0.1, headY - r * 1.25);
    ctx.lineTo(r * 0.25, headY - r * 0.75);
    ctx.lineTo(r * 0.65, headY - r * 1.05);
    ctx.lineTo(r * 0.92, headY - r * 0.2);
    ctx.quadraticCurveTo(0, headY - r * 0.65, -r * 0.92, headY - r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'mohawk') {
    ctx.beginPath();
    ctx.roundRect(-4.5 * scale, headY - r - 6 * scale, 9 * scale, 12 * scale, 4 * scale);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'fade') {
    ctx.beginPath();
    ctx.roundRect(-r * 0.78, headY - r - 3 * scale, r * 1.56, 8.5 * scale, 3 * scale);
    ctx.fill();
    ctx.stroke();
  } else {
    // short classic cap
    ctx.beginPath();
    ctx.arc(0, headY - 2 * scale, r * 0.98, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(0, headY - r * 0.48, -r * 0.95, headY - 2 * scale);
    ctx.fill();
    ctx.stroke();
  }
}
