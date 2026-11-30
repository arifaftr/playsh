import { MOOD_CONFIG, MOOD_IDS, type MoodId } from './moods';

/**
 * Pure keyword-based mood inference supporting Indonesian and English terms.
 * Matches whole words or stem prefixes (case-insensitive) and returns the
 * highest-scoring MoodId, or null if no mood keywords match.
 */
export function inferMood(text: string): MoodId | null {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim();

  if (!normalized) {
    return null;
  }

  const tokens = normalized.split(/\s+/);
  let bestMood: MoodId | null = null;
  let bestScore = 0;

  for (const moodId of MOOD_IDS) {
    const keywords = MOOD_CONFIG[moodId].keywords;
    let score = 0;

    for (const token of tokens) {
      for (const kw of keywords) {
        if (token === kw || (kw.length >= 4 && token.startsWith(kw))) {
          score += 1;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMood = moodId;
    }
  }

  return bestMood;
}

