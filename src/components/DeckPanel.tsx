import { useEffect } from 'react';
import { formatLoopPoint, formatTempo } from '../lib/format';
import { usePlayerStore } from '../store/playerStore';

export function DeckPanel() {
  const hasTrack = usePlayerStore((s) => s.currentIndex !== null);
  const loopA = usePlayerStore((s) => s.loopA);
  const loopB = usePlayerStore((s) => s.loopB);
  const loopActive = usePlayerStore((s) => s.loopActive);
  const loopError = usePlayerStore((s) => s.loopError);
  const playbackRate = usePlayerStore((s) => s.playbackRate);

  const setLoopA = usePlayerStore((s) => s.setLoopA);
  const setLoopB = usePlayerStore((s) => s.setLoopB);
  const clearLoop = usePlayerStore((s) => s.clearLoop);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const resetPlaybackRate = usePlayerStore((s) => s.resetPlaybackRate);
  const rewind = usePlayerStore((s) => s.rewind);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) {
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

      const state = usePlayerStore.getState();
      if (state.currentIndex === null) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'a') {
        e.preventDefault();
        state.setLoopA();
      } else if (key === 'b') {
        e.preventDefault();
        state.setLoopB();
      } else if (key === 'x') {
        e.preventDefault();
        state.clearLoop();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        state.setPlaybackRate(state.playbackRate - 0.05);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        state.setPlaybackRate(state.playbackRate + 0.05);
      } else if (e.key === '0') {
        e.preventDefault();
        state.resetPlaybackRate();
      } else if (key === 'r') {
        e.preventDefault();
        state.rewind(5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const btnBase =
    'px-1 py-0.5 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green disabled:opacity-40 disabled:cursor-not-allowed';
  const btnInteractive = hasTrack
    ? 'cursor-pointer hover:bg-crt-green hover:text-crt-bg hover:shadow-none'
    : '';

  const loopStatusText = loopError
    ? loopError
    : loopActive
      ? 'LOOP: ON'
      : 'LOOP: OFF';

  const announcement = !hasTrack
    ? ''
    : `${loopStatusText}, A ${formatLoopPoint(loopA)}, B ${formatLoopPoint(loopB)}, tempo ${formatTempo(playbackRate)}`;

  return (
    <section
      aria-label="Deck practice controls"
      className={`shrink-0 border-t border-crt-dim/70 px-3 py-1.5 text-[11px] sm:text-xs uppercase tracking-wider ${
        hasTrack ? 'text-crt-green' : 'text-crt-dim opacity-55'
      }`}
    >
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-crt-dim">LOOP</span>
          <button
            type="button"
            disabled={!hasTrack}
            onClick={setLoopA}
            aria-label="Set loop point A"
            aria-pressed={loopA !== null}
            className={`${btnBase} ${btnInteractive} ${
              loopA !== null ? 'text-crt-amber crt-glow-amber' : 'crt-glow'
            }`}
          >
            [A]
          </button>
          <span className="tabular-nums text-crt-dim">
            {formatLoopPoint(loopA)}
          </span>

          <button
            type="button"
            disabled={!hasTrack}
            onClick={setLoopB}
            aria-label="Set loop point B"
            aria-pressed={loopB !== null}
            className={`${btnBase} ${btnInteractive} ${
              loopB !== null ? 'text-crt-amber crt-glow-amber' : 'crt-glow'
            }`}
          >
            [B]
          </button>
          <span className="tabular-nums text-crt-dim">
            {formatLoopPoint(loopB)}
          </span>

          <button
            type="button"
            disabled={!hasTrack || (loopA === null && loopB === null)}
            onClick={clearLoop}
            aria-label="Clear A-B loop"
            className={`${btnBase} ${btnInteractive} crt-glow`}
          >
            [CLR]
          </button>

          <span
            aria-pressed={loopActive}
            className={
              loopError || loopActive
                ? 'text-crt-amber crt-glow-amber'
                : 'text-crt-dim'
            }
          >
            {`// ${loopStatusText}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-crt-dim">TEMPO</span>
          <button
            type="button"
            disabled={!hasTrack || playbackRate <= 0.5}
            onClick={() => setPlaybackRate(playbackRate - 0.05)}
            aria-label="Decrease tempo by 0.05x"
            className={`${btnBase} ${btnInteractive} crt-glow`}
          >
            [-]
          </button>
          <span
            className={`tabular-nums min-w-[3.25rem] text-center ${
              playbackRate !== 1
                ? 'text-crt-amber crt-glow-amber'
                : 'crt-glow'
            }`}
          >
            {formatTempo(playbackRate)}
          </span>
          <button
            type="button"
            disabled={!hasTrack || playbackRate >= 1.5}
            onClick={() => setPlaybackRate(playbackRate + 0.05)}
            aria-label="Increase tempo by 0.05x"
            className={`${btnBase} ${btnInteractive} crt-glow`}
          >
            [+]
          </button>
          <button
            type="button"
            disabled={!hasTrack || playbackRate === 1}
            onClick={resetPlaybackRate}
            aria-label="Reset tempo to 1.00x"
            className={`${btnBase} ${btnInteractive} crt-glow`}
          >
            [RESET]
          </button>

          <button
            type="button"
            disabled={!hasTrack}
            onClick={() => rewind(5)}
            aria-label="Rewind 5 seconds"
            className={`${btnBase} ${btnInteractive} crt-glow ml-1`}
          >
            [&lt;&lt;5S]
          </button>

          <span className="hidden lg:inline text-[10px] text-crt-dim ml-2">
            KEYS: A B X - + 0 R
          </span>
        </div>
      </div>
    </section>
  );
}

