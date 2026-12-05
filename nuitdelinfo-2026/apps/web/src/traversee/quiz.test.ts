import { describe, expect, it } from 'vitest';
import { mockExhibits, mockRooms } from '../data/mockExhibits';
import { firstSentence, generateQuiz } from './quiz';

describe('generateQuiz', () => {
  it('generates 10 questions with each exhibit used at most twice on mockExhibits', () => {
    const questions = generateQuiz(mockExhibits, mockRooms, 'fr', 42);
    expect(questions).toHaveLength(10);

    const counts = new Map<string, number>();
    const ids = new Set<string>();
    for (const q of questions) {
      counts.set(q.exhibitId, (counts.get(q.exhibitId) ?? 0) + 1);
      ids.add(q.id);
      expect(q.choices).toContain(q.correctChoice);
      expect(new Set(q.choices).size).toBe(q.choices.length);
      if (q.type === 'era') {
        expect(q.choices).toHaveLength(2);
      } else {
        expect(q.choices).toHaveLength(4);
      }
    }

    expect(ids.size).toBe(10);
    for (const count of counts.values()) {
      expect(count).toBeLessThanOrEqual(2);
    }
  });

  it('generates 2 * N questions when fewer than 5 eligible exhibits exist', () => {
    const three = mockExhibits.slice(0, 3);
    const questions = generateQuiz(three, mockRooms, 'fr', 7);
    expect(questions).toHaveLength(6);
  });

  it('returns empty array when no eligible exhibits exist', () => {
    expect(generateQuiz([], mockRooms, 'fr', 1)).toEqual([]);
  });

  it('is deterministic for a given seed and works in both languages', () => {
    const fr1 = generateQuiz(mockExhibits, mockRooms, 'fr', 123);
    const fr2 = generateQuiz(mockExhibits, mockRooms, 'fr', 123);
    const en1 = generateQuiz(mockExhibits, mockRooms, 'en', 123);

    expect(fr1).toEqual(fr2);
    expect(en1).toEqual(fr1);
  });

  it('fills distinct year choices when fewer than 4 distinct exhibit years exist', () => {
    const sameYear = mockExhibits.slice(0, 2).map((e) => ({ ...e, year: 2026 }));
    const questions = generateQuiz(sameYear, mockRooms, 'fr', 99);
    const yearQuestions = questions.filter((q) => q.type === 'year');
    for (const q of yearQuestions) {
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.choices).toContain('2026');
    }
  });

  it('extracts the first sentence for feedback', () => {
    expect(firstSentence('Première phrase. Deuxième phrase.')).toBe(
      'Première phrase.',
    );
  });
});
