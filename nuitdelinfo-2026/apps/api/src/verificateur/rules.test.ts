import { describe, expect, it } from 'vitest';
import type { Mode, Verdict } from '@app/shared';
import { DEMOS, getDemo } from './demos.js';
import { evaluate, levelFor, statusFor } from './rules.js';
import { extract } from './extract.js';
import {
  MIXED_MESSAGE,
  NO_DATE_MESSAGE,
  OPINION_MESSAGE,
  SENTENCES,
  DISCLAIMER,
  WARNING_SENTENCE,
  HIGH_LEVEL_SENTENCE,
} from './wording.js';

function verdictFor(text: string, mode?: Mode): Verdict {
  return evaluate(extract(text), [], mode);
}

function demoVerdict(id: string): Verdict {
  const demo = getDemo(id);
  if (!demo) throw new Error(`Unknown demo: ${id}`);
  return verdictFor(demo.text);
}

function fired(verdict: Verdict, id: string): boolean {
  return verdict.hits.some((hit) => hit.id === id);
}

function pointsFor(verdict: Verdict, id: string): number | undefined {
  return verdict.hits.find((hit) => hit.id === id)?.points;
}

describe('E1: independent cited domains', () => {
  it('fires for two independent domains, +4', () => {
    const verdict = verdictFor(
      'Voir https://www.apple.com/newsroom et https://fr.wikipedia.org/wiki/IPhone.',
    );
    expect(pointsFor(verdict, 'E1')).toBe(4);
    expect(verdict.citedSources).toBe(2);
  });

  it('does not fire without a URL', () => {
    expect(fired(verdictFor('La mer monte depuis toujours.'), 'E1')).toBe(false);
  });
});

describe('E2: named source without a link', () => {
  it('fires for a named source, +1', () => {
    const verdict = verdictFor("Selon l'Université de Lyon, la mer monte.");
    expect(pointsFor(verdict, 'E2')).toBe(1);
  });

  it('does not fire for a lowercase word', () => {
    expect(fired(verdictFor('Selon lui, la mer monte.'), 'E2')).toBe(false);
  });
});

describe('E3: precise date', () => {
  it('fires for a day, a month and a year, +1', () => {
    expect(pointsFor(verdictFor('Le 9 janvier 2007, il présente le phone.'), 'E3')).toBe(
      1,
    );
  });

  it('does not fire for a lone year', () => {
    expect(fired(verdictFor('En 2007, il présente le phone.'), 'E3')).toBe(false);
  });
});

describe('W1: absolute words', () => {
  it('fires once per absolute word, capped at -2', () => {
    expect(pointsFor(verdictFor("C'est prouvé et toujours vrai."), 'W1')).toBe(-2);
    expect(pointsFor(verdictFor("C'est prouvé, cent pour cent certain."), 'W1')).toBe(
      -1,
    );
  });

  it('does not fire for a measured tone', () => {
    expect(fired(verdictFor("C'est peut-être vrai."), 'W1')).toBe(false);
  });
});

describe('W2: sensational tone', () => {
  it('fires once, -2', () => {
    expect(pointsFor(verdictFor('Incroyable !!! Un choc.'), 'W2')).toBe(-2);
  });

  it('does not fire for a calm tone', () => {
    expect(fired(verdictFor('Le rapport est clair.'), 'W2')).toBe(false);
  });
});

describe('W3: vague source', () => {
  it('fires once for a vague source, -1', () => {
    const verdict = verdictFor('Des scientifiques ont prouvé la chose il y a peu.');
    expect(pointsFor(verdict, 'W3')).toBe(-1);
  });

  it('does not fire when a source is named in the same sentence', () => {
    const verdict = verdictFor("Selon des experts de l'Université de Lyon, la mer monte.");
    expect(fired(verdict, 'W3')).toBe(false);
  });
});

