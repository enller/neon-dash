import React, { useEffect, useRef } from 'react';
import { drawCubeSkin } from '../game/renderSkin';
import { SkinDefinition } from '../types/game';

interface SkinPreviewProps {
  skin: SkinDefinition;
  size?: number;
  className?: string;
}

export const SkinPreview: React.FC<SkinPreviewProps> = ({ skin, size = 56, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = Math.round(size * 0.45);
    const total = size + pad;

    canvas.width = total * dpr;
    canvas.height = total * dpr;
    canvas.style.width = `${total}px`;
    canvas.style.height = `${total}px`;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, total, total);
    ctx.translate(total / 2, total / 2);
    drawCubeSkin(ctx, skin, size, true);
    ctx.restore();
  }, [skin, size]);

  return <canvas ref={canvasRef} className={className} aria-label={skin.name} />;
};
