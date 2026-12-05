import { describe, expect, it } from 'vitest';
import { MemoryDecisionStore, type NewDecision } from './store.js';

const decision = (reason: string, exhibitId = 'regard-webb'): NewDecision => ({
  exhibitId,
  scenario: 'doublon',
  choice: 'accept',
  reason,
  initial: { sentence: '3 sources citées → Documenté', level: 'documented' },
  corrected: { sentence: '2 sites distincts → Documenté', level: 'documented' },
});

const fixed = (capacity?: number): MemoryDecisionStore => {
  let n = 0;
  return new MemoryDecisionStore({
    ...(capacity === undefined ? {} : { capacity }),
    now: () => new Date('2026-12-04T01:12:00.000Z'),
    newId: () => `id-${++n}`,
  });
};

describe('MemoryDecisionStore', () => {
  it('stamps each decision with the injected id and clock', () => {
    const store = fixed();
    expect(store.add(decision('une raison assez longue'))).toMatchObject({
      id: 'id-1',
      at: '2026-12-04T01:12:00.000Z',
      exhibitId: 'regard-webb',
    });
  });

  it('lists newest first, for one exhibit, within the limit', () => {
    const store = fixed();
    store.add(decision('première raison ici'));
    store.add(decision('autre œuvre ici', 'autre'));
    store.add(decision('deuxième raison ici'));
    expect(store.list('regard-webb', 10).map((d) => d.reason)).toEqual(['deuxième raison ici', 'première raison ici']);
    expect(store.list('regard-webb', 1)).toHaveLength(1);
    expect(store.list('inconnue', 10)).toEqual([]);
  });

  it('drops the oldest entry when full', () => {
    const store = fixed(3);
    for (const n of [1, 2, 3, 4]) store.add(decision(`raison numéro ${n}`));
    expect(store.list('regard-webb', 10).map((d) => d.reason)).toEqual([
      'raison numéro 4',
      'raison numéro 3',
      'raison numéro 2',
    ]);
  });

  it('has a default capacity of 500', () => {
    const store = new MemoryDecisionStore();
    for (let n = 0; n < 501; n++) store.add(decision(`raison numéro ${n}`));
    const all = store.list('regard-webb', 1000);
    expect(all).toHaveLength(500);
    expect(all.at(-1)?.reason).toBe('raison numéro 1');
  });

  it('returns copies, and can be reset', () => {
    const store = fixed();
    const added = store.add(decision('une raison assez longue'));
    added.reason = 'changée';
    store.list('regard-webb', 1)[0]!.reason = 'changée aussi';
    expect(store.list('regard-webb', 1)[0]?.reason).toBe('une raison assez longue');
    store.reset();
    expect(store.list('regard-webb', 10)).toEqual([]);
  });
});
