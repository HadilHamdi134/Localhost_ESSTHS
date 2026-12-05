import { describe, expect, it } from 'vitest';
import {
  countIndependentSources,
  domainOf,
  extract,
  fold,
  normalizeApostrophes,
} from './extract.js';

const FIABLE =
  'Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone lors de la ' +
  'Macworld à San Francisco. Sources : ' +
  'https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone/ et ' +
  'https://fr.wikipedia.org/wiki/IPhone';

const TROMPEUR =
  'INCROYABLE !!! Des scientifiques ont prouvé que 100 % des gens qui ' +
  'regardent leur téléphone le soir perdent la mémoire. Ils ne veulent pas ' +
  'que vous le sachiez. Partagez avant que ce soit supprimé !';

const INCERTAIN =
  "Selon une étude publiée en 2023 par l'Université de Lyon, 40 % des " +
  'étudiants utilisent une IA pour réviser.';

describe('fold and normalizeApostrophes', () => {
  it('folds accents but keeps the length, so indexes map back', () => {
    expect(fold('Prouvé')).toBe('Prouve');
    expect(fold('Prouvé').length).toBe('Prouvé'.length);
    expect(fold('ÉTÉ')).toBe('ETE');
  });

  it('turns curly apostrophes into straight ones', () => {
    expect(normalizeApostrophes("d’ici")).toBe("d'ici");
  });
});

describe('sentences', () => {
  it('splits on runs of terminators', () => {
    expect(extract(TROMPEUR).sentences).toHaveLength(4);
    expect(extract(FIABLE).sentences).toHaveLength(2);
  });

  it('keeps the original text of a sentence', () => {
    expect(extract(INCERTAIN).sentences[0]?.text).toBe(INCERTAIN);
  });
});

describe('URLs, years and figures', () => {
  it('ignores the years inside URLs', () => {
    const features = extract(FIABLE);
    expect(features.years).toEqual([2007]);
    expect(features.urls).toHaveLength(2);
  });

  it('finds no figure in a text that only has URL digits', () => {
    expect(extract(FIABLE).figures).toEqual([]);
  });

  it('finds a figure with its unit or a percentage', () => {
    expect(extract(TROMPEUR).figures.map((figure) => figure.value)).toEqual(['100 %']);
    expect(extract(INCERTAIN).figures.map((figure) => figure.value)).toEqual(['40 %']);
  });

  it('reads "2 000" and "2000" as the same figure', () => {
    const spaced = extract('Il y a 2 000 ans, la machine a été inventée.');
    const plain = extract('Il y a 2000 ans, la machine a été inventée.');
    expect(spaced.figures.map((figure) => figure.value)).toEqual(['2 000 ans']);
    expect(plain.figures.map((figure) => figure.value)).toEqual(['2000 ans']);
  });

  it('records the sentence of each figure', () => {
    expect(extract(TROMPEUR).figures[0]?.sentenceIndex).toBe(1);
  });

  it('marks a sentence with a URL', () => {
    const [first, second] = extract(FIABLE).sentences;
    expect(first?.hasUrl).toBe(false);
    expect(second?.hasUrl).toBe(true);
  });
});

describe('mode detection', () => {
  it('treats a year after 2026 as future, whatever the tense', () => {
    const features = extract('En 2041, on a inventé une interface cerveau-machine.');
    expect(features.hasFutureSentence).toBe(true);
    expect(features.hasPastYear).toBe(false);
  });

  it('does not make a 2020–2026 year a past sentence', () => {
    const features = extract('En 2024, les premiers implants sont testés.');
    expect(features.presentSteps).toEqual([2024]);
    expect(features.hasFutureSentence).toBe(false);
    expect(features.hasPastYear).toBe(false);
  });

  it('detects a mixed text: a year before 2020 and a future sentence', () => {
    const features = extract('En 2007, on a vu le téléphone. En 2041, il sera partout.');
    expect(features.hasPastYear).toBe(true);
    expect(features.hasFutureSentence).toBe(true);
  });

  it('detects a future marker in a sentence with no year', () => {
    expect(extract('Il permettra de gagner du temps.').hasFutureSentence).toBe(true);
    expect(extract("D'ici la fin, tout change.").hasFutureSentence).toBe(true);
  });

  it('does not read -ra words or the conditional as future markers', () => {
    expect(extract('Une caméra filme la scène.').hasFutureSentence).toBe(false);
    expect(extract('Un affront en public.').hasFutureSentence).toBe(false);
    expect(extract('Il pourrait pleuvoir demain.').hasFutureSentence).toBe(false);
  });
});

