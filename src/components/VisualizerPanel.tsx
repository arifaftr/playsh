import { useCallback, useEffect, useState } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { VISUALIZER_MODES, type VisualizerMode } from './visualizer/types';
import { VisualizerCanvas } from './visualizer/VisualizerCanvas';

const MODE_STORAGE_KEY = 'side_b_visualizer_mode';

function loadSavedMode(): VisualizerMode {
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (
      raw &&
      (VISUALIZER_MODES as readonly string[]).includes(raw)
    ) {
      return raw as VisualizerMode;
    }
  } catch {
    // Ignore storage errors
  }
  return 'SCOPE';
}

function saveMode(mode: VisualizerMode): void {
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function VisualizerPanel() {
  const [mode, setMode] = useState<VisualizerMode>(loadSavedMode);
  const [noCorsSignal, setNoCorsSignal] = useState(false);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasTrack = usePlayerStore((s) => s.currentIndex !== null);

  const isActive = isPlaying && hasTrack;

  const selectMode = useCallback((nextMode: VisualizerMode) => {
    setMode(nextMode);
    saveMode(nextMode);
  }, []);

  // Press V to cycle visualizer modes (ignored when focus is in an input)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.key.toLowerCase() !== 'v'
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      e.preventDefault();
      setMode((prev) => {
        const idx = VISUALIZER_MODES.indexOf(prev);
        const nextMode =
          VISUALIZER_MODES[(idx + 1) % VISUALIZER_MODES.length];
        saveMode(nextMode);
        return nextMode;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section
      aria-label="Audio visualizer"
      className="shrink-0 relative h-28 sm:h-36 border border-crt-dim/70 bg-crt-bg flex flex-col overflow-hidden uppercase tracking-wider"
    >
      <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 border-b border-crt-dim/40 text-[11px] bg-crt-bg/85">
        <span className="text-crt-dim truncate">
          CH_01 // {isActive ? `LIVE_${mode}` : 'STANDBY'}
        </span>

        <div
          role="group"
          aria-label="Visualizer mode"
          className="flex items-center gap-1 shrink-0"
        >
          {VISUALIZER_MODES.map((m) => {
            const isSelected = m === mode;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectMode(m)}
                className={`px-1.5 py-0.5 text-[11px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green ${
                  isSelected
                    ? 'text-crt-amber crt-glow-amber hover:bg-crt-green hover:text-crt-bg hover:shadow-none'
                    : 'text-crt-dim hover:bg-crt-green hover:text-crt-bg'
                }`}
              >
                [{m}]
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        <VisualizerCanvas
          mode={mode}
          isActive={isActive}
          onNoCorsSignal={setNoCorsSignal}
        />

        {!isActive ? (
          <div className="relative z-10 h-full flex flex-col items-center justify-center pointer-events-none">
            <div className="flex items-center gap-1.5 text-sm sm:text-base text-crt-green crt-glow">
              <span>NO SIGNAL</span>
              <span aria-hidden="true" className="crt-cursor">
                █
              </span>
            </div>
            <span className="text-[10px] text-crt-dim mt-0.5">
              AWAITING AUDIO STREAM
            </span>
          </div>
        ) : noCorsSignal ? (
          <div className="relative z-10 h-full flex items-center justify-center pointer-events-none">
            <span className="text-xs sm:text-sm text-crt-amber crt-glow-amber bg-crt-bg/80 px-2 py-0.5">
              VIS: NO CORS SIGNAL
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
