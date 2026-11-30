import { create } from 'zustand';
import { getAudioElement } from '../lib/audio';
import { ensureAudioGraph } from '../lib/audioGraph';
import { clamp } from '../lib/format';
import type { Track } from '../types/track';

const VOLUME_STORAGE_KEY = 'playsh_volume';
const DEFAULT_VOLUME = 0.7;
const MIN_LOOP_DURATION = 0.5;
const MIN_TEMPO = 0.5;
const MAX_TEMPO = 1.5;

function loadSavedVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_VOLUME;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_VOLUME;
}

function saveVolume(volume: number): void {
  try {
    window.localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
  } catch {
    // Ignore storage errors
  }
}

function normalizeRate(rate: number): number {
  const clamped = clamp(rate, MIN_TEMPO, MAX_TEMPO);
  return Math.round(clamped * 20) / 20;
}

const CLEARED_LOOP = {
  loopA: null,
  loopB: null,
  loopActive: false,
  loopError: null,
} as const;

export interface PlayerState {
  queue: Track[];
  currentIndex: number | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  error: string | null;

  loopA: number | null;
  loopB: number | null;
  loopActive: boolean;
  loopError: string | null;
  playbackRate: number;

  playTrack: (id: string, snapshot?: Track[]) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;

  setLoopA: () => void;
  setLoopB: () => void;
  clearLoop: () => void;
  setLoopError: (error: string | null) => void;
  setPlaybackRate: (rate: number) => void;
  resetPlaybackRate: () => void;
  rewind: (seconds?: number) => void;

  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  queue: [],
  currentIndex: null,
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: 0,
  volume: loadSavedVolume(),
  error: null,

  loopA: null,
  loopB: null,
  loopActive: false,
  loopError: null,
  playbackRate: 1,

  playTrack: (id, snapshot) => {
    ensureAudioGraph();
    const { queue, currentIndex } = get();
    const nextQueue = snapshot ?? queue;
    const targetIndex = nextQueue.findIndex((t) => t.id === id);
    if (targetIndex === -1) {
      return;
    }

    const currentTrack =
      currentIndex !== null ? queue[currentIndex] ?? null : null;
    if (currentTrack && currentTrack.id === id) {
      set({
        queue: nextQueue,
        currentIndex: targetIndex,
        isPlaying: true,
        error: null,
      });
      return;
    }

    const track = nextQueue[targetIndex];
    set({
      queue: nextQueue,
      currentIndex: targetIndex,
      isPlaying: true,
      isLoading: true,
      currentTime: 0,
      duration: track.duration,
      error: null,
      ...CLEARED_LOOP,
    });
  },

  togglePlay: () => {
    ensureAudioGraph();
    const { queue, currentIndex, isPlaying } = get();
    if (queue.length === 0) {
      return;
    }

    if (currentIndex === null) {
      const firstTrack = queue[0];
      set({
        currentIndex: 0,
        isPlaying: true,
        isLoading: true,
        currentTime: 0,
        duration: firstTrack.duration,
        error: null,
        ...CLEARED_LOOP,
      });
      return;
    }

    set({ isPlaying: !isPlaying, error: null });
  },

  next: () => {
    const { queue, currentIndex } = get();
    if (queue.length === 0) {
      return;
    }
    const nextIndex =
      currentIndex === null ? 0 : (currentIndex + 1) % queue.length;
    const nextTrack = queue[nextIndex];
    set({
      currentIndex: nextIndex,
      isPlaying: true,
      isLoading: true,
      currentTime: 0,
      duration: nextTrack.duration,
      error: null,
      ...CLEARED_LOOP,
    });
  },

  prev: () => {
    const { queue, currentIndex, currentTime, seek } = get();
    if (queue.length === 0) {
      return;
    }

    if (currentIndex === null) {
      const firstTrack = queue[0];
      set({
        currentIndex: 0,
        isPlaying: true,
        isLoading: true,
        currentTime: 0,
        duration: firstTrack.duration,
        error: null,
        ...CLEARED_LOOP,
      });
      return;
    }

    if (currentTime > 3) {
      seek(0);
      return;
    }

    const prevIndex = (currentIndex - 1 + queue.length) % queue.length;
    const prevTrack = queue[prevIndex];
    set({
      currentIndex: prevIndex,
      isPlaying: true,
      isLoading: true,
      currentTime: 0,
      duration: prevTrack.duration,
      error: null,
      ...CLEARED_LOOP,
    });
  },

  seek: (seconds) => {
    const { duration } = get();
    const maxDuration = duration > 0 ? duration : 0;
    const clamped = clamp(seconds, 0, maxDuration);
    const audio = getAudioElement();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = clamp(clamped, 0, audio.duration);
    } else if (audio.readyState > 0) {
      audio.currentTime = clamped;
    }
    set({ currentTime: clamped });
  },

  setVolume: (volume) => {
    const clamped = clamp(volume, 0, 1);
    saveVolume(clamped);
    set({ volume: clamped });
  },

  setLoopA: () => {
    const { currentIndex, currentTime, duration, loopB } = get();
    if (currentIndex === null) {
      return;
    }
    const maxDuration = duration > 0 ? duration : currentTime;
    const point = clamp(currentTime, 0, maxDuration);

    if (loopB === null) {
      set({ loopA: point, loopActive: false, loopError: null });
      return;
    }

    if (Math.abs(loopB - point) < MIN_LOOP_DURATION) {
      set({ loopError: 'LOOP: MIN 0.5S' });
      return;
    }

    if (point >= loopB) {
      set({
        loopA: loopB,
        loopB: point,
        loopActive: true,
        loopError: null,
      });
      return;
    }

    set({ loopA: point, loopActive: true, loopError: null });
  },

  setLoopB: () => {
    const { currentIndex, currentTime, duration, loopA } = get();
    if (currentIndex === null) {
      return;
    }
    const maxDuration = duration > 0 ? duration : currentTime;
    const point = clamp(currentTime, 0, maxDuration);

    if (loopA === null) {
      set({ loopB: point, loopActive: false, loopError: null });
      return;
    }

    if (Math.abs(point - loopA) < MIN_LOOP_DURATION) {
      set({ loopError: 'LOOP: MIN 0.5S' });
      return;
    }

    if (point <= loopA) {
      set({
        loopA: point,
        loopB: loopA,
        loopActive: true,
        loopError: null,
      });
      return;
    }

    set({ loopB: point, loopActive: true, loopError: null });
  },

  clearLoop: () => set({ ...CLEARED_LOOP }),

  setLoopError: (loopError) => set({ loopError }),

  setPlaybackRate: (rate) => set({ playbackRate: normalizeRate(rate) }),

  resetPlaybackRate: () => set({ playbackRate: 1 }),

  rewind: (seconds = 5) => {
    const { currentIndex, currentTime, seek } = get();
    if (currentIndex === null) {
      return;
    }
    const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 5;
    seek(Math.max(0, currentTime - safeSeconds));
  },

  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
