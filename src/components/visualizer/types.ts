export type VisualizerMode = 'SCOPE' | 'BARS' | 'ASCII';

export const VISUALIZER_MODES: readonly VisualizerMode[] = [
  'SCOPE',
  'BARS',
  'ASCII',
];

export interface VisualizerTheme {
  bg: string;
  green: string;
  dim: string;
  amber: string;
}
