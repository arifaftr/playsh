import { getAudioElement } from './audio';

export interface AudioGraph {
  context: AudioContext;
  source: MediaElementAudioSourceNode;
  analyser: AnalyserNode;
}

const GRAPH_CACHE_KEY = '__side_b_audio_graph_cache__';

type GraphCache = WeakMap<HTMLAudioElement, AudioGraph>;

function getGraphCache(): GraphCache {
  const globalObj = globalThis as Record<string, unknown>;
  const existing = globalObj[GRAPH_CACHE_KEY];
  if (existing instanceof WeakMap) {
    return existing as GraphCache;
  }
  const created: GraphCache = new WeakMap();
  globalObj[GRAPH_CACHE_KEY] = created;
  return created;
}

/**
 * Lazily creates and caches the Web Audio graph:
 * MediaElementSource(getAudioElement()) -> AnalyserNode -> AudioContext.destination.
 *
 * Uses a global WeakMap keyed by the singleton HTMLAudioElement so
 * createMediaElementSource() is never called twice on the same element
 * across React StrictMode double-mounts or Vite HMR reloads.
 */
export function ensureAudioGraph(): AudioGraph {
  const audio = getAudioElement();
  const cache = getGraphCache();
  const cached = cache.get(audio);

  if (cached) {
    if (cached.context.state === 'suspended') {
      void cached.context.resume();
    }
    return cached;
  }

  const AudioCtx = window.AudioContext;
  const context = new AudioCtx();
  const source = context.createMediaElementSource(audio);
  const analyser = context.createAnalyser();

  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.8;

  source.connect(analyser);
  analyser.connect(context.destination);

  const graph: AudioGraph = { context, source, analyser };
  cache.set(audio, graph);

  if (context.state === 'suspended') {
    void context.resume();
  }

  return graph;
}

export function getAnalyser(): AnalyserNode | null {
  const audio = getAudioElement();
  const cached = getGraphCache().get(audio);
  return cached ? cached.analyser : null;
}

