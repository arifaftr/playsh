import { create } from 'zustand';
import { getAudioElement } from '../lib/audio';
import { ensureAudioGraph } from '../lib/audioGraph';
import type { Track } from '../types/track';

const VOLUME_STORAGE_KEY = 'side_b_volume';
const DEFAULT_VOLUME = 0.7;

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

export interface PlayerState {
  queue: Track[];
  currentIndex: number | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  error: string | null;

  playTrack: (id: string, snapshot?: Track[]) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;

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
    });
  },

  seek: (seconds) => {
    const { duration } = get();
    const maxDuration = duration > 0 ? duration : 0;
    const clamped = Math.max(0, Math.min(seconds, maxDuration));
    const audio = getAudioElement();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = Math.min(clamped, audio.duration);
    } else if (audio.readyState > 0) {
      audio.currentTime = clamped;
    }
    set({ currentTime: clamped });
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    saveVolume(clamped);
    set({ volume: clamped });
  },

  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