describe('W4: figure without a stated origin', () => {
  it('fires once per unsourced figure, capped at -2', () => {
    const verdict = verdictFor('Les ventes ont atteint 40 % en 2019.');
    expect(pointsFor(verdict, 'W4')).toBe(-1);
    expect(verdict.hits.filter((hit) => hit.id === 'W4')).toHaveLength(1);
  });

  it('does not fire when the sentence has a URL', () => {
    const verdict = verdictFor(
      'Les ventes atteignent 40 % selon https://example.org/rapport.',
    );
    expect(fired(verdict, 'W4')).toBe(false);
  });

  it('does not fire when the sentence names a source', () => {
    const verdict = verdictFor("Selon l'Université de Lyon, 40 % des étudiants révisent.");
    expect(fired(verdict, 'W4')).toBe(false);
  });

  it('is checked per sentence: a link elsewhere does not hide the figure', () => {
    const verdict = verdictFor(
      'Les ventes ont atteint 40 % en 2019. Voir https://example.org/rapport.',
    );
    expect(fired(verdict, 'W4')).toBe(true);
  });

  it('does not fire when a "Sources :" line follows the sentence', () => {
    const verdict = verdictFor('40 % des gens révisent.\nSources : https://example.org/x');
    expect(fired(verdict, 'W4')).toBe(false);
  });
});

describe('F2: mechanism explained', () => {
  it('fires once, +1', () => {
    const verdict = verdictFor("D'ici 2030, il réussira grâce aux implants.");
    expect(pointsFor(verdict, 'F2')).toBe(1);
  });

  it('does not fire for a plain description', () => {
    expect(fired(verdictFor("D'ici 2030, le projet avance."), 'F2')).toBe(false);
  });
});

describe('F3: named forecast', () => {
  it('fires for a named projection, +1', () => {
    const verdict = verdictFor(
      'Un rapport de la Banque Mondiale prévoit une hausse en 2030.',
    );
    expect(pointsFor(verdict, 'F3')).toBe(1);
  });

  it('does not fire without a named projection', () => {
    const verdict = verdictFor("D'ici 2030, un rapport prévoit une hausse.");
    expect(fired(verdict, 'F3')).toBe(false);
  });
});

describe('F4: present-day step', () => {
  it('fires for a year 2020–2026 in a future text, +1', () => {
    const verdict = verdictFor("D'ici 2035, les implants testés en 2024 avancent.");
    expect(pointsFor(verdict, 'F4')).toBe(1);
  });

  it('does not fire without a year 2020–2026', () => {
    expect(fired(verdictFor("D'ici 2035, les implants avancent."), 'F4')).toBe(false);
  });
});

describe('F8: independent cited domains in a future text', () => {
  it('fires +1 per domain, capped at +2', () => {
    const two = verdictFor(
      "D'ici 2030, voir https://example.org/a et https://example.net/b.",
    );
    expect(pointsFor(two, 'F8')).toBe(2);
    const one = verdictFor("D'ici 2030, voir https://example.org/a.");
    expect(pointsFor(one, 'F8')).toBe(1);
  });

  it('does not fire without a URL', () => {
    expect(fired(verdictFor("D'ici 2030, il avance."), 'F8')).toBe(false);
  });
});

describe('F5: certainty about the future', () => {
  it('fires once, -2', () => {
    expect(pointsFor(verdictFor('Ce sera certainement vrai.'), 'F5')).toBe(-2);
  });

  it('does not fire for a cautious future', () => {
    expect(fired(verdictFor('Ce sera peut-être vrai.'), 'F5')).toBe(false);
  });
});

describe('F6: implausible leap', () => {
  it('fires once, -2', () => {
    expect(pointsFor(verdictFor("L'immortalité arrive en 2030."), 'F6')).toBe(-2);
  });

  it('does not fire for a plausible claim', () => {
    expect(fired(verdictFor("La santé s'améliore en 2030."), 'F6')).toBe(false);
  });
});

