import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { formatTime } from '../lib/format';
import { usePlayerStore } from '../store/playerStore';

function buildAsciiBar(
  ratio: number,
  length: number,
  filledChar: string,
  emptyChar: string,
): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * length);
  return filledChar.repeat(filled) + emptyChar.repeat(length - filled);
}

function renderProgressChars(
  ratio: number,
  length: number,
  duration: number,
  loopA: number | null,
  loopB: number | null,
): ReactNode {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filledCount = Math.round(clamped * length);

  const indexA =
    duration > 0 && loopA !== null
      ? Math.max(0, Math.min(length - 1, Math.round((loopA / duration) * (length - 1))))
      : -1;
  const indexB =
    duration > 0 && loopB !== null
      ? Math.max(0, Math.min(length - 1, Math.round((loopB / duration) * (length - 1))))
      : -1;

  if (indexA === -1 && indexB === -1) {
    return '█'.repeat(filledCount) + '░'.repeat(length - filledCount);
  }

  const nodes: ReactNode[] = [];
  for (let i = 0; i < length; i += 1) {
    if (i === indexA && i === indexB) {
      nodes.push(
        <span key={i} className="text-crt-amber crt-glow-amber">
          B
        </span>,
      );
    } else if (i === indexA) {
      nodes.push(
        <span key={i} className="text-crt-amber crt-glow-amber">
          A
        </span>,
      );
    } else if (i === indexB) {
      nodes.push(
        <span key={i} className="text-crt-amber crt-glow-amber">
          B
        </span>,
      );
    } else {
      const inLoopRange =
        indexA !== -1 && indexB !== -1 && i > indexA && i < indexB;
      const char = i < filledCount ? '█' : '░';
      nodes.push(
        inLoopRange ? (
          <span key={i} className="text-crt-amber/80">
            {char}
          </span>
        ) : (
          char
        ),
      );
    }
  }
  return nodes;
}

interface VolumeSliderProps {
  volume: number;
  onChange: (volume: number) => void;
  className?: string;
}

function VolumeSlider({ volume, onChange, className = '' }: VolumeSliderProps) {
  const percent = Math.round(volume * 100);
  const bar = buildAsciiBar(volume, 10, '▮', '▯');

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = (e.clientX - rect.left) / rect.width;
    onChange(ratio);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(volume + 0.1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(volume - 0.1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(1);
    }
  };

  return (
    <div className={`flex items-center gap-1.5 shrink-0 tabular-nums ${className}`}>
      <span className="text-crt-dim">VOL</span>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Volume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className="cursor-pointer select-none px-0.5 text-crt-green crt-glow focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
      >
        [{bar}]
      </div>
    </div>
  );
}

export function PlayerBar() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isLoading = usePlayerStore((s) => s.isLoading);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const loopA = usePlayerStore((s) => s.loopA);
  const loopB = usePlayerStore((s) => s.loopB);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);

  const currentTrack = currentIndex !== null ? queue[currentIndex] ?? null : null;
  const progressRatio = duration > 0 ? currentTime / duration : 0;

  const handleSeekClick = (e: MouseEvent<HTMLDivElement>) => {
    if (duration <= 0) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = (e.clientX - rect.left) / rect.width;
    seek(ratio * duration);
  };

  const handleSeekKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (duration <= 0) {
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      seek(currentTime + 5);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      seek(currentTime - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      seek(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      seek(duration);
    }
  };

  return (
    <footer className="shrink-0 border-t border-crt-dim/70 px-3 py-2 text-xs sm:text-sm uppercase tracking-wider">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center justify-between md:justify-start gap-3 min-w-0 md:flex-1">
          <div className="truncate crt-glow">
            <span>NOW PLAYING: </span>
            {currentTrack ? (
              <span className="text-crt-amber crt-glow-amber">
                {currentTrack.title} — {currentTrack.artist}
              </span>
            ) : (
              <span className="text-crt-dim">-- NO TRACK --</span>
            )}
            {isLoading && currentTrack ? (
              <span className="ml-2 text-crt-amber text-[11px]">
                BUFFERING...
              </span>
            ) : null}
          </div>
          <VolumeSlider
            volume={volume}
            onChange={setVolume}
            className="md:hidden"
          />
        </div>

        <div className="flex items-center justify-between md:justify-center gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous track"
              className="px-1 py-0.5 crt-glow hover:bg-crt-green hover:text-crt-bg transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
            >
              [|&lt;]
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="px-1 py-0.5 crt-glow hover:bg-crt-green hover:text-crt-bg transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
            >
              {isPlaying ? '[||]' : '[>]'}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="px-1 py-0.5 crt-glow hover:bg-crt-green hover:text-crt-bg transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
            >
              [&gt;|]
            </button>
          </div>

          <div className="flex items-center gap-1.5 tabular-nums text-crt-dim truncate">
            <span>{formatTime(currentTime)}</span>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Seek position"
              aria-valuemin={0}
              aria-valuemax={Math.floor(duration)}
              aria-valuenow={Math.floor(currentTime)}
              aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
              onClick={handleSeekClick}
              onKeyDown={handleSeekKeyDown}
              className="cursor-pointer select-none px-0.5 text-crt-green crt-glow focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
            >
              <span className="hidden sm:inline">
                [{renderProgressChars(progressRatio, 20, duration, loopA, loopB)}]
              </span>
              <span className="sm:hidden">
                [{renderProgressChars(progressRatio, 10, duration, loopA, loopB)}]
              </span>
            </div>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <VolumeSlider
          volume={volume}
          onChange={setVolume}
          className="hidden md:flex md:flex-1 md:justify-end"
        />
      </div>
    </footer>
  );
}
