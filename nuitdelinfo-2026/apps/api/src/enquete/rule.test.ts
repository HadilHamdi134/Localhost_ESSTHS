import { describe, expect, it } from 'vitest';
import {
  type EvidenceInput,
  LEVEL_LABELS,
  LIMITS_TEXT,
  RULE_TEXT,
  evidenceIndex,
  isCalendarDate,
  isHttpUrl,
  naiveIndex,
  rowsFromExhibit,
} from './rule.js';

const row = (url: string, patch: Partial<EvidenceInput> = {}): EvidenceInput => ({
  label: url,
  url,
  checkedAt: '2026-12-03',
  event: 'lancement',
  year: 2021,
  ...patch,
});

const WIKI_EN = 'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope';
const WIKI_FR = 'https://fr.wikipedia.org/wiki/T%C3%A9lescope_spatial_James-Webb';
const NASA = 'https://science.nasa.gov/mission/webb/';

describe('the rule text', () => {
  it('has the 4 sentences and the level labels of the spec', () => {
    expect(RULE_TEXT).toHaveLength(4);
    expect(LIMITS_TEXT).toHaveLength(2);
    expect(LEVEL_LABELS).toEqual({
      documented: 'Documenté',
      'to-confirm': 'À confirmer',
      'to-check': 'À vérifier',
      unverified: 'Non vérifié',
    });
  });
});

describe('evidenceIndex, steps 1 to 4', () => {
  it('counts 2 distinct sites as Documenté', () => {
    const { rows, result } = evidenceIndex([row(WIKI_EN), row(NASA)]);
    expect(result).toMatchObject({
      citedRows: 2,
      validRows: 2,
      countedDomains: 2,
      domains: ['wikipedia.org', 'nasa.gov'],
      level: 'documented',
      label: 'Documenté',
      sentence: '2 sites distincts → Documenté',
      yearsByEvent: { lancement: [2021] },
    });
    expect(rows.map((r) => [r.n, r.domain, r.counted, r.note, r.change])).toEqual([
      [1, 'wikipedia.org', true, 'compte', null],
      [2, 'nasa.gov', true, 'compte', null],
    ]);
  });

  it('counts one page per site once, naming the first source', () => {
    const { rows, result } = evidenceIndex([row(WIKI_EN), row(WIKI_FR), row(NASA)]);
    expect(rows[1]).toMatchObject({ counted: false, note: 'même site que la source n°1' });
    expect(result).toMatchObject({ citedRows: 3, validRows: 3, countedDomains: 2 });
  });

  it('gives 1 site → À confirmer and 0 → Non vérifié', () => {
    expect(evidenceIndex([row(WIKI_EN)]).result).toMatchObject({
      level: 'to-confirm',
      sentence: '1 site distinct → À confirmer',
    });
    expect(evidenceIndex([]).result).toMatchObject({
      citedRows: 0,
      validRows: 0,
      countedDomains: 0,
      level: 'unverified',
      sentence: '0 site distinct → Non vérifié',
    });
  });

  it('gives À vérifier when the counted rows disagree on a year (step 3)', () => {
    const { result } = evidenceIndex([row(WIKI_EN), row(NASA, { year: 2022 })]);
    expect(result).toMatchObject({
      level: 'to-check',
      yearsByEvent: { lancement: [2021, 2022] },
      sentence: 'lancement : 2021 ≠ 2022 → À vérifier',
    });
  });

  it('keeps the years of different events apart', () => {
    const { result } = evidenceIndex([row(WIKI_EN), row(NASA, { event: 'premières images', year: 2022 })]);
    expect(result.level).toBe('documented');
    expect(result.yearsByEvent).toEqual({ lancement: [2021], 'premières images': [2022] });
  });

  it('is not triggered by an uncounted duplicate with another year', () => {
    const { result, rows } = evidenceIndex([row(WIKI_EN), row(WIKI_FR, { year: 2022 }), row(NASA)]);
    expect(rows[1]?.counted).toBe(false);
    expect(result.level).toBe('documented');
    expect(result.yearsByEvent.lancement).toEqual([2021]);
  });

  it('is not triggered by a row dropped for a missing date either', () => {
    const { result } = evidenceIndex([row(WIKI_EN), row(NASA, { year: 2022, checkedAt: null })]);
    expect(result).toMatchObject({ level: 'to-confirm', validRows: 1 });
  });

  it('passes the change tag through, and null otherwise', () => {
    const { rows } = evidenceIndex([row(WIKI_EN, { change: 'ajoutée' }), row(NASA)]);
    expect(rows.map((r) => r.change)).toEqual(['ajoutée', null]);
  });
});

