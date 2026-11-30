import { useEffect, useRef } from 'react';
import { getAnalyser } from '../../lib/audioGraph';
import { renderAscii } from './renderAscii';
import { BAR_COUNT, renderBars } from './renderBars';
import { renderScope } from './renderScope';
import type { VisualizerMode, VisualizerTheme } from './types';

interface VisualizerCanvasProps {
  mode: VisualizerMode;
  isActive: boolean;
  onNoCorsSignal: (detected: boolean) => void;
}

const REDUCED_MOTION_INTERVAL_MS = 1000 / 15;
const FLAT_SIGNAL_THRESHOLD_MS = 2000;

function readCssTheme(): VisualizerTheme {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue('--color-crt-bg').trim() || '#050a05',
    green: styles.getPropertyValue('--color-crt-green').trim() || '#33ff66',
    dim: styles.getPropertyValue('--color-crt-dim').trim() || '#1f9940',
    amber: styles.getPropertyValue('--color-crt-amber').trim() || '#ffb000',
  };
}

function isTimeDomainFlat(data: Uint8Array<ArrayBuffer>): boolean {
  for (let i = 0; i < data.length; i += 1) {
    if (data[i] !== 128 && data[i] !== 0) {
      return false;
    }
  }
  return true;
}

function isFrequencyFlat(data: Uint8Array<ArrayBuffer>): boolean {
  for (let i = 0; i < data.length; i += 1) {
    if (data[i] !== 0) {
      return false;
    }
  }
  return true;
}

export function VisualizerCanvas({
  mode,
  isActive,
  onNoCorsSignal,
}: VisualizerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const peaksRef = useRef<Float32Array>(new Float32Array(BAR_COUNT));
  const themeRef = useRef<VisualizerTheme>({
    bg: '#050a05',
    green: '#33ff66',
    dim: '#1f9940',
    amber: '#ffb000',
  });
  const reducedMotionRef = useRef<boolean>(false);

  // Refresh CSS theme variables on mount
  useEffect(() => {
    themeRef.current = readCssTheme();
  }, []);

  // Track prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;

    const handleChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };

    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Keep canvas dimensions synced with container without re-rendering React
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      sizeRef.current = { width, height };

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = themeRef.current.bg;
        ctx.fillRect(0, 0, width, height);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // rAF loop reading AnalyserNode directly, pausing when tab is hidden
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    if (!isActive) {
      const { width, height } = sizeRef.current;
      ctx.fillStyle = themeRef.current.bg;
      ctx.fillRect(0, 0, width, height);
      peaksRef.current.fill(0);
      onNoCorsSignal(false);
      return;
    }

    let rafId = 0;
    let timeData: Uint8Array<ArrayBuffer> | null = null;
    let freqData: Uint8Array<ArrayBuffer> | null = null;
    let lastDrawTime = 0;
    let flatSince: number | null = null;
    let noCorsReported = false;

    const drawFrame = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }

      const reducedMotion = reducedMotionRef.current;
      if (reducedMotion && now - lastDrawTime < REDUCED_MOTION_INTERVAL_MS) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawTime = now;

      const analyser = getAnalyser();
      const { width, height } = sizeRef.current;
      const theme = themeRef.current;

      if (analyser && width > 0 && height > 0) {
        let flat = false;

        if (mode === 'SCOPE') {
          if (!timeData || timeData.length !== analyser.fftSize) {
            timeData = new Uint8Array(analyser.fftSize);
          }
          analyser.getByteTimeDomainData(timeData);
          flat = isTimeDomainFlat(timeData);
          renderScope(ctx, width, height, timeData, theme, reducedMotion);
        } else {
          if (!freqData || freqData.length !== analyser.frequencyBinCount) {
            freqData = new Uint8Array(analyser.frequencyBinCount);
          }
          analyser.getByteFrequencyData(freqData);
          flat = isFrequencyFlat(freqData);
          if (mode === 'BARS') {
            renderBars(
              ctx,
              width,
              height,
              freqData,
              peaksRef.current,
              theme,
              reducedMotion,
            );
          } else {
            renderAscii(ctx, width, height, freqData, theme);
          }
        }

        if (flat) {
          if (flatSince === null) {
            flatSince = now;
          } else if (
            !noCorsReported &&
            now - flatSince >= FLAT_SIGNAL_THRESHOLD_MS
          ) {
            noCorsReported = true;
            onNoCorsSignal(true);
          }
        } else {
          flatSince = null;
          if (noCorsReported) {
            noCorsReported = false;
            onNoCorsSignal(false);
          }
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      if (rafId === 0 && document.visibilityState !== 'hidden') {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        flatSince = null;
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    startLoop();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopLoop();
    };
  }, [mode, isActive, onNoCorsSignal]);

  return (
    <div ref={containerRef} className="absolute inset-0">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block h-full w-full"
      />
    </div>
  );
}
