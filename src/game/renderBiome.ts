import { LevelPalette } from '../types/game';

export interface StarPoint {
  x: number;
  y: number;
  size: number;
  speed: number;
}

export interface BiomePlatformRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BiomeSpikeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BiomePadRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  angle: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const outerR = radius;
  const innerR = radius * 0.82;
  const step = (Math.PI * 2) / teeth;

  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;
    if (i === 0) {
      ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    } else {
      ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    }
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner spokes cutout look
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * radius * 0.2, Math.sin(sa) * radius * 0.2);
    ctx.lineTo(Math.cos(sa) * radius * 0.56, Math.sin(sa) * radius * 0.56);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = stroke;
  ctx.fill();
  ctx.restore();
}

export function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  palette: LevelPalette,
  worldX: number,
  viewW: number,
  viewH: number,
  groundScreenY: number,
  nowMs: number,
  stars: StarPoint[]
): void {
  // Base sky gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-20, -20, viewW + 40, viewH + 40);

  switch (palette.biome) {
    case 'neon_city': {
      // Stars
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = ((st.x - worldX * st.speed * 0.5) % (viewW + 80) + (viewW + 80)) % (viewW + 80) - 40;
        const sy = (st.y / 540) * groundScreenY;
        ctx.fillRect(sx, sy, st.size, st.size);
      }

      // Digital background grid
      const gridSize = 68;
      const gridScrollX = -((worldX * 0.25) % gridSize);
      ctx.strokeStyle = palette.gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = gridScrollX; gx < viewW + gridSize; gx += gridSize) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, groundScreenY);
      }
      for (let gy = 0; gy < groundScreenY; gy += gridSize) {
        ctx.moveTo(0, gy);
        ctx.lineTo(viewW, gy);
      }
      ctx.stroke();

      // Far skyline skyscrapers
      const farPatternW = 540;
      const farOffset = -((worldX * 0.14) % farPatternW);
      const farBuildings = [
        { x: 0, w: 72, h: 175 },
        { x: 78, w: 54, h: 120 },
        { x: 140, w: 88, h: 220 },
        { x: 238, w: 64, h: 145 },
        { x: 312, w: 96, h: 245 },
        { x: 416, w: 62, h: 160 },
        { x: 484, w: 48, h: 110 },
      ];
      for (let rep = -1; rep <= Math.ceil(viewW / farPatternW) + 1; rep++) {
        const baseX = farOffset + rep * farPatternW;
        for (let i = 0; i < farBuildings.length; i++) {
          const b = farBuildings[i];
          const bx = baseX + b.x;
          const by = groundScreenY - b.h;
          ctx.fillStyle = '#071126';
          ctx.fillRect(bx, by, b.w, b.h);
          ctx.fillStyle = 'rgba(0, 245, 212, 0.12)';
          ctx.fillRect(bx, by, b.w, 2);
          // Antenna spire
          if (i % 2 === 0) {
            ctx.fillRect(bx + b.w / 2 - 1, by - 22, 2, 22);
          }
        }
      }

      // Midground skyscrapers with glowing neon strips and windows
      const midPatternW = 620;
      const midOffset = -((worldX * 0.28) % midPatternW);
      const midBuildings = [
        { x: 10, w: 82, h: 145 },
        { x: 112, w: 105, h: 195 },
        { x: 240, w: 70, h: 115 },
        { x: 332, w: 92, h: 175 },
        { x: 452, w: 112, h: 210 },
      ];
      for (let rep = -1; rep <= Math.ceil(viewW / midPatternW) + 1; rep++) {
        const baseX = midOffset + rep * midPatternW;
        for (let i = 0; i < midBuildings.length; i++) {
          const b = midBuildings[i];
          const bx = baseX + b.x;
          const by = groundScreenY - b.h;
          ctx.fillStyle = '#0A1630';
          ctx.fillRect(bx, by, b.w, b.h);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, b.w, b.h);

          // Glowing vertical cyber strip
          ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 245, 212, 0.35)' : 'rgba(56, 189, 248, 0.35)';
          ctx.fillRect(bx + 6, by + 10, 3, b.h - 20);

          // Lit window grid
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          for (let wy = by + 18; wy < groundScreenY - 18; wy += 18) {
            for (let wx = bx + 18; wx < bx + b.w - 14; wx += 16) {
              if (((wx + wy) % 3) !== 0) {
                ctx.fillRect(wx, wy, 8, 6);
              }
            }
          }
        }
      }
      break;
    }

    case 'ancient_temple': {
      // Distant pyramids silhouette
      const pyrPatternW = 760;
      const pyrOffset = -((worldX * 0.12) % pyrPatternW);
      for (let rep = -1; rep <= Math.ceil(viewW / pyrPatternW) + 1; rep++) {
        const bx = pyrOffset + rep * pyrPatternW;
        // Large pyramid
        ctx.fillStyle = '#1E120A';
        ctx.beginPath();
        ctx.moveTo(bx + 30, groundScreenY);
        ctx.lineTo(bx + 180, groundScreenY - 210);
        ctx.lineTo(bx + 330, groundScreenY);
        ctx.closePath();
        ctx.fill();

        // Stepped pyramid
        ctx.fillStyle = '#25160C';
        for (let step = 0; step < 5; step++) {
          const sw = 210 - step * 34;
          const sh = 24;
          ctx.fillRect(bx + 490 - sw / 2, groundScreenY - (step + 1) * sh, sw, sh);
        }
      }

      // Midground broken temple columns
      const colPatternW = 520;
      const colOffset = -((worldX * 0.26) % colPatternW);
      const cols = [
        { x: 40, h: 165, broken: false },
        { x: 160, h: 112, broken: true },
        { x: 290, h: 190, broken: false },
        { x: 410, h: 95, broken: true },
      ];
      for (let rep = -1; rep <= Math.ceil(viewW / colPatternW) + 1; rep++) {
        const bx = colOffset + rep * colPatternW;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          const cx = bx + c.x;
          const cy = groundScreenY - c.h;
          ctx.fillStyle = '#311E11';
          ctx.fillRect(cx, cy, 34, c.h);

          // Fluted pillar lines
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx + 9, cy + 8);
          ctx.lineTo(cx + 9, groundScreenY);
          ctx.moveTo(cx + 17, cy + 8);
          ctx.lineTo(cx + 17, groundScreenY);
          ctx.moveTo(cx + 25, cy + 8);
          ctx.lineTo(cx + 25, groundScreenY);
          ctx.stroke();

          // Column base
          ctx.fillStyle = '#3E2716';
          ctx.fillRect(cx - 6, groundScreenY - 14, 46, 14);

          if (!c.broken) {
            ctx.fillRect(cx - 6, cy, 46, 14);
          } else {
            // Jagged broken top
            ctx.fillStyle = '#3E2716';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + 10, cy - 12);
            ctx.lineTo(cx + 22, cy - 4);
            ctx.lineTo(cx + 34, cy - 15);
            ctx.lineTo(cx + 34, cy + 8);
            ctx.lineTo(cx, cy + 8);
            ctx.closePath();
            ctx.fill();
          }

          // Hanging moss detail
          ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
          ctx.fillRect(cx + 2, cy + 12, 8, 12);
          ctx.fillRect(cx + 20, cy + 18, 6, 16);
        }
      }
      break;
    }

    case 'industrial_factory': {
      // Distant industrial pipes & smokestacks
      const pipePatternW = 480;
      const pipeOffset = -((worldX * 0.15) % pipePatternW);
      for (let rep = -1; rep <= Math.ceil(viewW / pipePatternW) + 1; rep++) {
        const bx = pipeOffset + rep * pipePatternW;
        ctx.fillStyle = '#1B1311';
        ctx.fillRect(bx + 45, 0, 26, groundScreenY);
        ctx.fillRect(bx + 260, 0, 34, groundScreenY);
        ctx.fillRect(bx, 95, pipePatternW, 18);

        // Pipe flange rings
        ctx.fillStyle = '#2B1F1B';
        ctx.fillRect(bx + 40, 88, 36, 32);
        ctx.fillRect(bx + 255, 88, 44, 32);
      }

      // Giant rotating interlocking gears
      const gearPatternW = 560;
      const gearOffset = -((worldX * 0.24) % gearPatternW);
      const t = nowMs * 0.001;
      for (let rep = -1; rep <= Math.ceil(viewW / gearPatternW) + 1; rep++) {
        const bx = gearOffset + rep * gearPatternW;
        drawGear(
          ctx,
          bx + 130,
          groundScreenY - 125,
          82,
          12,
          t * 0.45,
          'rgba(42, 30, 26, 0.85)',
          'rgba(251, 146, 60, 0.28)'
        );
        drawGear(
          ctx,
          bx + 255,
          groundScreenY - 210,
          56,
          10,
          -t * 0.65 + 0.3,
          'rgba(36, 26, 22, 0.85)',
          'rgba(250, 204, 21, 0.26)'
        );
        drawGear(
          ctx,
          bx + 425,
          groundScreenY - 105,
          96,
          14,
          t * 0.38 + 0.5,
          'rgba(38, 28, 24, 0.85)',
          'rgba(251, 146, 60, 0.24)'
        );
      }
      break;
    }

    case 'crystal_cavern': {
      // Far rock strata & crystal glow spots
      const rockPatternW = 500;
      const rockOffset = -((worldX * 0.16) % rockPatternW);
      for (let rep = -1; rep <= Math.ceil(viewW / rockPatternW) + 1; rep++) {
        const bx = rockOffset + rep * rockPatternW;
        // Ceiling stalactites (far layer)
        ctx.fillStyle = '#15092B';
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 70, 95);
        ctx.lineTo(bx + 130, 35);
        ctx.lineTo(bx + 210, 130);
        ctx.lineTo(bx + 280, 40);
        ctx.lineTo(bx + 360, 110);
        ctx.lineTo(bx + 430, 30);
        ctx.lineTo(bx + 500, 80);
        ctx.lineTo(bx + 500, 0);
        ctx.closePath();
        ctx.fill();
      }

      // Midground hanging crystal stalactites
      const stalPatternW = 440;
      const stalOffset = -((worldX * 0.3) % stalPatternW);
      const stalactites = [
        { x: 35, w: 36, h: 110, crystal: true },
        { x: 130, w: 28, h: 78, crystal: false },
        { x: 225, w: 46, h: 132, crystal: true },
        { x: 340, w: 32, h: 88, crystal: true },
      ];
      for (let rep = -1; rep <= Math.ceil(viewW / stalPatternW) + 1; rep++) {
        const bx = stalOffset + rep * stalPatternW;
        for (let i = 0; i < stalactites.length; i++) {
          const st = stalactites[i];
          const sx = bx + st.x;
          ctx.fillStyle = st.crystal ? 'rgba(168, 85, 247, 0.28)' : '#1B0C36';
          ctx.strokeStyle = st.crystal ? 'rgba(232, 121, 249, 0.45)' : 'rgba(139, 92, 246, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + st.w * 0.5, st.h);
          ctx.lineTo(sx + st.w, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          if (st.crystal) {
            ctx.beginPath();
            ctx.moveTo(sx + st.w * 0.5, 0);
            ctx.lineTo(sx + st.w * 0.5, st.h * 0.85);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.stroke();
          }
        }
      }
      break;
    }

    case 'space_station': {
      // Deep space moving starfield
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = ((st.x - worldX * st.speed * 1.3) % (viewW + 80) + (viewW + 80)) % (viewW + 80) - 40;
        const sy = (st.y / 540) * viewH * 0.85;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(255, 255, 255, 0.65)';
        ctx.fillRect(sx, sy, st.size + 0.5, st.size + 0.5);
      }

      // Giant ringed planet in slow parallax
      const planetCycle = 1800;
      const px = planetCycle - ((worldX * 0.06) % planetCycle) - 180;
      const py = viewH * 0.28;
      ctx.save();
      const pGrad = ctx.createRadialGradient(px - 22, py - 22, 10, px, py, 76);
      pGrad.addColorStop(0, '#60A5FA');
      pGrad.addColorStop(0.6, '#3B0764');
      pGrad.addColorStop(1, '#090D1E');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 74, 0, Math.PI * 2);
      ctx.fill();

      // Planetary rings
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(px, py, 128, 22, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Secondary moon
      const mx = ((px + 420) % (viewW + 300));
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(mx, viewH * 0.16, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.arc(mx - 4, viewH * 0.16 - 4, 14, 0, Math.PI * 2);
      ctx.fill();

      // Moving spaceships in background
      for (let s = 0; s < 2; s++) {
        const shipSpan = viewW + 360;
        const shipX = ((nowMs * (0.09 + s * 0.05) + s * 520) % shipSpan) - 140;
        const shipY = viewH * (0.2 + s * 0.22) + Math.sin(nowMs * 0.002 + s) * 8;
        ctx.save();
        ctx.translate(shipX, shipY);
        // Thruster exhaust
        const thrGrad = ctx.createLinearGradient(-34, 0, -4, 0);
        thrGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        thrGrad.addColorStop(1, 'rgba(56, 189, 248, 0.75)');
        ctx.fillStyle = thrGrad;
        ctx.fillRect(-34, -2, 30, 4);

        // Ship hull
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(-12, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }
}

export function drawGroundSegment(
  ctx: CanvasRenderingContext2D,
  palette: LevelPalette,
  segStartX: number,
  segEndX: number,
  groundTop: number,
  groundHeight: number
): void {
  const segW = segEndX - segStartX;
  if (segW <= 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(segStartX, groundTop, segW, groundHeight);
  ctx.clip();

  // Base floor fill
  ctx.fillStyle = palette.groundFill;
  ctx.fillRect(segStartX, groundTop, segW, groundHeight);

  const step = 48;
  const firstTile = Math.floor(segStartX / step) * step;

  switch (palette.biome) {
    case 'neon_city': {
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = firstTile; gx <= segEndX + step; gx += step) {
        ctx.moveTo(gx, groundTop);
        ctx.lineTo(gx, groundTop + groundHeight);
      }
      for (let gy = groundTop + 32; gy < groundTop + groundHeight; gy += 32) {
        ctx.moveTo(segStartX, gy);
        ctx.lineTo(segEndX, gy);
      }
      ctx.stroke();
      break;
    }

    case 'ancient_temple': {
      // Staggered stone masonry bricks
      const brickW = 56;
      const brickH = 26;
      const startB = Math.floor(segStartX / brickW) * brickW;
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 6; row++) {
        const y = groundTop + row * brickH;
        const offset = (row % 2) * (brickW / 2);
        for (let bx = startB - brickW; bx <= segEndX + brickW; bx += brickW) {
          ctx.strokeRect(bx + offset, y, brickW, brickH);
        }
      }
      // Moss patches on top rim
      ctx.fillStyle = 'rgba(74, 222, 128, 0.55)';
      for (let mx = firstTile; mx <= segEndX; mx += 72) {
        ctx.beginPath();
        ctx.roundRect(mx + 6, groundTop, 28, 7, 3);
        ctx.roundRect(mx + 42, groundTop, 16, 5, 2);
        ctx.fill();
      }
      break;
    }

    case 'industrial_factory': {
      // Steel plates with rivets and hazard caution border
      const plateW = 84;
      const startP = Math.floor(segStartX / plateW) * plateW;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      for (let px = startP; px <= segEndX + plateW; px += plateW) {
        ctx.strokeRect(px, groundTop + 12, plateW, 88);
        // Rivets
        ctx.fillStyle = '#64748B';
        ctx.fillRect(px + 6, groundTop + 18, 4, 4);
        ctx.fillRect(px + plateW - 10, groundTop + 18, 4, 4);
        ctx.fillRect(px + 6, groundTop + 88, 4, 4);
        ctx.fillRect(px + plateW - 10, groundTop + 88, 4, 4);
      }
      // Caution stripes band at top
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(segStartX, groundTop, segW, 10);
      ctx.fillStyle = '#181414';
      for (let sx = firstTile - 24; sx <= segEndX + 24; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, groundTop);
        ctx.lineTo(sx + 10, groundTop);
        ctx.lineTo(sx + 2, groundTop + 10);
        ctx.lineTo(sx - 8, groundTop + 10);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'crystal_cavern': {
      // Glowing crystal mineral veins in dark cavern floor
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.lineWidth = 2;
      for (let vx = firstTile; vx <= segEndX + step; vx += 64) {
        ctx.beginPath();
        ctx.moveTo(vx, groundTop + 6);
        ctx.lineTo(vx + 22, groundTop + 34);
        ctx.lineTo(vx + 46, groundTop + 26);
        ctx.lineTo(vx + 64, groundTop + 64);
        ctx.stroke();

        // Embedded floor crystal glint
        ctx.fillStyle = 'rgba(232, 121, 249, 0.35)';
        ctx.beginPath();
        ctx.moveTo(vx + 16, groundTop);
        ctx.lineTo(vx + 21, groundTop - 9);
        ctx.lineTo(vx + 26, groundTop);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'space_station': {
      // Orbital dock deck segments (only at safe portal entry/exit zones)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.5;
      for (let sx = firstTile; sx <= segEndX + step; sx += step) {
        ctx.strokeRect(sx, groundTop + 4, step - 4, 24);
      }
      break;
    }
  }

  ctx.restore();

  // Glowing top horizon rim on this ground segment
  ctx.save();
  ctx.shadowColor = palette.groundLine;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = palette.groundLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(segStartX, groundTop);
  ctx.lineTo(segEndX, groundTop);
  ctx.stroke();
  ctx.restore();
}

export function drawBiomePlatform(
  ctx: CanvasRenderingContext2D,
  palette: LevelPalette,
  pl: BiomePlatformRect,
  nowMs: number
): void {
  ctx.save();
  ctx.shadowColor = palette.platformStroke;
  ctx.shadowBlur = palette.biome === 'space_station' ? 16 : 8;
  ctx.fillStyle = palette.platformFill;
  ctx.strokeStyle = palette.platformStroke;
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Clip interior for procedural textures
  ctx.beginPath();
  ctx.roundRect(pl.x + 1, pl.y + 1, pl.w - 2, pl.h - 2, 3);
  ctx.clip();

  switch (palette.biome) {
    case 'neon_city': {
      // Digital circuit traces inside metallic platform
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.36)';
      ctx.fillStyle = 'rgba(0, 245, 212, 0.65)';
      ctx.lineWidth = 1.5;
      const midY = pl.y + pl.h * 0.55;
      ctx.beginPath();
      ctx.moveTo(pl.x + 10, midY);
      ctx.lineTo(pl.x + pl.w * 0.35, midY);
      ctx.lineTo(pl.x + pl.w * 0.45, pl.y + 8);
      ctx.lineTo(pl.x + pl.w - 14, pl.y + 8);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pl.x + 10, midY, 2.5, 0, Math.PI * 2);
      ctx.arc(pl.x + pl.w - 14, pl.y + 8, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(pl.x + 4, pl.y + 2, pl.w - 8, 3);
      break;
    }

    case 'ancient_temple': {
      // Brick blocks + green moss
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
      ctx.lineWidth = 1.5;
      const bw = 34;
      const bh = pl.h / 2;
      ctx.beginPath();
      ctx.moveTo(pl.x, pl.y + bh);
      ctx.lineTo(pl.x + pl.w, pl.y + bh);
      for (let bx = pl.x + bw; bx < pl.x + pl.w; bx += bw) {
        ctx.moveTo(bx, pl.y);
        ctx.lineTo(bx, pl.y + bh);
      }
      for (let bx = pl.x + bw / 2; bx < pl.x + pl.w; bx += bw) {
        ctx.moveTo(bx, pl.y + bh);
        ctx.lineTo(bx, pl.y + pl.h);
      }
      ctx.stroke();

      // Moss top tufts
      ctx.fillStyle = 'rgba(74, 222, 128, 0.65)';
      for (let mx = pl.x + 8; mx < pl.x + pl.w - 16; mx += 38) {
        ctx.fillRect(mx, pl.y, 16, 4);
      }
      break;
    }

    case 'industrial_factory': {
      // Steel truss diagonal bracing + corner rivets
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let tx = pl.x; tx < pl.x + pl.w; tx += 28) {
        ctx.moveTo(tx, pl.y + 2);
        ctx.lineTo(tx + 24, pl.y + pl.h - 2);
        ctx.moveTo(tx + 24, pl.y + 2);
        ctx.lineTo(tx, pl.y + pl.h - 2);
      }
      ctx.stroke();

      // Metal rivets
      ctx.fillStyle = '#CBD5E1';
      for (let rx = pl.x + 8; rx < pl.x + pl.w - 4; rx += 32) {
        ctx.fillRect(rx, pl.y + 4, 3, 3);
        ctx.fillRect(rx, pl.y + pl.h - 7, 3, 3);
      }
      break;
    }

    case 'crystal_cavern': {
      // Faceted crystal veins
      ctx.strokeStyle = 'rgba(240, 171, 252, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let cx = pl.x + 8; cx < pl.x + pl.w - 10; cx += 28) {
        ctx.moveTo(cx, pl.y + pl.h);
        ctx.lineTo(cx + 12, pl.y + 5);
        ctx.lineTo(cx + 22, pl.y + pl.h - 4);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
      ctx.fillRect(pl.x, pl.y + 2, pl.w, 4);
      break;
    }

    case 'space_station': {
      // Floating energy field pulse
      const pulse = 0.4 + Math.sin(nowMs * 0.008 + pl.x * 0.02) * 0.25;
      const eGrad = ctx.createLinearGradient(pl.x, pl.y, pl.x + pl.w, pl.y);
      eGrad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      eGrad.addColorStop(0.5, `rgba(167, 139, 250, ${pulse})`);
      eGrad.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
      ctx.fillStyle = eGrad;
      ctx.fillRect(pl.x + 4, pl.y + 5, pl.w - 8, pl.h - 10);

      // Emitter end-caps
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(pl.x + 2, pl.y + 3, 5, pl.h - 6);
      ctx.fillRect(pl.x + pl.w - 7, pl.y + 3, 5, pl.h - 6);
      break;
    }
  }

  ctx.restore();

  // Downward anti-gravity thruster glow under Space Station floating platforms
  if (palette.biome === 'space_station') {
    ctx.save();
    const glowGrad = ctx.createLinearGradient(0, pl.y + pl.h, 0, pl.y + pl.h + 18);
    glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    glowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(pl.x + 12, pl.y + pl.h, pl.w - 24, 18);
    ctx.restore();
  }
}

export function drawBiomeSpike(
  ctx: CanvasRenderingContext2D,
  palette: LevelPalette,
  sp: BiomeSpikeRect
): void {
  ctx.save();
  ctx.shadowColor = palette.spikeStroke;
  ctx.shadowBlur = 10;
  ctx.fillStyle = palette.spikeFill;
  ctx.strokeStyle = palette.spikeStroke;
  ctx.lineWidth = 2.5;

  if (palette.biome === 'crystal_cavern') {
    // Faceted glowing crystal cluster
    // Left shard
    ctx.beginPath();
    ctx.moveTo(sp.x + 2, sp.y);
    ctx.lineTo(sp.x + sp.w * 0.2, sp.y - sp.h * 0.65);
    ctx.lineTo(sp.x + sp.w * 0.42, sp.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right shard
    ctx.beginPath();
    ctx.moveTo(sp.x + sp.w * 0.58, sp.y);
    ctx.lineTo(sp.x + sp.w * 0.82, sp.y - sp.h * 0.62);
    ctx.lineTo(sp.x + sp.w - 2, sp.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main central crystal spire
    ctx.fillStyle = '#581C87';
    ctx.beginPath();
    ctx.moveTo(sp.x + sp.w * 0.24, sp.y);
    ctx.lineTo(sp.x + sp.w * 0.5, sp.y - sp.h);
    ctx.lineTo(sp.x + sp.w * 0.76, sp.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright crystal facet line
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x + sp.w * 0.5, sp.y - sp.h + 4);
    ctx.lineTo(sp.x + sp.w * 0.5, sp.y - 4);
    ctx.stroke();
  } else {
    // Standard triangle silhouette with biome inner detailing
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x + sp.w / 2, sp.y - sp.h);
    ctx.lineTo(sp.x + sp.w, sp.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = `${palette.spikeStroke}44`;
    ctx.beginPath();
    ctx.moveTo(sp.x + sp.w * 0.25, sp.y - 2);
    ctx.lineTo(sp.x + sp.w / 2, sp.y - sp.h * 0.65);
    ctx.lineTo(sp.x + sp.w * 0.75, sp.y - 2);
    ctx.closePath();
    ctx.fill();

    if (palette.biome === 'ancient_temple') {
      // Carved stone rune dot
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(sp.x + sp.w * 0.5 - 2, sp.y - sp.h * 0.35, 4, 6);
    } else if (palette.biome === 'industrial_factory') {
      // Rivet base on spike
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sp.x + 6, sp.y - 6, 4, 4);
      ctx.fillRect(sp.x + sp.w - 10, sp.y - 6, 4, 4);
    }
  }

  ctx.restore();
}

export function drawBiomeJumpPad(
  ctx: CanvasRenderingContext2D,
  palette: LevelPalette,
  jp: BiomePadRect,
  nowMs: number
): void {
  const pulse = Math.sin(nowMs * 0.012) * 2;
  ctx.save();

  if (palette.biome === 'industrial_factory') {
    // Steam trampoline nozzle with animated rising steam
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(jp.x, jp.y - jp.h - 4, jp.w, jp.h + 4, [4, 4, 0, 0]);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.fillRect(jp.x + 6, jp.y - jp.h - 1, jp.w - 12, 4);

    // Rising steam puffs
    for (let s = 0; s < 3; s++) {
      const cycle = ((nowMs * 0.003 + s * 0.33) % 1);
      const sy = jp.y - jp.h - 8 - cycle * 26;
      const sx = jp.x + 10 + s * 12 + Math.sin(cycle * 6) * 3;
      ctx.globalAlpha = (1 - cycle) * 0.65;
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + cycle * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.shadowColor = '#FFE600';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFE600';
    ctx.beginPath();
    ctx.roundRect(jp.x, jp.y - jp.h - pulse * 0.5, jp.w, jp.h + pulse * 0.5, [6, 6, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(jp.x + 6, jp.y - jp.h + 2, jp.w - 12, 3);
  }

  ctx.restore();
}
