import type { VisualizerTheme } from './types';

const ASCII_BLOCKS = ['░', '▒', '▓', '█'];
const COLS = 36;

export function renderAscii(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: Uint8Array<ArrayBuffer>,
  theme: VisualizerTheme,
): void {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const cellW = width / COLS;
  const rows = Math.max(4, Math.floor(height / 14));
  const cellH = height / rows;
  const fontSize = Math.max(10, Math.min(14, Math.floor(cellH * 0.82)));

  const binCount = data.length;
  const maxUsableBin = Math.floor(binCount * 0.72);

  ctx.save();
  ctx.font = `${fontSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let col = 0; col < COLS; col += 1) {
    const startRatio = Math.pow(col / COLS, 1.6);
    const endRatio = Math.pow((col + 1) / COLS, 1.6);
    const startBin = Math.max(1, Math.floor(startRatio * maxUsableBin));
    const endBin = Math.max(startBin + 1, Math.floor(endRatio * maxUsableBin));

    let sum = 0;
    let count = 0;
    for (let b = startBin; b < endBin && b < binCount; b += 1) {
      sum += data[b];
      count += 1;
    }

    const level = count > 0 ? sum / count / 255 : 0;
    const activeRows = Math.round(level * rows);

    for (let r = 0; r < activeRows; r += 1) {
      const rowFromTop = rows - 1 - r;
      const intensity = (r + 1) / rows;
      const blockIndex = Math.min(
        ASCII_BLOCKS.length - 1,
        Math.floor(intensity * ASCII_BLOCKS.length),
      );
      const isPeak = r === activeRows - 1 && activeRows >= rows - 2;

      ctx.fillStyle = isPeak ? theme.amber : theme.green;
      ctx.shadowColor = isPeak ? theme.amber : theme.green;
      ctx.shadowBlur = 5;

      const x = col * cellW + cellW / 2;
      const y = rowFromTop * cellH + cellH / 2;
      ctx.fillText(ASCII_BLOCKS[blockIndex], x, y);
    }
  }

  ctx.restore();
}
