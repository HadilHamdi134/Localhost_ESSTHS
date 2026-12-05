import { describe, expect, it } from 'vitest';
import { evaluate } from './rules.js';
import { extract } from './extract.js';
import {
  createClaim,
  EXCERPT_MAX,
  excerptOf,
  hashText,
  MemoryClaimStore,
} from './registre.js';

const TEXT =
  'Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone lors de la ' +
  'Macworld à San Francisco, avec deux sources.';

function claim(text: string, at = new Date('2026-12-03T10:00:00.000Z')) {
  return createClaim({
    id: 'identifiant',
    at,
    text,
    verdict: evaluate(extract(text)),
    channel: 'web',
  });
}

describe('excerptOf', () => {
  it('masks emails before cutting the excerpt', () => {
    const excerpt = excerptOf(
      'Écrivez à jean.dupont@example.fr pour vérifier ce souvenir.',
    );
    expect(excerpt).toContain('[e-mail masqué]');
    expect(excerpt).not.toContain('jean.dupont@example.fr');
  });

  it('masks phone numbers before cutting the excerpt', () => {
    const excerpt = excerptOf('Appelez le +33 6 12 34 56 78 pour confirmer.');
    expect(excerpt).toContain('[téléphone masqué]');
    expect(excerpt).not.toContain('6 12 34 56 78');
  });

  it('cuts the excerpt to 120 characters', () => {
    expect(EXCERPT_MAX).toBe(120);
    expect(excerptOf('a'.repeat(300))).toHaveLength(EXCERPT_MAX);
    expect(excerptOf(TEXT)).toBe(TEXT);
  });
});

describe('hashText', () => {
  it('ignores case, accents and spacing', () => {
    expect(hashText('En 2041, on a inventé un écran.')).toBe(
      hashText('  en 2041,   ON A INVENTE un ecran. '),
    );
  });

  it('ignores curly apostrophes', () => {
    expect(hashText("l’IA arrive")).toBe(hashText("l'IA arrive"));
  });

  it('differs for different texts', () => {
    expect(hashText(TEXT)).not.toBe(hashText(`${TEXT} Encore.`));
  });
});

describe('createClaim', () => {
  it('keeps the verdict and never the full text', () => {
    const verdict = evaluate(extract(TEXT));
    const entry = claim(`${TEXT} ${'suite '.repeat(40)}`);
    expect(entry.createdAt).toBe('2026-12-03T10:00:00.000Z');
    expect(entry.mode).toBe(verdict.mode);
    expect(entry.level).toBe(verdict.level);
    expect(entry.status).toBe(verdict.status);
    expect(entry.ruleIds).toEqual(verdict.hits.map((hit) => hit.id));
    expect(entry.channel).toBe('web');
    expect(entry.state).toBe('pending');
    expect(entry.count).toBe(1);
    expect(entry.excerpt).toHaveLength(EXCERPT_MAX);
  });
});

describe('MemoryClaimStore', () => {
  it('lists an excerpt, never the full text or the hash', () => {
    const store = new MemoryClaimStore();
    const long = 'x'.repeat(200);
    store.add(claim(long));
    const [entry] = store.list();
    expect(entry?.excerpt).toHaveLength(EXCERPT_MAX);
    expect(JSON.stringify(entry)).not.toContain(long);
    expect(Object.keys(entry ?? {})).not.toContain('text');
    expect(Object.keys(entry ?? {})).not.toContain('hash');
  });

  it('increments the count for the same text instead of adding an entry', () => {
    const store = new MemoryClaimStore();
    store.add(claim(TEXT));
    store.add(claim(TEXT.toUpperCase()));
    const entries = store.list();
    expect(entries).toHaveLength(1);
    expect(entries[0]?.count).toBe(2);
  });

  it('lists the newest first and honours the limit', () => {
    const store = new MemoryClaimStore();
    store.add(
      claim('Premier texte de souvenir assez long.', new Date('2026-12-03T09:00:00Z')),
    );
    store.add(
      claim('Deuxième texte de souvenir assez long.', new Date('2026-12-03T11:00:00Z')),
    );
    expect(store.list().map((entry) => entry.excerpt)).toEqual([
      'Deuxième texte de souvenir assez long.',
      'Premier texte de souvenir assez long.',
    ]);
    expect(store.list(1)).toHaveLength(1);
    expect(store.list(1)[0]?.excerpt).toBe(
      'Deuxième texte de souvenir assez long.',
    );
  });

  it('resets everything', () => {
    const store = new MemoryClaimStore();
    store.add(claim(TEXT));
    store.reset();
    expect(store.list()).toEqual([]);
  });
});
