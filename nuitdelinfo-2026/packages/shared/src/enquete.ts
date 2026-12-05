// Data Detective: « Peut-on faire confiance à ce résultat ? ».
// Contracts of GET /api/enquete/:id and the decisions routes.
import type { Status } from './index.js';

export type EvidenceLevel = 'documented' | 'to-confirm' | 'to-check' | 'unverified';
export type ScenarioId = 'doublon' | 'manquante' | 'incoherente';
export type DecisionChoice = 'accept' | 'leave';

export interface EvidenceRow {
  /** 1-based, as shown. */
  n: number;
  label: string;
  url: string;
  domain: string | null;
  /** « Consultée le », YYYY-MM-DD. */
  checkedAt: string | null;
  /** The event the year belongs to, e.g. 'lancement'. */
  event: string;
  year: number;
  counted: boolean;
  /** « compte », « date de consultation manquante », « même site que la source n°1 », … */
  note: string;
  /** « ajoutée », « date de consultation supprimée », « année mal saisie ». */
  change: string | null;
}

export interface EvidenceResult {
  citedRows: number;
  validRows: number;
  countedDomains: number;
  domains: string[];
  yearsByEvent: Record<string, number[]>;
  level: EvidenceLevel;
  /** French level label. */
  label: string;
  /** « 2 sites distincts → Documenté ». */
  sentence: string;
}

export interface EnqueteScenario {
  id: ScenarioId;
  /** « Doublon ». */
  title: string;
  /** « La même encyclopédie citée deux fois ». */
  anomaly: string;
  rows: EvidenceRow[];
  /** Comptage naïf. */
  initial: EvidenceResult;
  /** La règle. */
  corrected: EvidenceResult;
  rule: 1 | 2 | 3;
  /** The proposed correction, one sentence. */
  correction: string;
}

export interface Enquete {
  exhibit: { id: string; title: string; year: number; status: Status };
  /** The 4 sentences of the rule. */
  rule: string[];
  /** The « Limites » sentences. */
  limits: string[];
  rows: EvidenceRow[];
  result: EvidenceResult;
  scenarios: EnqueteScenario[];
}

export interface EnqueteDecision {
  id: string;
  exhibitId: string;
  scenario: ScenarioId;
  choice: DecisionChoice;
  /** Cleaned; e-mails and phone numbers masked. */
  reason: string;
  /** ISO 8601. */
  at: string;
  initial: { sentence: string; level: EvidenceLevel };
  corrected: { sentence: string; level: EvidenceLevel };
}
