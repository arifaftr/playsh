export type MoodId = 'chill' | 'focus' | 'sad' | 'hype';

export const MOOD_IDS: readonly MoodId[] = ['chill', 'focus', 'sad', 'hype'];

export interface MoodConfig {
  id: MoodId;
  label: string;
  genres: readonly string[];
  keywords: readonly string[];
  description: string;
}

export const MOOD_CONFIG: Record<MoodId, MoodConfig> = {
  chill: {
    id: 'chill',
    label: 'CHILL',
    genres: ['Lo-Fi', 'Ambient'],
    keywords: [
      'chill',
      'lofi',
      'lo-fi',
      'relax',
      'calm',
      'ambient',
      'mellow',
      'sleep',
      'santai',
      'rebahan',
      'tenang',
      'tidur',
      'ngopi',
      'adem',
    ],
    description: 'LOW BPM / AMBIENT / LOFI',
  },
  focus: {
    id: 'focus',
    label: 'FOCUS',
    genres: ['Classical', 'Ambient'],
    keywords: [
      'focus',
      'study',
      'work',
      'coding',
      'code',
      'deep',
      'instrumental',
      'read',
      'fokus',
      'belajar',
      'lembur',
      'capek',
      'kerja',
      'ngoding',
      'tugas',
      'skripsi',
      'baca',
    ],
    description: 'INSTRUMENTAL / DEEP WORK / CLASSICAL',
  },
  sad: {
    id: 'sad',
    label: 'SAD',
    genres: ['R&B', 'Folk'],
    keywords: [
      'sad',
      'melanchol',
      'lonely',
      'heartbreak',
      'cry',
      'rain',
      'blue',
      'sorrow',
      'sedih',
      'galau',
      'patah',
      'nangis',
      'hujan',
      'sepi',
      'kecewa',
      'rindu',
    ],
    description: 'MELANCHOLIC / ACOUSTIC / LATE NIGHT',
  },
  hype: {
    id: 'hype',
    label: 'HYPE',
    genres: ['Electronic', 'Hip-Hop/Rap'],
    keywords: [
      'hype',
      'workout',
      'gym',
      'party',
      'energy',
      'energetic',
      'pump',
      'run',
      'dance',
      'semangat',
      'olahraga',
      'lari',
      'pesta',
      'gas',
      'kencang',
    ],
    description: 'HIGH ENERGY / ELECTRONIC / HIP-HOP',
  },
};

