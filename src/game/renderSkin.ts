import { SkinDefinition } from '../types/game';

export function drawCubeSkin(
  ctx: CanvasRenderingContext2D,
  skin: SkinDefinition,
  size: number,
  glow = true
): void {
  const half = size / 2;
  const r = size * 0.14;

  ctx.save();

  if (glow) {
    ctx.shadowColor = skin.primaryColor;
    ctx.shadowBlur = size * 0.45;
  }

  // Base gradient fill
  const grad = ctx.createLinearGradient(-half, -half, half, half);
  grad.addColorStop(0, skin.primaryColor);
  grad.addColorStop(1, skin.secondaryColor);

  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, r);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowBlur = 0;

  // Crisp outer rim
  ctx.lineWidth = Math.max(2, size * 0.065);
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Inner geometric motif
  ctx.fillStyle = skin.accentColor;
  ctx.strokeStyle = skin.accentColor;

  switch (skin.pattern) {
    case 'classic': {
      const eyeW = size * 0.19;
      const eyeY = -half + size * 0.25;
      ctx.beginPath();
      ctx.roundRect(-half + size * 0.21, eyeY, eyeW, eyeW, eyeW * 0.2);
      ctx.roundRect(-half + size * 0.60, eyeY, eyeW, eyeW, eyeW * 0.2);
      ctx.roundRect(-half + size * 0.24, -half + size * 0.62, size * 0.52, size * 0.14, size * 0.05);
      ctx.fill();
      break;
    }

    case 'visor': {
      ctx.beginPath();
      ctx.roundRect(-half + size * 0.14, -half + size * 0.24, size * 0.72, size * 0.24, size * 0.08);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-half + size * 0.22, -half + size * 0.30, size * 0.24, size * 0.08, 3);
      ctx.fill();
      ctx.fillStyle = skin.accentColor;
      ctx.fillRect(-half + size * 0.28, -half + size * 0.65, size * 0.44, size * 0.1);
      break;
    }

    case 'diamond': {
      const d = size * 0.3;
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'reactor': {
      ctx.lineWidth = Math.max(2, size * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * size * 0.18, Math.sin(ang) * size * 0.18);
        ctx.lineTo(Math.cos(ang) * size * 0.36, Math.sin(ang) * size * 0.36);
        ctx.stroke();
      }
      break;
    }

    case 'star': {
      ctx.beginPath();
      const spikes = 5;
      const outer = size * 0.32;
      const inner = size * 0.14;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const sx = Math.cos(angle) * rad;
        const sy = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'cross': {
      ctx.lineWidth = Math.max(2.5, size * 0.12);
      ctx.lineCap = 'round';
      const c = size * 0.25;
      ctx.beginPath();
      ctx.moveTo(-c, -c);
      ctx.lineTo(c, c);
      ctx.moveTo(c, -c);
      ctx.lineTo(-c, c);
      ctx.stroke();
      break;
    }

    case 'circuit': {
      ctx.lineWidth = Math.max(2, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(-half + size * 0.15, 0);
      ctx.lineTo(-size * 0.1, 0);
      ctx.lineTo(0, -size * 0.18);
      ctx.lineTo(size * 0.18, -size * 0.18);
      ctx.moveTo(0, size * 0.18);
      ctx.lineTo(half - size * 0.15, size * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size * 0.2, -size * 0.18, size * 0.07, 0, Math.PI * 2);
      ctx.arc(-size * 0.02, size * 0.18, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-size * 0.28, size * 0.2);
      ctx.lineTo(-size * 0.3, -size * 0.15);
      ctx.lineTo(-size * 0.14, 0.02 * size);
      ctx.lineTo(0, -size * 0.25);
      ctx.lineTo(size * 0.14, 0.02 * size);
      ctx.lineTo(size * 0.3, -size * 0.15);
      ctx.lineTo(size * 0.28, size * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'bolt': {
      ctx.beginPath();
      ctx.moveTo(size * 0.06, -size * 0.32);
      ctx.lineTo(-size * 0.2, size * 0.02);
      ctx.lineTo(-size * 0.02, size * 0.02);
      ctx.lineTo(-size * 0.08, size * 0.32);
      ctx.lineTo(size * 0.22, -size * 0.04);
      ctx.lineTo(size * 0.02, -size * 0.04);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'prism': {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.3);
      ctx.lineTo(size * 0.28, size * 0.22);
      ctx.lineTo(-size * 0.28, size * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.12);
      ctx.lineTo(size * 0.12, size * 0.12);
      ctx.lineTo(-size * 0.12, size * 0.12);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
