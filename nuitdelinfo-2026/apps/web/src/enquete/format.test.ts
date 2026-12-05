import { describe, expect, it } from 'vitest';
import type { EvidenceLevel, EvidenceResult } from '@app/shared';
import {
  CHOICE_LABELS,
  LEVEL_LABELS,
  REASON_MAX,
  REASON_MIN,
  beforeArrow,
  contrast,
  isHttpLink,
  journalSummary,
  parisTime,
  reasonOk,
  shortDate,
  statusChanged,
  typedLength,
} from './format.js';

// The level colours of the spec, on every background the badge can sit on:
// the page, the panels and the result cards (styles.css tokens).
const LEVEL_COLOURS: Record<EvidenceLevel, string> = {
  documented: '#8FD9A8',
  'to-confirm': '#E8C486',
  'to-check': '#F2B28C',
  unverified: '#C9BFAE',
};
const BACKGROUNDS = { page: '#10100F', panel: '#211D19', card: '#302920' };

describe('AA contrast of the level badges', () => {
  it.each(Object.entries(LEVEL_COLOURS))('%s is at least 4.5:1 on every background', (_level, colour) => {
    for (const [name, background] of Object.entries(BACKGROUNDS)) {
      expect(contrast(colour, background), `${colour} on ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('computes known ratios (black on white is 21:1)', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
  });
});

describe('format helpers', () => {
  it('formats a calendar date as DD/MM/YYYY, null otherwise', () => {
    expect(shortDate('2026-12-03')).toBe('03/12/2026');
    for (const bad of [null, '', '03/12/2026', '2026-12-3']) expect(shortDate(bad)).toBeNull();
  });

  it('keeps what is before the arrow', () => {
    expect(beforeArrow('2 sites distincts → Documenté')).toBe('2 sites distincts');
    expect(beforeArrow('lancement : 2021 ≠ 2022 → À vérifier')).toBe('lancement : 2021 ≠ 2022');
    expect(beforeArrow('sans flèche')).toBe('sans flèche');
  });

  it('links only http and https addresses', () => {
    expect(isHttpLink('https://science.nasa.gov/mission/webb/')).toBe(true);
    expect(isHttpLink('http://a.example')).toBe(true);
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://a.example', 'nasa.gov']) {
      expect(isHttpLink(bad), bad).toBe(false);
    }
  });

  it('tells a status change from a count change', () => {
    const result = (level: EvidenceLevel): EvidenceResult => ({
      citedRows: 0, validRows: 0, countedDomains: 0, domains: [], yearsByEvent: {},
      level, label: '', sentence: '',
    });
    expect(statusChanged(result('documented'), result('documented'))).toBe(false);
    expect(statusChanged(result('documented'), result('to-check'))).toBe(true);
  });
});

describe('decision form and journal helpers', () => {
  it('counts what was typed: white space runs count once, ends are trimmed', () => {
    expect(typedLength('  dix\n\n  lettres  ')).toBe('dix lettres'.length);
    expect(typedLength('😀'.repeat(10))).toBe(10);
    expect(typedLength('')).toBe(0);
  });

  it('accepts 10 to 200 characters, as the server does', () => {
    expect([9, 10, 200, 201].map((n) => reasonOk('é'.repeat(n)))).toEqual([false, true, true, false]);
    expect(reasonOk(`   \n${'é'.repeat(9)}\n   `)).toBe(false);
    expect([REASON_MIN, REASON_MAX]).toEqual([10, 200]);
  });

  it('shows the time in the Paris time zone, winter and summer', () => {
    expect(parisTime('2026-12-04T00:12:00.000Z')).toBe('01:12');
    expect(parisTime('2026-07-04T00:12:00.000Z')).toBe('02:12');
    expect(parisTime('pas une date')).toBe('pas une date');
  });

  it('summarises a decision as the spec words it', () => {
    expect(
      journalSummary({
        initial: { sentence: '3 sources citées → Documenté', level: 'documented' },
        corrected: { sentence: '2 sites distincts → Documenté', level: 'documented' },
      }),
    ).toBe('3 sources citées → 2 sites distincts · Documenté → Documenté');
    expect(
      journalSummary({
        initial: { sentence: '2 sources citées → Documenté', level: 'documented' },
        corrected: { sentence: 'lancement : 2021 ≠ 2022 → À vérifier', level: 'to-check' },
      }),
    ).toBe('2 sources citées → lancement : 2021 ≠ 2022 · Documenté → À vérifier');
  });

  it('has the level and choice labels of the spec', () => {
    expect(Object.values(LEVEL_LABELS)).toEqual(['Documenté', 'À confirmer', 'À vérifier', 'Non vérifié']);
    expect(CHOICE_LABELS).toEqual({
      accept: 'Accepter la correction proposée',
      leave: "Laisser l'anomalie à vérifier",
    });
  });
});
