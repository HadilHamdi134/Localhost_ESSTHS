// Data Detective: the « Indice de preuve » rule. Pure functions: no I/O, no
// clock, no randomness, and no input is ever mutated.
import type { EvidenceLevel, EvidenceResult, EvidenceRow, Exhibit } from '@app/shared';
import { countIndependentSources, domainOf } from '../verificateur/extract.js';

export const LEVEL_LABELS: Record<EvidenceLevel, string> = {
  documented: 'Documenté',
  'to-confirm': 'À confirmer',
  'to-check': 'À vérifier',
  unverified: 'Non vérifié',
};

/** The rule, shown on the page exactly like this. */
export const RULE_TEXT = [
  'Une source compte si son adresse est valide et si sa date de consultation est enregistrée.',
  'Plusieurs pages d\'un même site comptent pour un seul site (fr.wikipedia.org et en.wikipedia.org → wikipedia.org).',
  'Si les sources retenues donnent des années différentes pour le même événement, le résultat est « À vérifier ».',
  'Sinon : 2 sites distincts ou plus → « Documenté » ; 1 → « À confirmer » ; 0 → « Non vérifié ».',
] as const;

/** The « Limites » that hold for every enquête. */
export const LIMITS_TEXT = [
  'Deux sites différents ne garantissent pas deux enquêtes indépendantes : nous comptons des sites, pas des origines.',
  'Documenté signifie : respecte la règle déclarée du musée, pas « prouvé vrai ».',
] as const;

/** Added to the limits while only one exhibit has an enquête. */
export const ONLY_AUDITED_LIMIT = "Seule cette œuvre a été auditée pour l'instant.";

/** A row as the rule reads it. A scenario may add a `change` tag. */
export interface EvidenceInput {
  label: string;
  url: string;
  /** « Consultée le » (YYYY-MM-DD), or null when it is not recorded. */
  checkedAt: string | null;
  event: string;
  year: number;
  change?: string | null;
}

export interface EvidenceReport {
  rows: EvidenceRow[];
  result: EvidenceResult;
}

/** The exhibit's sources as rows; `event` and `year` come from the enquête. */
export function rowsFromExhibit(
  exhibit: Pick<Exhibit, 'sources'>,
  event: string,
  year: number,
): EvidenceInput[] {
  return exhibit.sources.map((source) => ({
    label: source.label,
    url: source.url,
    checkedAt: source.date,
    event,
    year,
  }));
}

/** An address that parses with the http: or https: scheme. */
export function isHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** A real calendar date written YYYY-MM-DD (it round-trips through UTC). */
export function isCalendarDate(value: string | null): value is string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const plural = (n: number, one: string, many: string): string => `${n} ${n >= 2 ? many : one}`;

function levelFor(count: number): EvidenceLevel {
  if (count >= 2) return 'documented';
  return count === 1 ? 'to-confirm' : 'unverified';
}

/** Comptage naïf: every cited row counts, with no check at all. */
export function naiveIndex(rows: readonly EvidenceInput[]): EvidenceResult {
  const level = levelFor(rows.length);
  return {
    citedRows: rows.length,
    validRows: rows.length,
    countedDomains: rows.length,
    domains: [],
    yearsByEvent: {},
    level,
    label: LEVEL_LABELS[level],
    sentence: `${plural(rows.length, 'source citée', 'sources citées')} → ${LEVEL_LABELS[level]}`,
  };
}

/** The rule: steps 1 to 4 of « Indice de preuve ». */
export function evidenceIndex(rows: readonly EvidenceInput[]): EvidenceReport {
  // Step 1: a row is valid with a usable address and a real consultation date.
  const checked = rows.map((row, i) => {
    const urlOk = isHttpUrl(row.url) && domainOf(row.url) !== null;
    const valid = urlOk && isCalendarDate(row.checkedAt);
    const note = !urlOk
      ? 'adresse invalide'
      : !valid
        ? 'date de consultation manquante'
        : '';
    return { row, n: i + 1, urlOk, valid, note };
  });

  // Step 2: the valid rows go through the Vérificateur's "same site" helper.
  const valid = checked.filter((c) => c.valid);
  const { count, domains } = countIndependentSources(valid.map((c) => c.row.url));
  const firstOfDomain = new Map<string, number>();
  const evidence: EvidenceRow[] = checked.map((c) => {
    const domain = c.urlOk ? domainOf(c.row.url) : null;
    let counted = false;
    let note = c.note;
    if (c.valid && domain !== null) {
      const first = firstOfDomain.get(domain);
      if (first === undefined) {
        firstOfDomain.set(domain, c.n);
        counted = true;
        note = 'compte';
      } else {
        note = `même site que la source n°${first}`;
      }
    }
    return {
      n: c.n,
      label: c.row.label,
      url: c.row.url,
      domain,
      checkedAt: c.row.checkedAt,
      event: c.row.event,
      year: c.row.year,
      counted,
      note,
      change: c.row.change ?? null,
    };
  });

  // Step 3: the years of the counted rows, per event.
  const yearsByEvent: Record<string, number[]> = {};
  for (const row of evidence.filter((r) => r.counted)) {
    const years = (yearsByEvent[row.event] ??= []);
    if (!years.includes(row.year)) years.push(row.year);
  }
  for (const years of Object.values(yearsByEvent)) years.sort((a, b) => a - b);
  const conflicts = Object.entries(yearsByEvent).filter(([, years]) => years.length > 1);

  // Step 4: otherwise the number of distinct sites decides.
  const level: EvidenceLevel = conflicts.length > 0 ? 'to-check' : levelFor(count);
  const label = LEVEL_LABELS[level];
  const sentence =
    conflicts.length > 0
      ? `${conflicts.map(([event, years]) => `${event} : ${years.join(' ≠ ')}`).join(' ; ')} → ${label}`
      : `${plural(count, 'site distinct', 'sites distincts')} → ${label}`;

  return {
    rows: evidence,
    result: {
      citedRows: rows.length,
      validRows: valid.length,
      countedDomains: count,
      domains,
      yearsByEvent,
      level,
      label,
      sentence,
    },
  };
}
