import { describe, expect, it } from 'vitest';
import { DEMOS } from './demos.js';
import {
  explainTemplate,
  renderMethodText,
  renderRegistreText,
  renderVerdictText,
} from './explain.js';
import { evaluate } from './rules.js';
import { extract } from './extract.js';
import { createClaim } from './registre.js';
import { getMethodInfo } from './method.js';
import {
  DISCLAIMER,
  HIGH_LEVEL_SENTENCE,
  WARNING_SENTENCE,
} from './wording.js';

const BASE = 'https://museum.example';

const maxLine = (text: string) =>
  Math.max(...text.split('\n').map((line) => line.length));

const verdictOf = (id: string) => {
  const demo = DEMOS.find((candidate) => candidate.id === id);
  if (!demo) throw new Error(`Unknown demo: ${id}`);
  return evaluate(extract(demo.text));
};

describe('explainTemplate', () => {
  it('follows the template', () => {
    const verdict = verdictOf('trompeur');
    expect(verdict.explanation).toMatch(
      /^Mode passé \(détecté\)\. Niveau de preuve faible \(-6 points, 4 règles\)\. Points forts : aucun\. Points faibles : /,
    );
  });

  it('lists the strong points, the weak points and the notes', () => {
    expect(explainTemplate(verdictOf('fiable'))).toContain(
      'Points forts : Le texte cite 2 source(s) indépendante(s)',
    );
    const noted = evaluate(extract('Une inflation de 120 % a été mesurée.'));
    expect(noted.explanation).toContain('À noter :');
  });
});

describe('renderVerdictText', () => {
  it('never exceeds 80 columns for the 4 demos', () => {
    for (const demo of DEMOS) {
      expect(maxLine(renderVerdictText(verdictOf(demo.id)))).toBeLessThanOrEqual(80);
    }
  });

  it('never exceeds 80 columns with long words and values', () => {
    const verdict = evaluate(
      extract(
        'INCROYABLE !!! Les ventes ont atteint 123456789012345678901234567890 % ' +
          'x'.repeat(200) + ' en 2019.',
      ),
    );
    expect(maxLine(renderVerdictText(verdict))).toBeLessThanOrEqual(80);
  });

  it('shows the level, the status, the sources and the rules', () => {
    const text = renderVerdictText(verdictOf('trompeur'));
    expect(text).toContain('Niveau de preuve : faible (-6 points)');
    expect(text).toContain('Statut : Non vérifié');
    expect(text).toContain('Sources citées : 0 (non contrôlées)');
    expect(text).toContain('-2] W1');
    expect(renderVerdictText(verdictOf('fiable'))).toContain('[+4] E1');
    expect(renderVerdictText(verdictOf('futur'))).toContain(
      'Statut : Projeté',
    );
  });

  it('always shows the two sentences and the disclaimer', () => {
    for (const demo of DEMOS) {
      const text = renderVerdictText(verdictOf(demo.id));
      expect(text.replace(/\s+/g, ' ')).toContain(WARNING_SENTENCE);
      expect(text.replace(/\s+/g, ' ')).toContain(HIGH_LEVEL_SENTENCE);
      expect(text.replace(/\s+/g, ' ')).toContain(DISCLAIMER);
    }
  });

  it('says "aucune" when no rule fired', () => {
    const text = renderVerdictText(evaluate(extract('La mer monte.')));
    expect(text).toContain('Règles déclenchées : aucune');
  });
});

describe('renderRegistreText', () => {
  it('never exceeds 80 columns and shows the excerpt only', () => {
    const text = `Le 9 janvier 2007, ${'x'.repeat(300)}`;
    const entry = createClaim({
      id: 'identifiant',
      at: new Date('2026-12-03T10:00:00Z'),
      text,
      verdict: evaluate(extract(text)),
      channel: 'curl',
    });
    const rendered = renderRegistreText([entry]);
    expect(maxLine(rendered)).toBeLessThanOrEqual(80);
    expect(rendered).toContain('Registre temporaire');
    expect(rendered).toContain('aucun lien vers /expo');
    expect(rendered).toContain('curl');
    expect(rendered).not.toContain('x'.repeat(121));
  });

  it('says when the registre is empty', () => {
    const rendered = renderRegistreText([]);
    expect(rendered).toContain("Aucune analyse enregistrée pour l'instant");
    expect(maxLine(rendered)).toBeLessThanOrEqual(80);
  });
});

describe('renderMethodText', () => {
  it('never exceeds 80 columns', () => {
    const text = renderMethodText(getMethodInfo(), BASE);
    expect(maxLine(text)).toBeLessThanOrEqual(80);
  });

  it('lists the rules, the thresholds and the curl command', () => {
    const text = renderMethodText(getMethodInfo(), BASE);
    expect(text).toContain('E1');
    expect(text).toContain('Passé : faible ≤ 0 points, moyen 1 à 3 points');
    expect(text).toContain('1 sur le web');
    expect(text).toContain(`${BASE}/verifier`);
    expect(text).toContain('Limites connues');
  });
});
