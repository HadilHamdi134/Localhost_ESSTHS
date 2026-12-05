// The rules of Le Vérificateur: pure functions, no I/O, no clock, no
// randomness. The verdict depends only on the text, the chosen mode and the
// exhibits, and is identical on web and curl, with or without AI.
import type {
  AnalysisStatus,
  Exhibit,
  Level,
  Mode,
  RuleDefinition,
  RuleHit,
  Thresholds,
  Verdict,
} from '@app/shared';
import { countIndependentSources, type Features } from './extract.js';
import { explainTemplate } from './explain.js';
import {
  C3_MESSAGE,
  FUTURE_NOT_CHECKED,
  MIXED_MESSAGE,
  NO_DATE_MESSAGE,
  NOT_CHECKED_LINKS,
  NOT_CHECKED_WORLD,
  OPINION_MESSAGE,
} from './wording.js';

/** The rules as data, so /methode cannot drift from the code. */
export const RULES: RuleDefinition[] = [
  {
    id: 'M1',
    mode: 'both',
    category: 'check',
    points: 0,
    max: 0,
    label:
      'Futur si une phrase a une année après 2026 ou un marqueur de futur, ' +
      'et aucune année avant 2020.',
  },
  {
    id: 'M2',
    mode: 'both',
    category: 'check',
    points: 0,
    max: 0,
    label:
      'Passé (non vérifié) si une année avant 2020 et une phrase au futur ' +
      'coexistent.',
  },
  {
    id: 'M3',
    mode: 'both',
    category: 'check',
    points: 0,
    max: 0,
    label: 'Passé par défaut ; sans aucune date, nous le disons.',
  },
  {
    id: 'E1',
    mode: 'past',
    category: 'evidence',
    points: 2,
    max: 4,
    label: 'Chaque domaine indépendant cité : +2, max +4.',
  },
  {
    id: 'E2',
    mode: 'past',
    category: 'evidence',
    points: 1,
    max: 2,
    label: 'Source nommée sans lien : +1, max +2.',
  },
  {
    id: 'E3',
    mode: 'past',
    category: 'evidence',
    points: 1,
    max: 1,
    label: 'Date précise (jour + mois + année, ou mois + année) : +1.',
  },
  {
    id: 'W1',
    mode: 'past',
    category: 'warning',
    points: -1,
    max: -2,
    label: 'Mots absolus (toujours, jamais, 100 %, prouvé…) : −1, max −2.',
  },
  {
    id: 'W2',
    mode: 'both',
    category: 'warning',
    points: -2,
    max: -2,
    label: 'Ton sensationnel (!!!, majuscules, choc…) : −2.',
  },
  {
    id: 'W3',
    mode: 'both',
    category: 'warning',
    points: -1,
    max: -1,
    label: 'Source vague (des experts, on dit…), sans source nommée : −1.',
  },
  {
    id: 'W4',
    mode: 'past',
    category: 'warning',
    points: -1,
    max: -2,
    label: 'Chiffre sans origine dans sa phrase : −1, max −2.',
  },
  {
    id: 'F2',
    mode: 'future',
    category: 'evidence',
    points: 1,
    max: 1,
    label: 'Mécanisme expliqué (grâce à, parce que…) : +1.',
  },
  {
    id: 'F3',
    mode: 'future',
    category: 'evidence',
    points: 1,
    max: 1,
    label: 'Projection nommée (rapport, prévision, scénario) : +1.',
  },
  {
    id: 'F4',
    mode: 'future',
    category: 'evidence',
    points: 1,
    max: 1,
    label: "Étape d'aujourd'hui (année 2020–2026) : +1.",
  },
  {
    id: 'F8',
    mode: 'future',
    category: 'evidence',
    points: 1,
    max: 2,
    label: 'Chaque domaine indépendant cité : +1, max +2.',
  },
  {
    id: 'F5',
    mode: 'future',
    category: 'warning',
    points: -2,
    max: -2,
    label: 'Certitude sur l\'avenir (sera forcément, 100 %…) : −2.',
  },
  {
    id: 'F6',
    mode: 'future',
    category: 'warning',
    points: -2,
    max: -2,
    label: 'Saut invraisemblable (immortalité, téléportation…) : −2.',
  },
  {
    id: 'F7',
    mode: 'future',
    category: 'warning',
    points: -1,
    max: -1,
    label: 'Année après 2046, l\'horizon du musée : −1.',
  },
  {
    id: 'C3',
    mode: 'both',
    category: 'info',
    points: 0,
    max: 0,
    label: 'Pourcentage supérieur à 100 : information seulement, 0 point.',
  },
  {
    id: 'I2',
    mode: 'both',
    category: 'info',
    points: 0,
    max: 0,
    label: 'Opinion (je pense, il faut…) : information seulement, 0 point.',
  },
];

