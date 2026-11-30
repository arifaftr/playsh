import { formatTime } from '../lib/format';
import { useBrowseStore } from '../store/browseStore';
import { usePlayerStore } from '../store/playerStore';

export function TrackList() {
  const browseResults = useBrowseStore((s) => s.browseResults);
  const browseStatus = useBrowseStore((s) => s.browseStatus);
  const query = useBrowseStore((s) => s.query);
  const source = useBrowseStore((s) => s.source);
  const retryBrowse = useBrowseStore((s) => s.retryBrowse);

  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const playingTrackId =
    currentIndex !== null ? (queue[currentIndex]?.id ?? null) : null;

  const trimmedQuery = query.trim();

  const statusAnnouncement =
    browseStatus === 'loading' || browseStatus === 'idle'
      ? 'Loading tracks'
      : browseStatus === 'error'
        ? 'Error loading tracks'
        : `${browseResults.length} tracks loaded from ${source}`;

  return (
    <section
      aria-label="Track list"
      className="flex-1 min-h-0 flex flex-col border border-crt-dim/70 overflow-hidden"
    >
      <div className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </div>

      <div className="shrink-0 flex items-center justify-between gap-2 px-2.5 py-1 border-b border-crt-dim/40 text-[11px] uppercase tracking-wider text-crt-dim">
        <span>
          RESULTS: {browseStatus === 'ready' ? browseResults.length : '--'} //
          SOURCE: {source.toUpperCase()}
        </span>
        {source === 'local' && browseStatus === 'ready' ? (
          <span className="text-crt-amber crt-glow-amber">
            FALLBACK: LOCAL SIGNAL
          </span>
        ) : null}
      </div>

      <div className="shrink-0 grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,0.9fr)_3.75rem] md:grid-cols-[3rem_minmax(0,1.4fr)_minmax(0,1fr)_5.5rem_4.25rem] gap-2 px-2.5 py-1.5 border-b border-crt-dim/70 text-[11px] sm:text-xs uppercase tracking-wider text-crt-dim">
        <span>#</span>
        <span>TITLE</span>
        <span>ARTIST</span>
        <span className="hidden md:block">MOOD</span>
        <span className="text-right">TIME</span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {browseStatus === 'loading' || browseStatus === 'idle' ? (
          <div className="flex items-center justify-center h-full text-xs sm:text-sm uppercase tracking-wider text-crt-green crt-glow gap-1.5">
            <span>LOADING SIGNAL...</span>
            <span aria-hidden="true" className="crt-cursor">
              █
            </span>
          </div>
        ) : browseStatus === 'error' ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-xs sm:text-sm uppercase tracking-wider">
            <div className="text-crt-amber crt-glow-amber">
              ERR: SIGNAL LOST
            </div>
            <button
              type="button"
              onClick={() => void retryBrowse()}
              className="px-2.5 py-1 text-crt-green crt-glow border border-crt-green/70 hover:bg-crt-green hover:text-crt-bg transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green"
            >
              [RETRY]
            </button>
          </div>
        ) : browseResults.length === 0 ? (
          <div className="flex items-center justify-center h-full px-3 text-center text-xs sm:text-sm uppercase tracking-wider text-crt-dim gap-1.5">
            <span>
              {trimmedQuery
                ? `NO TRACKS FOUND FOR: ${trimmedQuery}`
                : 'NO TRACKS LOADED'}
            </span>
            <span aria-hidden="true" className="crt-cursor">
              █
            </span>
          </div>
        ) : (
          <ul className="divide-y divide-crt-dim/25">
            {browseResults.map((track, idx) => {
              const indexLabel = String(idx + 1).padStart(2, '0');
              const isActive = playingTrackId === track.id;

              return (
                <li key={track.id}>
                  <button
                    type="button"
                    onClick={() => playTrack(track.id, browseResults)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`group w-full text-left grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,0.9fr)_3.75rem] md:grid-cols-[3rem_minmax(0,1.4fr)_minmax(0,1fr)_5.5rem_4.25rem] gap-2 items-center px-2.5 py-2 text-xs sm:text-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green ${
                      isActive
                        ? 'text-crt-amber crt-glow-amber hover:bg-crt-green hover:text-crt-bg hover:shadow-none'
                        : 'text-crt-green crt-glow hover:bg-crt-green hover:text-crt-bg'
                    }`}
                  >
                    <span
                      className={`flex items-center gap-1 tabular-nums ${
                        isActive
                          ? 'text-crt-amber group-hover:text-crt-bg'
                          : 'text-crt-dim group-hover:text-crt-bg'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={
                          isActive
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }
                      >
                        {isActive ? '▶' : '>'}
                      </span>
                      <span>{indexLabel}</span>
                    </span>
                    <span className="truncate font-medium">{track.title}</span>
                    <span
                      className={`truncate ${
                        isActive
                          ? 'text-crt-amber/90 group-hover:text-crt-bg'
                          : 'text-crt-dim group-hover:text-crt-bg'
                      }`}
                    >
                      {track.artist}
                    </span>
                    <span
                      className={`hidden md:block truncate uppercase text-xs ${
                        isActive
                          ? 'text-crt-amber/90 group-hover:text-crt-bg'
                          : 'text-crt-dim group-hover:text-crt-bg'
                      }`}
                    >
                      [{track.mood}]
                    </span>
                    <span
                      className={`text-right tabular-nums ${
                        isActive
                          ? 'text-crt-amber/90 group-hover:text-crt-bg'
                          : 'text-crt-dim group-hover:text-crt-bg'
                      }`}
                    >
                      {formatTime(track.duration)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
