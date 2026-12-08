import * as THREE from 'three';

export function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const W = canvas.width;
  const H = canvas.height;

  // Outer apron
  ctx.fillStyle = '#3E8E3B';
  ctx.fillRect(0, 0, W, H);

  // Playable pitch region inside texture (margins for clean border)
  const padX = 110;
  const padY = 64;
  const pw = W - padX * 2;
  const ph = H - padY * 2;

  // Alternating vibrant cartoon grass stripes
  const stripes = 14;
  const sw = pw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#52BA4E' : '#5EC958';
    ctx.fillRect(padX + i * sw, padY, sw + 1, ph);
  }

  // Subtle grass turf speckles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let i = 0; i < 1800; i++) {
    const rx = padX + ((i * 73) % pw);
    const ry = padY + ((i * 137) % ph);
    ctx.fillRect(rx, ry, 4, 2);
  }

  // Crisp white pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 8;

  // Outer touchlines
  ctx.strokeRect(padX, padY, pw, ph);

  // Halfway line
  const midX = W / 2;
  const midY = H / 2;
  ctx.beginPath();
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, padY + ph);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(midX, midY, 125, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(midX, midY, 11, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = 240;
  const boxH = 420;
  ctx.strokeRect(padX, midY - boxH / 2, boxW, boxH);
  ctx.strokeRect(padX + pw - boxW, midY - boxH / 2, boxW, boxH);

  // Goal areas
  const sixW = 92;
  const sixH = 245;
  ctx.strokeRect(padX, midY - sixH / 2, sixW, sixH);
  ctx.strokeRect(padX + pw - sixW, midY - sixH / 2, sixW, sixH);

  // Penalty spots
  ctx.beginPath();
  ctx.arc(padX + 168, midY, 8, 0, Math.PI * 2);
  ctx.arc(padX + pw - 168, midY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(padX + 168, midY, 105, -0.68, 0.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw - 168, midY, 105, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const cr = 26;
  ctx.beginPath();
  ctx.arc(padX, padY, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw, padY, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw, padY + ph, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX, padY + ph, cr, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSoccerBallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 512, 256);

  // Seam grid & bold cartoon pentagons
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const drawPent = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#181826';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  for (let row = 0; row < 3; row++) {
    const cy = 44 + row * 84;
    const offset = row % 2 === 0 ? 0 : 48;
    for (let x = offset; x < 512 + 48; x += 96) {
      drawPent(x, cy, 24);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGoalNetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 5;

  const step = 32;
  for (let i = -256; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAdBoardTexture(label: string, bg: string, fg: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = fg;
  ctx.font = '800 54px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 24, 15, 0.55)');
  grad.addColorStop(0.55, 'rgba(8, 24, 15, 0.25)');
  grad.addColorStop(1, 'rgba(8, 24, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameplateTexture(name: string, showTriangle: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 96);

  if (showTriangle) {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#181826';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(114, 10);
    ctx.lineTo(142, 10);
    ctx.lineTo(128, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#181826';
  ctx.lineWidth = 8;
  ctx.strokeText(name, 128, 60);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(name, 128, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