export const THRESHOLDS: Thresholds = {
  past: { low: '≤ 0 points', medium: '1 à 3 points', high: '≥ 4 points' },
  future: { low: '≤ 0 points', medium: '1 à 2 points', high: '≥ 3 points' },
};

export interface ModeDetection {
  mode: Mode;
  /** A year before 2020 and a future sentence: mode = passé (M2). */
  mixed: boolean;
  /** No year at all, so passé was assumed (M3). */
  noDate: boolean;
}

export function detectMode(features: Features): ModeDetection {
  if (features.hasFutureSentence && !features.hasPastYear) {
    return { mode: 'future', mixed: false, noDate: false };
  }
  if (features.hasFutureSentence && features.hasPastYear) {
    return { mode: 'past', mixed: true, noDate: false };
  }
  return { mode: 'past', mixed: false, noDate: features.years.length === 0 };
}

/** The level comes from the score only: there are no caps. */
export function levelFor(mode: Mode, score: number): Level {
  if (mode === 'past') {
    if (score <= 0) return 'low';
    return score <= 3 ? 'medium' : 'high';
  }
  if (score <= 0) return 'low';
  return score <= 2 ? 'medium' : 'high';
}

/** Passé is always unverified, futur always projected. Nothing else, ever. */
export function statusFor(mode: Mode): AnalysisStatus {
  return mode === 'past' ? 'unverified' : 'projected';
}

function hit(
  id: string,
  category: RuleHit['category'],
  points: number,
  reason: string,
): RuleHit {
  return { id, category, points, reason };
}

