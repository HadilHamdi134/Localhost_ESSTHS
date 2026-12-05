import { describe, expect, it } from 'vitest';
import {
  readBestScore,
  resetMemoryBestScoreForTest,
  writeBestScore,
} from './storage';

describe('best score storage', () => {
  it('survives a throwing localStorage with an in-memory fallback', () => {
    resetMemoryBestScoreForTest();
    const throwingStorage = {
      getItem: () => {
        throw new Error('QuotaExceededError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(readBestScore(throwingStorage)).toBeNull();
    expect(writeBestScore(8, throwingStorage)).toBe(false);
    expect(readBestScore(throwingStorage)).toBe(8);
  });
});
