/**
 * Clamp a number between min and max. Returns min if value is NaN or Infinity.
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, value));
}

/**
 * Format a duration in seconds as m:ss (e.g. 0:00, 3:45).
 * Clamps invalid or negative inputs to 0:00.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatLoopPoint(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return '--:--';
  }
  return formatTime(seconds);
}

export function formatTempo(rate: number): string {
  const safe = clamp(rate, 0.5, 1.5);
  return `${safe.toFixed(2)}x`;
}