describe('sources', () => {
  it('names a source without a link (E2)', () => {
    const features = extract(INCERTAIN);
    expect(features.namedSources.map((source) => source.name)).toEqual([
      'Université de Lyon',
    ]);
  });

  it('does not name a source in a sentence that has a link', () => {
    const features = extract("Selon l'Université de Lyon, voir https://example.org/x");
    expect(features.namedSources).toEqual([]);
  });

  it('records a vague source', () => {
    expect(extract(TROMPEUR).vagueSources.map((source) => source.expression)).toEqual([
      'des scientifiques',
    ]);
  });

  it('records a named forecast (F3)', () => {
    const features = extract('Un rapport de la Banque Mondiale prévoit une hausse.');
    expect(features.forecasts).toEqual(['Banque Mondiale']);
  });

  it('notes when a sentence is directly followed by a "Sources :" line', () => {
    expect(extract(FIABLE).sentences[0]?.followedBySourceLine).toBe(true);
    expect(extract(INCERTAIN).sentences[0]?.followedBySourceLine).toBe(false);
  });
});

describe('dates', () => {
  it('finds a precise date (day + month + year)', () => {
    expect(extract(FIABLE).preciseDates).toEqual(['9 janvier 2007']);
  });

  it('does not treat a lone year as a precise date', () => {
    expect(extract(INCERTAIN).preciseDates).toEqual([]);
  });
});

describe('markers', () => {
  it('finds absolute words', () => {
    expect(extract(TROMPEUR).absoluteWords).toEqual(['100 %', 'prouvé']);
  });

  it('finds sensational markers', () => {
    const features = extract(TROMPEUR);
    expect(features.sensational).toContain('!!!');
    expect(features.sensational).toContain('incroyable');
    expect(features.sensational).toContain('ils ne veulent pas');
  });

  it('finds a mechanism explained (F2)', () => {
    expect(
      extract('Il réussira grâce aux implants et permettra de marcher.').mechanism,
    ).toEqual(['grâce aux', 'permettra']);
  });

  it('finds an opinion', () => {
    expect(extract("Je pense que c'est mieux.").opinions).toEqual([
      'je pense',
      "c'est mieux",
    ]);
  });

  it('keeps only content words of 4 letters or more', () => {
    const words = extract('Les gens qui regardent la mer.').words;
    expect(words).toContain('gens');
    expect(words).toContain('regardent');
    expect(words).not.toContain('les');
    expect(words).not.toContain('qui');
  });
});

describe('percentages over 100', () => {
  it('reports a percentage above 100', () => {
    expect(extract('Une inflation de 120 % a été mesurée.').percentagesOver100).toEqual([
      120,
    ]);
  });

  it('does not report 100 %', () => {
    expect(extract(TROMPEUR).percentagesOver100).toEqual([]);
  });
});

describe('countIndependentSources', () => {
  it('counts two gouv.fr domains as two sources', () => {
    const result = countIndependentSources([
      'https://data.gouv.fr/x',
      'https://www.insee.gouv.fr/y',
    ]);
    expect(result).toEqual({ count: 2, domains: ['data.gouv.fr', 'insee.gouv.fr'] });
  });

  it('counts bbc.co.uk hostnames as one source', () => {
    const result = countIndependentSources([
      'https://www.bbc.co.uk/a',
      'https://news.bbc.co.uk/b',
    ]);
    expect(result).toEqual({ count: 1, domains: ['bbc.co.uk'] });
  });

  it('counts wikipedia.org as one source across languages', () => {
    expect(
      domainOf('https://fr.wikipedia.org/wiki/IPhone'),
    ).toBe('wikipedia.org');
    expect(
      countIndependentSources([
        'https://fr.wikipedia.org/wiki/IPhone',
        'https://en.wikipedia.org/wiki/IPhone',
      ]).count,
    ).toBe(1);
  });

  it('drops www. and keeps the order of first appearance', () => {
    expect(domainOf('https://www.apple.com/newsroom')).toBe('apple.com');
  });

  it('ignores a URL it cannot parse', () => {
    expect(domainOf('not a url')).toBeNull();
  });
});