describe('step 1 edges', () => {
  it('counts data.gouv.fr and insee.gouv.fr as 2 sites (Vérificateur domainOf)', () => {
    const { result } = evidenceIndex([
      row('https://data.gouv.fr/fr/datasets/x'),
      row('https://www.insee.gouv.fr/fr/statistiques/1'),
    ]);
    expect(result.domains).toEqual(['data.gouv.fr', 'insee.gouv.fr']);
    expect(result.level).toBe('documented');
  });

  it.each(['javascript:alert(1)', 'ftp://nasa.gov/x', 'data:text/html,x', 'not a url', '', '//nasa.gov'])(
    'rejects the address %j',
    (url) => {
      const { rows, result } = evidenceIndex([row(url), row(NASA)]);
      expect(rows[0]).toMatchObject({ counted: false, note: 'adresse invalide', domain: null });
      expect(result).toMatchObject({ citedRows: 2, validRows: 1, countedDomains: 1 });
    },
  );

  it.each(['2026-02-30', '2026-13-01', '03/12/2026', '2025-02-29', '2026-12-3', '', ' 2026-12-03', null])(
    'rejects the consultation date %j',
    (checkedAt) => {
      const { rows, result } = evidenceIndex([row(WIKI_EN, { checkedAt }), row(NASA)]);
      expect(rows[0]).toMatchObject({ counted: false, note: 'date de consultation manquante' });
      expect(result).toMatchObject({ validRows: 1, countedDomains: 1, level: 'to-confirm' });
    },
  );

  it('says the address is invalid first when both are wrong', () => {
    const { rows } = evidenceIndex([row('javascript:alert(1)', { checkedAt: null })]);
    expect(rows[0]?.note).toBe('adresse invalide');
  });

  it('accepts real calendar dates, including a leap day', () => {
    for (const date of ['2026-12-03', '2024-02-29', '2000-02-29', '0099-01-01']) {
      expect(isCalendarDate(date), date).toBe(true);
    }
    for (const date of ['1900-02-29', '2026-00-10', '2026-04-31', 'abcd-ef-gh']) {
      expect(isCalendarDate(date), date).toBe(false);
    }
  });

  it('accepts only http and https addresses', () => {
    expect(isHttpUrl('http://a.example')).toBe(true);
    expect(isHttpUrl('https://a.example/x?y=1')).toBe(true);
    for (const url of ['ftp://a.example', 'javascript:alert(1)', 'a.example', 'file:///etc/passwd']) {
      expect(isHttpUrl(url), url).toBe(false);
    }
  });
});

describe('naiveIndex (comptage naïf)', () => {
  it('counts every cited row, with no check at all', () => {
    const bad = [row('javascript:alert(1)'), row(WIKI_EN, { checkedAt: null }), row(WIKI_EN, { year: 1 })];
    expect(naiveIndex(bad)).toMatchObject({
      citedRows: 3,
      level: 'documented',
      sentence: '3 sources citées → Documenté',
    });
    expect(naiveIndex([row(WIKI_EN)]).sentence).toBe('1 source citée → À confirmer');
    expect(naiveIndex([]).sentence).toBe('0 source citée → Non vérifié');
  });
});

describe('rowsFromExhibit', () => {
  it('maps the sources, with the consultation date as checkedAt', () => {
    const rows = rowsFromExhibit(
      { sources: [{ label: 'L', url: NASA, date: '2026-12-03', kind: 'k' }] },
      'lancement',
      2021,
    );
    expect(rows).toEqual([
      { label: 'L', url: NASA, checkedAt: '2026-12-03', event: 'lancement', year: 2021 },
    ]);
  });
});
