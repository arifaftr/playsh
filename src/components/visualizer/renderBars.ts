import type { VisualizerTheme } from './types';

export const BAR_COUNT = 36;

export function renderBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: Uint8Array<ArrayBuffer>,
  peaks: Float32Array,
  theme: VisualizerTheme,
  reducedMotion: boolean,
): void {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const binCount = data.length;
  const maxUsableBin = Math.floor(binCount * 0.72);
  const gap = Math.max(2, Math.floor(width / BAR_COUNT / 5));
  const totalGap = gap * (BAR_COUNT - 1);
  const barWidth = Math.max(2, (width - totalGap) / BAR_COUNT);
  const segmentStep = 6;
  const segmentHeight = 4;

  ctx.save();

  for (let i = 0; i < BAR_COUNT; i += 1) {
    const startRatio = Math.pow(i / BAR_COUNT, 1.65);
    const endRatio = Math.pow((i + 1) / BAR_COUNT, 1.65);
    const startBin = Math.max(1, Math.floor(startRatio * maxUsableBin));
    const endBin = Math.max(startBin + 1, Math.floor(endRatio * maxUsableBin));

    let sum = 0;
    let count = 0;
    for (let b = startBin; b < endBin && b < binCount; b += 1) {
      sum += data[b];
      count += 1;
    }

    const level = count > 0 ? sum / count / 255 : 0;

    if (reducedMotion) {
      peaks[i] = level;
    } else if (level > peaks[i]) {
      peaks[i] = level;
    } else {
      peaks[i] = Math.max(0, peaks[i] - 0.008);
    }

    const x = i * (barWidth + gap);
    const barHeight = level * (height - 8);
    const segments = Math.floor(barHeight / segmentStep);

    ctx.shadowColor = theme.green;
    ctx.shadowBlur = 6;
    ctx.fillStyle = theme.green;

    for (let s = 0; s < segments; s += 1) {
      const y = height - 4 - (s + 1) * segmentStep;
      if (y < 0) {
        break;
      }
      ctx.fillRect(x, y, barWidth, segmentHeight);
    }

    if (!reducedMotion && peaks[i] > 0.02) {
      const peakY = Math.max(
        2,
        height - 4 - peaks[i] * (height - 8) - segmentHeight,
      );
      ctx.shadowColor = theme.amber;
      ctx.shadowBlur = 6;
      ctx.fillStyle = theme.amber;
      ctx.fillRect(x, peakY, barWidth, segmentHeight);
    }
  }

  ctx.restore();
}
