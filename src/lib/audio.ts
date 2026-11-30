/**
 * Module-level singleton HTMLAudioElement shared across the app.
 * Configured with crossOrigin="anonymous" so Phase 3 can connect a Web Audio
 * AnalyserNode via AudioContext.createMediaElementSource() without CORS errors.
 */
let audioInstance: HTMLAudioElement | null = null;

export function getAudioElement(): HTMLAudioElement {
  if (!audioInstance) {
    audioInstance = new Audio();
    audioInstance.crossOrigin = 'anonymous';
    audioInstance.preload = 'metadata';
  }
  return audioInstance;
}