describe('F7: beyond the museum horizon', () => {
  it('fires once after 2046, -1', () => {
    expect(pointsFor(verdictFor('En 2050, la machine arrive.'), 'F7')).toBe(-1);
  });

  it('does not fire up to 2046', () => {
    expect(fired(verdictFor('En 2041, la machine arrive.'), 'F7')).toBe(false);
  });
});

describe('C3: percentage over 100 (info only)', () => {
  it('fires with 0 points and does not touch the score', () => {
    const verdict = verdictFor('Une inflation de 120 % a été mesurée.');
    const c3 = verdict.hits.find((hit) => hit.id === 'C3');
    expect(c3?.points).toBe(0);
    expect(c3?.category).toBe('info');
    expect(verdict.score).toBe(-1); // only W4 counted
  });

  it('does not fire for 100 %', () => {
    expect(fired(verdictFor('Exactly 100 % sure.'), 'C3')).toBe(false);
  });
});

describe('I2: opinion (info only)', () => {
  it('fires with 0 points and a "non vérifié" line', () => {
    const verdict = verdictFor('Je pense que la mer monte.');
    expect(pointsFor(verdict, 'I2')).toBe(0);
    expect(verdict.notChecked).toContain(OPINION_MESSAGE);
  });

  it('does not fire for a factual text', () => {
    const verdict = verdictFor('La mer monte depuis 1900.');
    expect(fired(verdict, 'I2')).toBe(false);
    expect(verdict.notChecked).not.toContain(OPINION_MESSAGE);
  });
});

describe('mode detection', () => {
  it('M1: a future sentence and no year before 2020 = futur', () => {
    expect(demoVerdict('futur').mode).toBe('future');
  });

  it('M2: a year before 2020 and a future sentence = passé, mixed', () => {
    const verdict = verdictFor('En 2007, on a vu le phone. En 2041, il sera partout.');
    expect(verdict.mode).toBe('past');
    expect(verdict.notChecked).toContain(MIXED_MESSAGE);
  });

  it('M3: otherwise passé, and no date is said', () => {
    expect(demoVerdict('trompeur').mode).toBe('past');
    expect(demoVerdict('trompeur').notChecked).toContain(NO_DATE_MESSAGE);
    expect(verdictFor('En 2007, il présente le phone.').notChecked).not.toContain(
      NO_DATE_MESSAGE,
    );
  });

  it('the museum case: a past-tense sentence dated 2041 is still futur', () => {
    const verdict = verdictFor('En 2041, on a inventé une interface cerveau-machine.');
    expect(verdict.mode).toBe('future');
    expect(verdict.status).toBe('projected');
  });

  it('a chosen mode wins and is reported as such', () => {
    const verdict = verdictFor(getDemo('futur')?.text ?? '', 'past');
    expect(verdict.mode).toBe('past');
    expect(verdict.modeSource).toBe('user');
    expect(verdict.status).toBe('unverified');
  });
});

describe('thresholds and status', () => {
  it('passé: ≤ 0 faible, 1–3 moyen, ≥ 4 élevé', () => {
    expect(levelFor('past', 0)).toBe('low');
    expect(levelFor('past', -6)).toBe('low');
    expect(levelFor('past', 1)).toBe('medium');
    expect(levelFor('past', 3)).toBe('medium');
    expect(levelFor('past', 4)).toBe('high');
  });

  it('futur: ≤ 0 faible, 1–2 moyen, ≥ 3 élevé', () => {
    expect(levelFor('future', 0)).toBe('low');
    expect(levelFor('future', 1)).toBe('medium');
    expect(levelFor('future', 2)).toBe('medium');
    expect(levelFor('future', 3)).toBe('high');
  });

  it('status is only unverified (passé) or projected (futur)', () => {
    expect(statusFor('past')).toBe('unverified');
    expect(statusFor('future')).toBe('projected');
    for (const demo of DEMOS) {
      const verdict = demoVerdict(demo.id);
      expect(['unverified', 'projected']).toContain(verdict.status);
      expect(verdict.status).not.toBe('documented');
      expect(verdict.status).not.toBe('fictional');
    }
  });
});

