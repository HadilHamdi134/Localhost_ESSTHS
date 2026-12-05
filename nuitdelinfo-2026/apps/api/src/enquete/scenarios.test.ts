import { describe, expect, it } from 'vitest';
import type { EnqueteScenario, Exhibit } from '@app/shared';
import { getExhibit, getExhibits } from '../data.js';
import { type EvidenceInput, LIMITS_TEXT, ONLY_AUDITED_LIMIT, RULE_TEXT, rowsFromExhibit } from './rule.js';
import { ENQUETES, buildEnquete, hasEnquete } from './scenarios.js';

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

const exhibit = (): Exhibit => {
  const found = getExhibit('regard-webb');
  if (!found) throw new Error('regard-webb is missing');
  return found;
};

const enquete = (): NonNullable<ReturnType<typeof buildEnquete>> => {
  const built = buildEnquete(exhibit());
  if (!built) throw new Error('no enquête');
  return built;
};

const scenario = (id: string): EnqueteScenario => {
  const found = enquete().scenarios.find((s) => s.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe('1. baseline (the real data)', () => {
  it('has 2 sources on 2 sites → Documenté', () => {
    const { result, rows } = enquete();
    expect(result).toMatchObject({
      citedRows: 2,
      validRows: 2,
      countedDomains: 2,
      level: 'documented',
      sentence: '2 sites distincts → Documenté',
    });
    expect(rows.map((r) => [r.n, r.label, r.domain, r.checkedAt, r.event, r.year, r.note])).toEqual([
      [1, 'Télescope spatial James Webb (Wikipédia, en anglais)', 'wikipedia.org', '2026-12-03', 'lancement', 2021, 'compte'],
      [2, 'James Webb Space Telescope (NASA)', 'nasa.gov', '2026-12-03', 'lancement', 2021, 'compte'],
    ]);
  });

  it('shows the same sources as the exhibit, and the exhibit header', () => {
    const e = exhibit();
    const built = enquete();
    expect(built.rows.map((r) => r.url)).toEqual(e.sources.map((s) => s.url));
    expect(built.exhibit).toEqual({ id: e.id, title: e.title.fr, year: e.year, status: e.status });
    expect(built.rule).toEqual([...RULE_TEXT]);
    expect(built.limits).toEqual([...LIMITS_TEXT, ONLY_AUDITED_LIMIT]);
  });

  it('keeps « documented » on the exhibit as the result the enquête explains', () => {
    expect(exhibit().status).toBe('documented');
    expect(enquete().result.level).toBe('documented');
  });
});

describe('2. Doublon', () => {
  it('counts Wikipédia once: 3 cited, 2 sites, still Documenté', () => {
    const s = scenario('doublon');
    expect(s.title).toBe('Doublon');
    expect(s.anomaly).toBe('La même encyclopédie citée deux fois');
    expect(s.initial).toMatchObject({ citedRows: 3, level: 'documented', sentence: '3 sources citées → Documenté' });
    expect(s.corrected).toMatchObject({
      citedRows: 3,
      validRows: 3,
      countedDomains: 2,
      level: 'documented',
      sentence: '2 sites distincts → Documenté',
    });
    expect(s.rule).toBe(2);
    expect(s.rows[2]).toMatchObject({
      n: 3,
      label: 'Télescope spatial James-Webb (Wikipédia, en français)',
      url: 'https://fr.wikipedia.org/wiki/T%C3%A9lescope_spatial_James-Webb',
      checkedAt: '2026-12-03',
      event: 'lancement',
      year: 2021,
      counted: false,
      note: 'même site que la source n°1',
      change: 'ajoutée',
    });
    expect(s.correction).toBe('Compter Wikipédia une seule fois : 3 sources citées, 2 sites distincts.');
  });
});

describe('3. Manquante', () => {
  it('drops the NASA source: 1 site → À confirmer', () => {
    const s = scenario('manquante');
    expect(s.anomaly).toBe('Date de consultation manquante');
    expect(s.initial).toMatchObject({ citedRows: 2, level: 'documented', sentence: '2 sources citées → Documenté' });
    expect(s.corrected).toMatchObject({
      citedRows: 2,
      validRows: 1,
      countedDomains: 1,
      level: 'to-confirm',
      sentence: '1 site distinct → À confirmer',
    });
    expect(s.rule).toBe(1);
    expect(s.rows[1]).toMatchObject({
      n: 2,
      domain: 'nasa.gov',
      checkedAt: null,
      counted: false,
      note: 'date de consultation manquante',
      change: 'date de consultation supprimée',
    });
    expect(s.correction).toBe("Écarter la source tant que sa date de consultation n'est pas enregistrée.");
  });
});

describe('4. Incohérente', () => {
  it('records 2022 for the launch: À vérifier', () => {
    const s = scenario('incoherente');
    expect(s.anomaly).toBe('Une année mal saisie');
    expect(s.initial).toMatchObject({ citedRows: 2, level: 'documented', sentence: '2 sources citées → Documenté' });
    expect(s.corrected).toMatchObject({
      citedRows: 2,
      validRows: 2,
      countedDomains: 2,
      level: 'to-check',
      yearsByEvent: { lancement: [2021, 2022] },
      sentence: 'lancement : 2021 ≠ 2022 → À vérifier',
    });
    expect(s.rule).toBe(3);
    expect(s.rows[1]).toMatchObject({ n: 2, year: 2022, counted: true, note: 'compte', change: 'année mal saisie' });
    expect(s.correction).toBe(
      "Corriger l'année : 2021 (lancement). 2022 correspond aux premières images, un autre événement.",
    );
  });

  it('never accuses a source: the wording blames the museum\'s own entry', () => {
    const text = JSON.stringify(scenario('incoherente'));
    expect(text).not.toMatch(/se contredit|contredit/i);
  });
});

describe('the three scenarios', () => {
  it('are Doublon, Manquante, Incohérente, in that order, each with one tagged row', () => {
    const scenarios = enquete().scenarios;
    expect(scenarios.map((s) => s.id)).toEqual(['doublon', 'manquante', 'incoherente']);
    for (const s of scenarios) {
      expect(s.rows.filter((r) => r.change !== null), s.id).toHaveLength(1);
      expect(s.initial.level, s.id).toBe('documented');
    }
  });

  it('changes the result with rule 1 and rule 3, and only the count with rule 2', () => {
    for (const s of enquete().scenarios) {
      const statusChanged = s.initial.level !== s.corrected.level;
      expect(statusChanged, s.id).toBe(s.rule !== 2);
    }
  });
});

describe('5. no mutation', () => {
  it('leaves the real data, the exhibit and every input row untouched', () => {
    const before = JSON.stringify(getExhibits());
    const frozen = deepFreeze(exhibit());
    expect(buildEnquete(frozen)).not.toBeNull();
    expect(JSON.stringify(getExhibits())).toBe(before);
    expect(JSON.stringify(getExhibit('regard-webb'))).toBe(JSON.stringify(exhibit()));
    expect(getExhibit('regard-webb')?.sources).toHaveLength(2);
  });

  it('never mutates the rows a scenario replays', () => {
    const definition = ENQUETES.get('regard-webb');
    if (!definition) throw new Error('no definition');
    const rows: EvidenceInput[] = deepFreeze(rowsFromExhibit(exhibit(), definition.event, definition.year));
    const snapshot = JSON.stringify(rows);
    for (const s of definition.scenarios) {
      const changed = s.apply(rows, { event: definition.event, year: definition.year });
      expect(changed).not.toBeNull();
      expect(changed).not.toBe(rows);
    }
    expect(JSON.stringify(rows)).toBe(snapshot);
  });

  it('is stable: two builds are identical and independent', () => {
    const a = enquete();
    const b = enquete();
    expect(a).toEqual(b);
    a.rows[0]!.label = 'changed';
    a.scenarios[0]!.rows.length = 0;
    expect(enquete().rows[0]?.label).not.toBe('changed');
    expect(enquete().scenarios[0]?.rows.length).toBeGreaterThan(0);
  });
});

describe('6. which exhibits have an enquête', () => {
  it('builds one for every id of ENQUETES, and for no other exhibit', () => {
    for (const e of getExhibits()) {
      expect(buildEnquete(e) !== null, e.id).toBe(ENQUETES.has(e.id));
      expect(hasEnquete(e.id), e.id).toBe(ENQUETES.has(e.id));
    }
    for (const id of ENQUETES.keys()) expect(getExhibit(id), id).toBeDefined();
  });

  it('does not take Object prototype names for exhibits', () => {
    for (const id of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(hasEnquete(id), id).toBe(false);
    }
  });

  it('skips a scenario that does not apply to the rows (no NASA source)', () => {
    const noNasa: Exhibit = { ...exhibit(), sources: exhibit().sources.slice(0, 1) };
    const built = buildEnquete(noNasa);
    expect(built?.result.level).toBe('to-confirm');
    expect(built?.scenarios.map((s) => s.id)).toEqual(['doublon']);
  });
});
