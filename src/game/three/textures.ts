import * as THREE from 'three';

export function createPitchTexture(maxAnisotropy: number, lite = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = lite ? 1024 : 2048;
  canvas.height = lite ? 512 : 1024;
  const ctx = canvas.getContext('2d')!;

  const W = canvas.width;
  const H = canvas.height;
  const s = lite ? 0.5 : 1;

  // Outer apron
  ctx.fillStyle = '#3E8E3B';
  ctx.fillRect(0, 0, W, H);

  const padX = 110 * s;
  const padY = 64 * s;
  const pw = W - padX * 2;
  const ph = H - padY * 2;

  // Alternating vibrant cartoon grass stripes
  const stripes = 14;
  const sw = pw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#52BA4E' : '#5EC958';
    ctx.fillRect(padX + i * sw, padY, sw + 1, ph);
  }

  // Crisp white pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = Math.max(3, 8 * s);

  ctx.strokeRect(padX, padY, pw, ph);

  const midX = W / 2;
  const midY = H / 2;
  ctx.beginPath();
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, padY + ph);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(midX, midY, 125 * s, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(midX, midY, 11 * s, 0, Math.PI * 2);
  ctx.fill();

  const boxW = 240 * s;
  const boxH = 420 * s;
  ctx.strokeRect(padX, midY - boxH / 2, boxW, boxH);
  ctx.strokeRect(padX + pw - boxW, midY - boxH / 2, boxW, boxH);

  const sixW = 92 * s;
  const sixH = 245 * s;
  ctx.strokeRect(padX, midY - sixH / 2, sixW, sixH);
  ctx.strokeRect(padX + pw - sixW, midY - sixH / 2, sixW, sixH);

  ctx.beginPath();
  ctx.arc(padX + 168 * s, midY, 8 * s, 0, Math.PI * 2);
  ctx.arc(padX + pw - 168 * s, midY, 8 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(padX + 168 * s, midY, 105 * s, -0.68, 0.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw - 168 * s, midY, 105 * s, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = lite ? 1 : maxAnisotropy;
  return tex;
}

export function createSoccerBallTexture(maxAnisotropy: number, lite = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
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
    const cy = 22 + row * 42;
    const offset = row % 2 === 0 ? 0 : 24;
    for (let x = offset; x < 256 + 24; x += 48) {
      drawPent(x, cy, 12);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = lite ? 1 : maxAnisotropy;
  return tex;
}

export function createGoalNetTexture(maxAnisotropy: number, lite = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;

  const step = 16;
  for (let i = -128; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 128, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = lite ? 1 : maxAnisotropy;
  return tex;
}

export function createAdBoardTexture(label: string, bg: string, fg: string, maxAnisotropy: number, lite = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = fg;
  ctx.font = '800 26px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = lite ? 1 : maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(8, 24, 15, 0.55)');
  grad.addColorStop(0.55, 'rgba(8, 24, 15, 0.25)');
  grad.addColorStop(1, 'rgba(8, 24, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameplateTexture(name: string, showTriangle: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 192, 64);

  if (showTriangle) {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#181826';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(86, 6);
    ctx.lineTo(106, 6);
    ctx.lineTo(96, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#181826';
  ctx.lineWidth = 6;
  ctx.strokeText(name, 96, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(name, 96, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
