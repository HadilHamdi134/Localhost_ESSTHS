export const BEST_SCORE_KEY = 'traversee.bestScore';

let memoryBestScore: number | null = null;

function getLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readBestScore(
  storage: Pick<Storage, 'getItem'> | null = getLocalStorage(),
): number | null {
  if (!storage) return memoryBestScore;
  try {
    const raw = storage.getItem(BEST_SCORE_KEY);
    if (raw === null) return memoryBestScore;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : memoryBestScore;
  } catch {
    return memoryBestScore;
  }
}

export function writeBestScore(
  score: number,
  storage: Pick<Storage, 'setItem'> | null = getLocalStorage(),
): boolean {
  memoryBestScore = score;
  if (!storage) return false;
  try {
    storage.setItem(BEST_SCORE_KEY, String(score));
    return true;
  } catch {
    return false;
  }
}

export function resetMemoryBestScoreForTest(): void {
  memoryBestScore = null;
}
