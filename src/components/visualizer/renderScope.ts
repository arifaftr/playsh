import type { VisualizerTheme } from './types';

export function renderScope(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: Uint8Array<ArrayBuffer>,
  theme: VisualizerTheme,
  reducedMotion: boolean,
): void {
  ctx.save();
  ctx.fillStyle = theme.bg;
  ctx.globalAlpha = reducedMotion ? 1 : 0.22;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Subtle center reference line
  ctx.save();
  ctx.strokeStyle = theme.dim;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.green;
  ctx.shadowColor = theme.green;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();

  const len = data.length;
  const sliceWidth = width / (len - 1);

  for (let i = 0; i < len; i += 1) {
    const normalized = data[i] / 128.0 - 1.0;
    const x = i * sliceWidth;
    const y = height / 2 + normalized * (height * 0.42);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
  ctx.restore();
}
