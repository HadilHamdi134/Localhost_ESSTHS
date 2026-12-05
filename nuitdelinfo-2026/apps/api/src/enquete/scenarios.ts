// Data Detective: the enquêtes and their three anomalies. Pure: every scenario
// replays its anomaly on a clone of the rows and never touches its input.
import type {
  Enquete,
  EnqueteScenario,
  EvidenceResult,
  Exhibit,
  ScenarioId,
} from '@app/shared';
import { domainOf } from '../verificateur/extract.js';
import {
  type EvidenceInput,
  LIMITS_TEXT,
  ONLY_AUDITED_LIMIT,
  RULE_TEXT,
  evidenceIndex,
  naiveIndex,
  rowsFromExhibit,
} from './rule.js';

interface Context {
  event: string;
  year: number;
}

interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  anomaly: string;
  /** The rule that makes the difference. */
  rule: 1 | 2 | 3;
  /** The changed copy, or null when the anomaly does not apply to these rows. */
  apply(rows: readonly EvidenceInput[], context: Context): EvidenceInput[] | null;
  correction(initial: EvidenceResult, corrected: EvidenceResult, context: Context): string;
}

interface EnqueteDefinition extends Context {
  scenarios: ScenarioDefinition[];
}

/** The row of the NASA source, found by its site, not by its position. */
function nasaIndex(rows: readonly EvidenceInput[]): number {
  return rows.findIndex((row) => domainOf(row.url) === 'nasa.gov');
}

const DOUBLON: ScenarioDefinition = {
  id: 'doublon',
  title: 'Doublon',
  anomaly: 'La même encyclopédie citée deux fois',
  rule: 2,
  apply(rows, { event, year }) {
    return [
      ...structuredClone([...rows]),
      {
        label: 'Télescope spatial James-Webb (Wikipédia, en français)',
        url: 'https://fr.wikipedia.org/wiki/T%C3%A9lescope_spatial_James-Webb',
        checkedAt: '2026-12-03',
        event,
        year,
        change: 'ajoutée',
      },
    ];
  },
  correction: (initial, corrected) =>
    `Compter Wikipédia une seule fois : ${initial.citedRows} sources citées, ${corrected.countedDomains} sites distincts.`,
};

const MANQUANTE: ScenarioDefinition = {
  id: 'manquante',
  title: 'Manquante',
  anomaly: 'Date de consultation manquante',
  rule: 1,
  apply(rows) {
    const at = nasaIndex(rows);
    if (at < 0) return null;
    const copy = structuredClone([...rows]);
    copy[at] = { ...copy[at]!, checkedAt: null, change: 'date de consultation supprimée' };
    return copy;
  },
  correction: () => "Écarter la source tant que sa date de consultation n'est pas enregistrée.",
};

const INCOHERENTE: ScenarioDefinition = {
  id: 'incoherente',
  title: 'Incohérente',
  anomaly: 'Une année mal saisie',
  rule: 3,
  apply(rows) {
    const at = nasaIndex(rows);
    if (at < 0) return null;
    const copy = structuredClone([...rows]);
    copy[at] = { ...copy[at]!, year: 2022, change: 'année mal saisie' };
    return copy;
  },
  correction: (_initial, _corrected, { event, year }) =>
    `Corriger l'année : ${year} (${event}). 2022 correspond aux premières images, un autre événement.`,
};

/** Exhibit id → what the enquête audits. Tonight: one exhibit. */
export const ENQUETES: ReadonlyMap<string, EnqueteDefinition> = new Map([
  [
    'regard-webb',
    { event: 'lancement', year: 2021, scenarios: [DOUBLON, MANQUANTE, INCOHERENTE] },
  ],
]);

export function hasEnquete(id: string): boolean {
  return ENQUETES.has(id);
}

/** One scenario of one exhibit, replayed on a copy; null when undefined. */
function buildScenario(
  definition: ScenarioDefinition,
  rows: readonly EvidenceInput[],
  context: Context,
): EnqueteScenario | null {
  const changed = definition.apply(rows, context);
  if (changed === null) return null;
  const initial = naiveIndex(changed);
  const { rows: evidenceRows, result: corrected } = evidenceIndex(changed);
  return {
    id: definition.id,
    title: definition.title,
    anomaly: definition.anomaly,
    rows: evidenceRows,
    initial,
    corrected,
    rule: definition.rule,
    correction: definition.correction(initial, corrected, context),
  };
}

/** The enquête of an exhibit, or null when it has none. Never mutates it. */
export function buildEnquete(exhibit: Exhibit): Enquete | null {
  const definition = ENQUETES.get(exhibit.id);
  if (!definition) return null;
  const context: Context = { event: definition.event, year: definition.year };
  const rows = rowsFromExhibit(exhibit, definition.event, definition.year);
  const { rows: evidenceRows, result } = evidenceIndex(rows);
  return {
    exhibit: {
      id: exhibit.id,
      title: exhibit.title.fr,
      year: exhibit.year,
      status: exhibit.status,
    },
    rule: [...RULE_TEXT],
    limits: [...LIMITS_TEXT, ...(ENQUETES.size === 1 ? [ONLY_AUDITED_LIMIT] : [])],
    rows: evidenceRows,
    result,
    scenarios: definition.scenarios
      .map((scenario) => buildScenario(scenario, rows, context))
      .filter((scenario): scenario is EnqueteScenario => scenario !== null),
  };
}