export function evaluate(
  features: Features,
  exhibits: Exhibit[] = [],
  mode?: Mode,
): Verdict {
  // Museum matching (C2, F1) is a later task: exhibits are accepted so Data
  // Detective can reuse evaluate(), but they cannot change the verdict yet.
  void exhibits;
  const detection = detectMode(features);
  const chosen = mode ?? detection.mode;
  const sources = countIndependentSources(features.urls);
  const hits: RuleHit[] = [];

  const notChecked: string[] = [NOT_CHECKED_LINKS, NOT_CHECKED_WORLD];
  if (detection.mixed) notChecked.push(MIXED_MESSAGE);
  if (!mode && chosen === 'past' && detection.noDate) {
    notChecked.push(NO_DATE_MESSAGE);
  }
  if (chosen === 'future') notChecked.push(FUTURE_NOT_CHECKED);
  if (features.opinions.length > 0) notChecked.push(OPINION_MESSAGE);

  const unsourcedFigures: string[] = [];
  const vague = features.vagueSources.find((candidate) => {
    const sentence = features.sentences[candidate.sentenceIndex];
    return sentence !== undefined && sentence.namedSources.length === 0;
  });

  if (chosen === 'past') {
    if (sources.count > 0) {
      hits.push(
        hit(
          'E1',
          'evidence',
          Math.min(sources.count * 2, 4),
          `Le texte cite ${sources.count} source(s) indépendante(s) ` +
            `(${sources.domains.join(', ')}), non contrôlées.`,
        ),
      );
    }
    for (const source of features.namedSources.slice(0, 2)) {
      hits.push(
        hit(
          'E2',
          'evidence',
          1,
          `Une source est nommée (${source.name}), sans lien pour la ` +
            'consulter.',
        ),
      );
    }
    const date = features.preciseDates[0];
    if (date !== undefined) {
      hits.push(hit('E3', 'evidence', 1, `Une date précise est donnée (${date}).`));
    }
    if (features.absoluteWords.length > 0) {
      hits.push(
        hit(
          'W1',
          'warning',
          -Math.min(features.absoluteWords.length, 2),
          `Des mots absolus (${features.absoluteWords.join(', ')}) : le réel ` +
            'est rarement aussi net.',
        ),
      );
    }
    for (const figure of features.figures) {
      if (unsourcedFigures.length >= 2) break;
      const sentence = features.sentences[figure.sentenceIndex];
      if (
        sentence === undefined ||
        sentence.hasUrl ||
        sentence.namedSources.length > 0 ||
        sentence.followedBySourceLine
      ) {
        continue;
      }
      unsourcedFigures.push(figure.value);
      hits.push(
        hit(
          'W4',
          'warning',
          -1,
          `Le chiffre ${figure.value} n'a pas d'origine indiquée.`,
        ),
      );
    }
  } else {
    if (features.mechanism.length > 0) {
      hits.push(
        hit(
          'F2',
          'evidence',
          1,
          `Le texte explique comment on y arrive ` +
            `(${features.mechanism.join(', ')}).`,
        ),
      );
    }
    const forecast = features.forecasts[0];
    if (forecast !== undefined) {
      hits.push(hit('F3', 'evidence', 1, `Une projection nommée est citée (${forecast}).`));
    }
    const step = features.presentSteps[0];
    if (step !== undefined) {
      hits.push(
        hit(
          'F4',
          'evidence',
          1,
          `Une étape d'aujourd'hui (${step}) relie ce futur au présent.`,
        ),
      );
    }
    if (sources.count > 0) {
      hits.push(
        hit(
          'F8',
          'evidence',
          Math.min(sources.count, 2),
          `Le texte cite ${sources.count} source(s) indépendante(s), non ` +
            'contrôlées.',
        ),
      );
    }
    const certainty = features.certainty[0];
    if (certainty !== undefined) {
      hits.push(
        hit('F5', 'warning', -2, `L'avenir n'est jamais certain : « ${certainty} ».`),
      );
    }
    const leap = features.leaps[0];
    if (leap !== undefined) {
      hits.push(
        hit('F6', 'warning', -2, `Saut difficile à croire (${leap}). Même nous, on doute.`),
      );
    }
    const beyond = features.years.find((year) => year > 2046);
    if (beyond !== undefined) {
      hits.push(
        hit(
          'F7',
          'warning',
          -1,
          "Au-delà de l'horizon du musée (2046) : nos souvenirs n'y vont pas.",
        ),
      );
    }
  }

  // W2 and W3 apply in both modes, with the same weights.
  if (features.sensational.length > 0) {
    hits.push(
      hit(
        'W2',
        'warning',
        -2,
        `Le ton cherche l'émotion plus que la preuve ` +
          `(${features.sensational.join(', ')}).`,
      ),
    );
  }
  if (vague !== undefined) {
    hits.push(
      hit(
        'W3',
        'warning',
        -1,
        `La source est vague (${vague.expression}) : impossible de la ` +
          'retrouver.',
      ),
    );
  }

  // Information only, in both modes: no level cap, no points.
  if (features.percentagesOver100.length > 0) {
    hits.push(hit('C3', 'info', 0, C3_MESSAGE));
  }
  if (features.opinions.length > 0) {
    hits.push(hit('I2', 'info', 0, OPINION_MESSAGE));
  }

  hits.sort((a, b) => b.points - a.points || a.id.localeCompare(b.id));
  const score = hits.reduce((total, current) => total + current.points, 0);
  const level = levelFor(chosen, score);

  const toHelp: string[] = [];
  if (features.urls.length === 0) {
    toHelp.push('Un lien vers une source primaire (article, rapport, données).');
  }
  if (sources.count === 1) {
    toHelp.push('Une deuxième source, indépendante de la première.');
  }
  const firstUnsourced = unsourcedFigures[0];
  if (firstUnsourced !== undefined) {
    toHelp.push(`L'origine du chiffre ${firstUnsourced}.`);
  }
  if (chosen === 'past' && features.preciseDates.length === 0) {
    toHelp.push('Une date précise.');
  }
  if (chosen === 'future' && !hits.some((current) => current.id === 'F4')) {
    toHelp.push("Une étape intermédiaire déjà réalisée aujourd'hui.");
  }

  const verdict: Verdict = {
    mode: chosen,
    modeSource: mode === undefined ? 'auto' : 'user',
    score,
    level,
    status: statusFor(chosen),
    citedSources: sources.count,
    hits,
    toHelp,
    notChecked,
    explanation: '',
  };
  return { ...verdict, explanation: explainTemplate(verdict) };
}
