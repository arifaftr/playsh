import { useEffect, useRef } from 'react';
import { getAudioElement } from '../lib/audio';
import { ensureAudioGraph } from '../lib/audioGraph';
import { usePlayerStore } from '../store/playerStore';

interface PitchPreservingAudio extends HTMLAudioElement {
  webkitPreservesPitch?: boolean;
  mozPreservesPitch?: boolean;
}

function applyPlaybackRate(audio: HTMLAudioElement, rate: number): void {
  const pitchAudio = audio as PitchPreservingAudio;
  pitchAudio.preservesPitch = true;
  pitchAudio.webkitPreservesPitch = true;
  pitchAudio.mozPreservesPitch = true;
  audio.playbackRate = rate;
}

export function useAudioEngine(): void {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const playbackRate = usePlayerStore((s) => s.playbackRate);

  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setIsLoading = usePlayerStore((s) => s.setIsLoading);
  const setError = usePlayerStore((s) => s.setError);
  const next = usePlayerStore((s) => s.next);

  const currentTrack = currentIndex !== null ? queue[currentIndex] ?? null : null;
  const loadedUrlRef = useRef<string | null>(null);
  const playbackRateRef = useRef<number>(playbackRate);

  useEffect(() => {
    const audio = getAudioElement();

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      applyPlaybackRate(audio, playbackRateRef.current);
      setIsLoading(false);
    };

    const handleEnded = () => {
      next();
    };

    const handleWaiting = () => {
      setIsLoading(true);
    };

    const handlePlaying = () => {
      applyPlaybackRate(audio, playbackRateRef.current);
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
    };

    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setError('AUDIO STREAM ERROR');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('error', handleError);
    };
  }, [setCurrentTime, setDuration, setIsPlaying, setIsLoading, setError, next]);

  useEffect(() => {
    const audio = getAudioElement();
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
    const audio = getAudioElement();
    applyPlaybackRate(audio, playbackRate);
  }, [playbackRate]);

  useEffect(() => {
    const audio = getAudioElement();

    if (!currentTrack) {
      if (loadedUrlRef.current !== null) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        loadedUrlRef.current = null;
      }
      return;
    }

    if (loadedUrlRef.current !== currentTrack.streamUrl) {
      loadedUrlRef.current = currentTrack.streamUrl;
      audio.src = currentTrack.streamUrl;
      audio.load();
      applyPlaybackRate(audio, playbackRateRef.current);
    }

    if (isPlaying) {
      const { context } = ensureAudioGraph();
      if (context.state === 'suspended') {
        void context.resume();
      }
      applyPlaybackRate(audio, playbackRateRef.current);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
        });
      }
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, setIsPlaying, setIsLoading]);
}
