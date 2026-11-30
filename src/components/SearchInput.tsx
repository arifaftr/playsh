import { useEffect, useRef, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { MOOD_CONFIG } from '../lib/moods';
import { useBrowseStore } from '../store/browseStore';

interface SearchInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
}

const DEBOUNCE_MS = 400;

export function SearchInput({ inputRef }: SearchInputProps) {
  const query = useBrowseStore((s) => s.query);
  const detectedMood = useBrowseStore((s) => s.detectedMood);
  const setQuery = useBrowseStore((s) => s.setQuery);
  const executeSearch = useBrowseStore((s) => s.executeSearch);
  const clearSearch = useBrowseStore((s) => s.clearSearch);

  const debounceRef = useRef<number | null>(null);

  const cancelDebounce = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  };

  useEffect(() => {
    return () => cancelDebounce();
  }, []);

  // Global "/" shortcut focuses the search input
  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (
        e.key !== '/' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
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
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [inputRef]);

  const handleChange = (value: string) => {
    setQuery(value);
    cancelDebounce();
    debounceRef.current = window.setTimeout(() => {
      void executeSearch(value);
    }, DEBOUNCE_MS);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    cancelDebounce();
    void executeSearch(query);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelDebounce();
      void clearSearch();
    }
  };

  const handleClear = () => {
    cancelDebounce();
    void clearSearch();
    inputRef.current?.focus();
  };

  return (
    <div className="shrink-0 flex flex-col gap-1">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border border-crt-dim/70 bg-crt-bg px-2.5 py-1.5 text-xs sm:text-sm focus-within:border-crt-green"
      >
        <span aria-hidden="true" className="text-crt-green crt-glow shrink-0">
          &gt; _
        </span>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Search tracks by mood or keyword"
          placeholder="type a mood or keyword..."
          className="w-full min-w-0 bg-transparent text-crt-green placeholder:text-crt-dim/70 caret-crt-green focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="shrink-0 px-1 text-[11px] uppercase text-crt-dim hover:bg-crt-green hover:text-crt-bg transition-colors cursor-pointer"
          >
            [CLR]
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="hidden sm:inline shrink-0 text-[11px] text-crt-dim"
          >
            [/]
          </span>
        )}
      </form>

      {detectedMood ? (
        <div className="text-[11px] uppercase tracking-wider text-crt-amber crt-glow-amber">
          DETECTED MOOD: {MOOD_CONFIG[detectedMood].label}
        </div>
      ) : null}
    </div>
  );
}

