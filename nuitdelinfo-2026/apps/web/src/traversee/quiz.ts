import type { Exhibit, Room, RoomId } from '@app/shared';
import type { Lang } from './engine';

export const TODAY_YEAR = 2026;

export type QuestionType = 'year' | 'room' | 'era';
export type EraChoice = 'past' | 'future';

export interface QuizQuestion {
  id: string;
  exhibitId: string;
  type: QuestionType;
  choices: string[];
  correctChoice: string;
}

/** Deterministic PRNG (Mulberry32) for seeded quiz generation. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function buildYearChoices(
  exhibit: Exhibit,
  exhibits: readonly Exhibit[],
  rng: () => number,
): string[] {
  const correct = exhibit.year;
  const otherYears = Array.from(
    new Set(
      exhibits
        .map((item) => item.year)
        .filter((year) => Number.isFinite(year) && year !== correct),
    ),
  );
  const picked = shuffleWithRng(otherYears, rng).slice(0, 3);
  const used = new Set<number>([correct, ...picked]);

  let step = 4;
  while (picked.length < 3) {
    for (const candidate of [correct - step, correct + step]) {
      if (picked.length >= 3) break;
      if (!used.has(candidate)) {
        used.add(candidate);
        picked.push(candidate);
      }
    }
    step += 4;
  }

  return shuffleWithRng([correct, ...picked].map(String), rng);
}

function buildRoomChoices(
  exhibit: Exhibit,
  rooms: readonly Room[],
  rng: () => number,
): string[] {
  const otherRooms = rooms
    .map((room) => room.id)
    .filter((id) => id !== exhibit.room);
  const picked = shuffleWithRng(otherRooms, rng).slice(0, 3);
  return shuffleWithRng([exhibit.room, ...picked], rng);
}

function buildEraChoices(rng: () => number): string[] {
  return shuffleWithRng<EraChoice>(['past', 'future'], rng);
}

/** Extract the first sentence of an exhibit's text for quiz feedback. */
export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.+?[.!?](?:\s|$)/);
  return match ? match[0].trim() : trimmed;
}

export function generateQuiz(
  exhibits: readonly Exhibit[],
  rooms: readonly Room[],
  lang: Lang,
  seed: number,
): QuizQuestion[] {
  const roomIds = new Set<RoomId>(rooms.map((room) => room.id));
  const eligible = exhibits.filter(
    (exhibit) =>
      exhibit.title[lang].trim().length > 0 &&
      Number.isFinite(exhibit.year) &&
      roomIds.has(exhibit.room),
  );

  if (eligible.length === 0) {
    return [];
  }

  const targetCount = eligible.length >= 5 ? 10 : eligible.length * 2;
  const rng = createRng(seed);

  const types: readonly QuestionType[] =
    rooms.length >= 2 ? ['year', 'room', 'era'] : ['year', 'era'];

  const candidates: Array<{ exhibit: Exhibit; type: QuestionType }> = [];
  for (const exhibit of eligible) {
    for (const type of types) {
      candidates.push({ exhibit, type });
    }
  }

  const shuffledCandidates = shuffleWithRng(candidates, rng);
  const usageCount = new Map<string, number>();
  const questions: QuizQuestion[] = [];

  for (const { exhibit, type } of shuffledCandidates) {
    if (questions.length >= targetCount) break;
    const count = usageCount.get(exhibit.id) ?? 0;
    if (count >= 2) continue;
    usageCount.set(exhibit.id, count + 1);

    if (type === 'year') {
      questions.push({
        id: `${exhibit.id}-year`,
        exhibitId: exhibit.id,
        type,
        choices: buildYearChoices(exhibit, eligible, rng),
        correctChoice: String(exhibit.year),
      });
    } else if (type === 'room') {
      questions.push({
        id: `${exhibit.id}-room`,
        exhibitId: exhibit.id,
        type,
        choices: buildRoomChoices(exhibit, rooms, rng),
        correctChoice: exhibit.room,
      });
    } else {
      const era: EraChoice = exhibit.year > TODAY_YEAR ? 'future' : 'past';
      questions.push({
        id: `${exhibit.id}-era`,
        exhibitId: exhibit.id,
        type,
        choices: buildEraChoices(rng),
        correctChoice: era,
      });
    }
  }

  return questions;
}
