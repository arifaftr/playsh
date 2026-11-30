import { create } from 'zustand';
import { inferMood } from '../lib/inferMood';
import { MOOD_IDS, type MoodId } from '../lib/moods';
import {
  fetchTracksByMood,
  fetchTrendingTracks,
  searchTracks,
} from '../services/tracks';
import type { Track } from '../types/track';

export type BrowseStatus = 'idle' | 'loading' | 'ready' | 'error';
export type TrackSource = 'audius' | 'local';

const MOOD_STORAGE_KEY = 'side_b_active_mood';

function loadSavedMood(): MoodId | null {
  try {
    const raw = window.localStorage.getItem(MOOD_STORAGE_KEY);
    if (raw && (MOOD_IDS as readonly string[]).includes(raw)) {
      return raw as MoodId;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function saveMood(mood: MoodId | null): void {
  try {
    if (mood === null) {
      window.localStorage.removeItem(MOOD_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MOOD_STORAGE_KEY, mood);
    }
  } catch {
    // Ignore storage errors
  }
}

function detectSource(tracks: Track[]): TrackSource {
  if (tracks.length > 0 && tracks.every((t) => t.id.startsWith('local-'))) {
    return 'local';
  }
  return 'audius';
}

let activeController: AbortController | null = null;
let activeRequestId = 0;

function beginRequest(): { requestId: number; signal: AbortSignal } {
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();
  activeRequestId += 1;
  return {
    requestId: activeRequestId,
    signal: activeController.signal,
  };
}

function isStaleRequest(requestId: number, signal: AbortSignal): boolean {
  return requestId !== activeRequestId || signal.aborted;
}

export interface BrowseState {
  browseResults: Track[];
  activeMood: MoodId | null;
  query: string;
  detectedMood: MoodId | null;
  browseStatus: BrowseStatus;
  browseError: string | null;
  source: TrackSource;

  initBrowse: () => Promise<void>;
  selectMood: (mood: MoodId | null) => Promise<void>;
  setQuery: (query: string) => void;
  executeSearch: (query: string) => Promise<void>;
  clearSearch: () => Promise<void>;
  retryBrowse: () => Promise<void>;
}

export const useBrowseStore = create<BrowseState>((set, get) => {
  const runFetch = async (
    loader: (signal: AbortSignal) => Promise<Track[]>,
  ): Promise<void> => {
    const { requestId, signal } = beginRequest();
    set({ browseStatus: 'loading', browseError: null });

    try {
      const tracks = await loader(signal);
      if (isStaleRequest(requestId, signal)) {
        return;
      }
      set({
        browseResults: tracks,
        browseStatus: 'ready',
        browseError: null,
        source: detectSource(tracks),
      });
    } catch (err) {
      if (isStaleRequest(requestId, signal)) {
        return;
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message = err instanceof Error ? err.message : 'SIGNAL LOST';
      set({
        browseStatus: 'error',
        browseError: message,
      });
    }
  };

  return {
    browseResults: [],
    activeMood: loadSavedMood(),
    query: '',
    detectedMood: null,
    browseStatus: 'idle',
    browseError: null,
    source: 'audius',

    initBrowse: async () => {
      const mood = get().activeMood;
      if (mood) {
        await runFetch((signal) => fetchTracksByMood(mood, signal));
      } else {
        await runFetch((signal) => fetchTrendingTracks(signal));
      }
    },

    selectMood: async (mood) => {
      saveMood(mood);
      set({ activeMood: mood, query: '', detectedMood: null });
      if (mood) {
        await runFetch((signal) => fetchTracksByMood(mood, signal));
      } else {
        await runFetch((signal) => fetchTrendingTracks(signal));
      }
    },

    setQuery: (query) => set({ query }),

    executeSearch: async (rawQuery) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        const mood = get().activeMood;
        set({ detectedMood: null });
        if (mood) {
          await runFetch((signal) => fetchTracksByMood(mood, signal));
        } else {
          await runFetch((signal) => fetchTrendingTracks(signal));
        }
        return;
      }

      const inferred = inferMood(trimmed);
      if (inferred) {
        saveMood(inferred);
        set({ detectedMood: inferred, activeMood: inferred });
        await runFetch((signal) => fetchTracksByMood(inferred, signal));
      } else {
        saveMood(null);
        set({ detectedMood: null, activeMood: null });
        await runFetch((signal) => searchTracks(trimmed, signal));
      }
    },

    clearSearch: async () => {
      const mood = get().activeMood;
      set({ query: '', detectedMood: null });
      if (mood) {
        await runFetch((signal) => fetchTracksByMood(mood, signal));
      } else {
        await runFetch((signal) => fetchTrendingTracks(signal));
      }
    },

    retryBrowse: async () => {
      const { query, activeMood } = get();
      if (query.trim()) {
        await get().executeSearch(query);
      } else if (activeMood) {
        await runFetch((signal) => fetchTracksByMood(activeMood, signal));
      } else {
        await runFetch((signal) => fetchTrendingTracks(signal));
      }
    },
  };
});

