// Shared, types-only contracts for Le Vérificateur ("Info ou intox ?").
// Used by apps/api (rules + routes) and apps/web (pages). Use `import type`.

/** The two verification modes. */
export type Mode = 'past' | 'future';

/** Evidence level. Comes from the score only, never from a cap. */
export type Level = 'low' | 'medium' | 'high';

/** Status of an analysis: only these two, ever (curators own the others). */
export type AnalysisStatus = 'unverified' | 'projected';

export type RuleCategory = 'evidence' | 'warning' | 'check' | 'info';

/** One rule that fired, with its points and a plain-language reason (FR). */
export interface RuleHit {
  id: string;
  category: RuleCategory;
  points: number;
  reason: string;
}

/**
 * The result of the rules. Identical on web and curl, with or without AI:
 * nothing but the text, the chosen mode and the exhibits can change it.
 */
export interface Verdict {
  mode: Mode;
  modeSource: 'auto' | 'user';
  score: number; // shown as "points", never as a percentage
  level: Level; // from the score only, no caps
  status: AnalysisStatus;
  citedSources: number; // independent domains, not checked
  hits: RuleHit[];
  toHelp: string[];
  notChecked: string[];
  explanation: string; // template text
}

/** One rule as data, so /methode renders the same table the code applies. */
export interface RuleDefinition {
  id: string;
  mode: Mode | 'both';
  category: RuleCategory;
  points: number;
  max: number;
  label: string;
}

/** Score ranges per mode, as shown on /methode. */
export interface Thresholds {
  past: { low: string; medium: string; high: string };
  future: { low: string; medium: string; high: string };
}

/** GET /api/methode */
export interface MethodInfo {
  rules: RuleDefinition[];
  thresholds: Thresholds;
  model: string | null;
  aiCallsPerAnalysis: { web: number; curl: number };
  dataHandling: string[];
  limits: string[];
}

/** One atomic claim proposed by the AI; never fed back into the verdict. */
export interface AiClaim {
  text: string;
  kind: 'fact' | 'forecast' | 'opinion';
  toCheck: string[];
}

/** The separate "Assistance IA" panel: never read by the rules. */
export interface AiAssistance {
  state: 'ok' | 'cached' | 'unavailable' | 'off';
  claims: AiClaim[];
}

/** POST /api/verifier (200) */
export interface Analysis extends Verdict {
  id: string; // uuid
  createdAt: string; // ISO 8601
  ai: AiAssistance; // separate; never read by evaluate()
  disclaimer: string; // the two sentences
}

/** One entry of the registre: excerpt only, never the full text. */
export interface RegistreEntry {
  id: string;
  createdAt: string;
  excerpt: string; // first 120 chars, emails and phones masked
  mode: Mode;
  level: Level;
  status: AnalysisStatus;
  ruleIds: string[];
  channel: 'web' | 'curl';
  state: 'pending';
  count: number;
}

/** GET /api/verifier/exemples: the 4 one-click demo examples. */
export interface DemoExample {
  id: 'fiable' | 'trompeur' | 'incertain' | 'futur';
  label: string;
  text: string;
}
