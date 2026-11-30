import { MOOD_CONFIG, type MoodId } from '../lib/moods';
import type { Track } from '../types/track';

interface AudiusUser {
  name?: string;
  handle?: string;
}

interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  mood?: string | null;
  genre?: string | null;
  is_streamable?: boolean;
  user?: AudiusUser;
}

interface AudiusDiscoveryResponse {
  data?: string[];
}

interface AudiusTracksResponse {
  data?: AudiusTrack[];
}

interface MoodCacheEntry {
  tracks: Track[];
  expiresAt: number;
}

const AUDIUS_BOOTSTRAP_URL = 'https://api.audius.co';
const LOCAL_FALLBACK_MANIFEST = '/audio/manifest.json';
const REQUEST_TIMEOUT_MS = 8000;
const MOOD_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_RESULTS = 30;

const moodCache = new Map<MoodId, MoodCacheEntry>();

function getAppName(): string {
  return import.meta.env.VITE_AUDIUS_APP_NAME?.trim() || 'SIDE_B';
}

function getAuthHeaders(): HeadersInit {
  const apiKey = import.meta.env.VITE_AUDIUS_API_KEY?.trim();
  if (!apiKey) {
    return {};
  }
  return { Authorization: `Bearer ${apiKey}` };
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  externalSignal?: AbortSignal,
): Promise<Response> {
  if (externalSignal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

async function resolveDiscoveryHosts(signal?: AbortSignal): Promise<string[]> {
  try {
    const res = await fetchWithTimeout(AUDIUS_BOOTSTRAP_URL, undefined, signal);
    if (!res.ok) {
      return [AUDIUS_BOOTSTRAP_URL];
    }
    const json = (await res.json()) as AudiusDiscoveryResponse;
    if (Array.isArray(json.data) && json.data.length > 0) {
      return [...json.data.slice(0, 4), AUDIUS_BOOTSTRAP_URL];
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }
  return [AUDIUS_BOOTSTRAP_URL];
}

function mapAudiusTrack(item: AudiusTrack, host: string, appName: string): Track {
  const moodValue = item.mood?.trim() || item.genre?.trim() || '--';
  const artistName = item.user?.name?.trim() || item.user?.handle?.trim() || 'UNKNOWN';
  const streamUrl = `${host}/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=${encodeURIComponent(appName)}`;

  return {
    id: item.id,
    title: item.title || 'UNTITLED',
    artist: artistName,
    duration: Number.isFinite(item.duration) ? item.duration : 0,
    streamUrl,
    mood: moodValue.toUpperCase(),
  };
}

async function fetchAudiusEndpoint(
  buildPath: (appName: string) => string,
  signal?: AbortSignal,
): Promise<Track[]> {
  const appName = getAppName();
  const headers = getAuthHeaders();
  const hosts = await resolveDiscoveryHosts(signal);

  let lastError: unknown = new Error('No Audius discovery hosts responded');

  for (const host of hosts) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      const url = `${host}${buildPath(appName)}`;
      const res = await fetchWithTimeout(url, { headers }, signal);
      if (!res.ok) {
        lastError = new Error(`Audius HTTP ${res.status}`);
        continue;
      }

      const json = (await res.json()) as AudiusTracksResponse;
      if (!Array.isArray(json.data)) {
        lastError = new Error('Invalid Audius response shape');
        continue;
      }

      return json.data
        .filter((track) => track.is_streamable !== false && Boolean(track.id))
        .map((track) => mapAudiusTrack(track, host, appName));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err;
    }
  }

  throw lastError;
}

/**
 * Fallback loader: when the Audius API is unreachable or blocked while online,
 * load local royalty-free WAV tracks from /public/audio/manifest.json.
 * When the browser is offline, fail fast so the terminal error state is shown.
 */
async function fetchLocalFallbackTracks(signal?: AbortSignal): Promise<Track[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Offline');
  }

  const res = await fetchWithTimeout(LOCAL_FALLBACK_MANIFEST, undefined, signal);
  if (!res.ok) {
    throw new Error(`Fallback manifest HTTP ${res.status}`);
  }
  const data = (await res.json()) as Track[];
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Empty fallback manifest');
  }
  return data;
}

function deduplicateAndCap(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  const unique: Track[] = [];
  for (const track of tracks) {
    if (!seen.has(track.id)) {
      seen.add(track.id);
      unique.push(track);
      if (unique.length >= MAX_RESULTS) {
        break;
      }
    }
  }
  return unique;
}

export async function fetchTrendingTracks(signal?: AbortSignal): Promise<Track[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Offline');
  }

  try {
    const tracks = await fetchAudiusEndpoint(
      (appName) =>
        `/v1/tracks/trending?app_name=${encodeURIComponent(appName)}&limit=20`,
      signal,
    );
    if (tracks.length > 0) {
      return tracks;
    }
    throw new Error('Empty trending tracks');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return await fetchLocalFallbackTracks(signal);
  }
}

export async function fetchTracksByMood(
  mood: MoodId,
  signal?: AbortSignal,
): Promise<Track[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Offline');
  }

  const cached = moodCache.get(mood);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.tracks;
  }

  const genres = MOOD_CONFIG[mood].genres;

  try {
    const settled = await Promise.allSettled(
      genres.map((genre) =>
        fetchAudiusEndpoint(
          (appName) =>
            `/v1/tracks/trending?genre=${encodeURIComponent(genre)}&time=week&limit=20&app_name=${encodeURIComponent(appName)}`,
          signal,
        ),
      ),
    );

    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const merged: Track[] = [];
    for (const result of settled) {
      if (result.status === 'fulfilled') {
        merged.push(...result.value);
      }
    }

    const finalTracks = deduplicateAndCap(merged);
    if (finalTracks.length > 0) {
      moodCache.set(mood, {
        tracks: finalTracks,
        expiresAt: Date.now() + MOOD_CACHE_TTL_MS,
      });
      return finalTracks;
    }

    throw new Error('No mood tracks returned');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const local = await fetchLocalFallbackTracks(signal);
    const filtered = local.filter(
      (track) => track.mood.toLowerCase() === mood,
    );
    return filtered.length > 0 ? filtered : local;
  }
}

export async function searchTracks(
  query: string,
  signal?: AbortSignal,
): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return fetchTrendingTracks(signal);
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Offline');
  }

  try {
    const tracks = await fetchAudiusEndpoint(
      (appName) =>
        `/v1/tracks/search?query=${encodeURIComponent(trimmed)}&limit=${MAX_RESULTS}&app_name=${encodeURIComponent(appName)}`,
      signal,
    );
    return deduplicateAndCap(tracks);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const local = await fetchLocalFallbackTracks(signal);
    const needle = trimmed.toLowerCase();
    return local.filter(
      (t) =>
        t.title.toLowerCase().includes(needle) ||
        t.artist.toLowerCase().includes(needle) ||
        t.mood.toLowerCase().includes(needle),
    );
  }
}