describe('the 4 demo cases (locked)', () => {
  it('fiable: 5 points, élevé, unverified, 2 sources', () => {
    const verdict = demoVerdict('fiable');
    expect(verdict.mode).toBe('past');
    expect(verdict.modeSource).toBe('auto');
    expect(verdict.score).toBe(5);
    expect(verdict.level).toBe('high');
    expect(verdict.status).toBe('unverified');
    expect(verdict.citedSources).toBe(2);
    expect(verdict.hits.map((hit) => [hit.id, hit.points])).toEqual([
      ['E1', 4],
      ['E3', 1],
    ]);
  });

  it('trompeur: -6 points, faible, unverified, 0 sources', () => {
    const verdict = demoVerdict('trompeur');
    expect(verdict.mode).toBe('past');
    expect(verdict.score).toBe(-6);
    expect(verdict.level).toBe('low');
    expect(verdict.status).toBe('unverified');
    expect(verdict.citedSources).toBe(0);
    expect(verdict.hits.map((hit) => hit.id).sort()).toEqual([
      'W1',
      'W2',
      'W3',
      'W4',
    ]);
  });

  it('incertain: 1 point, moyen, unverified, 0 sources', () => {
    const verdict = demoVerdict('incertain');
    expect(verdict.mode).toBe('past');
    expect(verdict.score).toBe(1);
    expect(verdict.level).toBe('medium');
    expect(verdict.status).toBe('unverified');
    expect(verdict.citedSources).toBe(0);
    expect(verdict.hits.map((hit) => [hit.id, hit.points])).toEqual([['E2', 1]]);
  });

  it('futur: 2 points, moyen, projected, 0 sources', () => {
    const verdict = demoVerdict('futur');
    expect(verdict.mode).toBe('future');
    expect(verdict.score).toBe(2);
    expect(verdict.level).toBe('medium');
    expect(verdict.status).toBe('projected');
    expect(verdict.citedSources).toBe(0);
    expect(verdict.hits.map((hit) => [hit.id, hit.points])).toEqual([
      ['F2', 1],
      ['F4', 1],
    ]);
    expect(verdict.notChecked).toContain(
      'Le futur ne se vérifie pas : seulement sa plausibilité.',
    );
  });
});

describe('what every verdict always shows', () => {
  it('keeps both sentences, the disclaimer, and never a percentage', () => {
    for (const demo of DEMOS) {
      const verdict = demoVerdict(demo.id);
      expect(SENTENCES).toEqual([WARNING_SENTENCE, HIGH_LEVEL_SENTENCE]);
      expect(verdict.notChecked).toContain(
        "Nous n'ouvrons pas les liens : nous ne savons pas s'ils existent ni " +
          "ce qu'ils disent.",
      );
      expect(verdict.notChecked).toContain(
        'Nous ne connaissons que les œuvres du musée, pas le reste du monde.',
      );
      expect(DISCLAIMER).toBe(
        'Évaluation fondée sur des règles, pas une probabilité de vérité.',
      );
      // No percentage of truth: the level and the score are points only.
      expect(verdict.explanation).toMatch(
        /Niveau de preuve \S+ \(-?\d+ points, \d+ règles\)/,
      );
      expect(verdict.explanation).not.toMatch(/Niveau de preuve [^.]*%/);
    }
  });

  it('suggests what would help', () => {
    expect(demoVerdict('trompeur').toHelp).toContain(
      "L'origine du chiffre 100 %.",
    );
    expect(demoVerdict('incertain').toHelp).toEqual([
      'Un lien vers une source primaire (article, rapport, données).',
      'Une date précise.',
    ]);
  });
});
