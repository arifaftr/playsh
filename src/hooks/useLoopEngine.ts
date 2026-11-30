import { useEffect, useRef } from 'react';
import { getAudioElement } from '../lib/audio';
import { usePlayerStore } from '../store/playerStore';

function isTimeSeekable(audio: HTMLAudioElement, targetTime: number): boolean {
  const { seekable } = audio;
  if (!seekable || seekable.length === 0) {
    return false;
  }
  for (let i = 0; i < seekable.length; i += 1) {
    if (
      targetTime >= seekable.start(i) - 0.05 &&
      targetTime <= seekable.end(i) + 0.05
    ) {
      return true;
    }
  }
  return false;
}

export function useLoopEngine(): void {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const loopActive = usePlayerStore((s) => s.loopActive);
  const loopA = usePlayerStore((s) => s.loopA);
  const loopB = usePlayerStore((s) => s.loopB);

  const bypassedPastBRef = useRef<boolean>(false);
  const internalJumpRef = useRef<boolean>(false);

  // Reset bypass when loop points change or loop is deactivated
  useEffect(() => {
    if (!loopActive || loopB === null) {
      bypassedPastBRef.current = false;
      return;
    }
    const audio = getAudioElement();
    bypassedPastBRef.current = audio.currentTime > loopB + 0.1;
  }, [loopActive, loopA, loopB]);

  // Track manual seeks outside the loop so we don't fight the user
  useEffect(() => {
    if (!loopActive || loopB === null) {
      return;
    }
    const audio = getAudioElement();

    const handleSeeked = () => {
      if (internalJumpRef.current) {
        internalJumpRef.current = false;
        return;
      }
      bypassedPastBRef.current = audio.currentTime > loopB + 0.1;
    };

    audio.addEventListener('seeked', handleSeeked);
    return () => audio.removeEventListener('seeked', handleSeeked);
  }, [loopActive, loopB]);

  // High-precision rAF loop when playing + visible; timeupdate fallback when hidden
  useEffect(() => {
    if (!isPlaying || !loopActive || loopA === null || loopB === null) {
      return;
    }

    const audio = getAudioElement();
    let rafId = 0;

    const checkAndWrap = () => {
      if (bypassedPastBRef.current) {
        if (audio.currentTime <= loopB) {
          bypassedPastBRef.current = false;
        } else {
          return;
        }
      }

      if (audio.currentTime >= loopB) {
        if (!isTimeSeekable(audio, loopA)) {
          usePlayerStore.getState().setLoopError('LOOP: SEEK UNAVAILABLE');
          bypassedPastBRef.current = true;
          return;
        }
        internalJumpRef.current = true;
        audio.currentTime = loopA;
        usePlayerStore.getState().setCurrentTime(loopA);
      }
    };

    const tick = () => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }
      checkAndWrap();
      rafId = window.requestAnimationFrame(tick);
    };

    const startRaf = () => {
      if (rafId === 0 && document.visibilityState !== 'hidden') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopRaf = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleTimeUpdateFallback = () => {
      if (document.visibilityState === 'hidden') {
        checkAndWrap();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopRaf();
      } else {
        startRaf();
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdateFallback);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startRaf();

    return () => {
      stopRaf();
      audio.removeEventListener('timeupdate', handleTimeUpdateFallback);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isPlaying, loopActive, loopA, loopB]);
}

