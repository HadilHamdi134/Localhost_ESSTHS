// Bug dans la matrice: the glitches live in the presentation layer only.
// Nothing here touches museum data. See docs/specs/bug-matrice.md.
import { roomPath, roomsPath, traverseePath } from '../routes';
import type { EventId } from '../traversee/engine';

export type GlitchId =
  | 'archives-2047'
  | 'temoin-2019'
  | 'salle-oubli'
  | 'signal-307';

/** The Traversée only has the 3-minute mode today. */
export type CrossingSpeed = 'demo';
export const CROSSING_SPEED: CrossingSpeed = 'demo';

export interface MatchContext {
  pathname: string;
  traverseeFired: readonly EventId[];
  speed: CrossingSpeed;
}

export interface GlitchDefinition {
  id: GlitchId;
  /** Fixed order, used for the final message, never the discovery order. */
  order: 1 | 2 | 3 | 4;
  pages: (pathname: string) => boolean;
  isActive: (context: MatchContext) => boolean;
}

export const NUMERIQUE_ROOM_ID = 'numerique';
export const WITNESS_EXHIBIT_ID = 'interface-invisible';

export const GLITCHES: readonly GlitchDefinition[] = [
  {
    id: 'archives-2047',
    order: 1,
    pages: (pathname) => pathname === roomPath(NUMERIQUE_ROOM_ID),
    isActive: () => true,
  },
  {
    id: 'temoin-2019',
    order: 2,
    pages: (pathname) => pathname === `/expo/${WITNESS_EXHIBIT_ID}`,
    isActive: () => true,
  },
  {
    id: 'salle-oubli',
    order: 3,
    pages: (pathname) => pathname === '/' || pathname === roomsPath,
    isActive: () => true,
  },
  {
    id: 'signal-307',
    order: 4,
    pages: (pathname) => pathname === traverseePath,
    isActive: (context) =>
      context.traverseeFired.includes('tunnel') && context.speed === 'demo',
  },
];

/** `temoin-2019` is the bonus: add it here once its lines are built. */
export const ENABLED_GLITCHES: readonly GlitchId[] = [
  'archives-2047',
  'salle-oubli',
  'signal-307',
];

/** Dates of the « recorded on » lines, keyed by exhibit id (bonus). */
export const WITNESS_DATES: Readonly<Record<string, string>> = {
  'le-prompt': '2026-12-03',
  'interface-invisible': '2019-03-12',
};

export type FragmentKey =
  | 'futur'
  | 'nestPas'
  | 'futurNestPas'
  | 'encore'
  | 'ecrit';

export interface FragmentEntry {
  id: GlitchId;
  key: FragmentKey;
}

/** With 4 anomalies: « Le futur | n'est pas | encore | écrit. » */
export const FRAGMENTS_4: readonly FragmentEntry[] = [
  { id: 'archives-2047', key: 'futur' },
  { id: 'temoin-2019', key: 'nestPas' },
  { id: 'salle-oubli', key: 'encore' },
  { id: 'signal-307', key: 'ecrit' },
];

/** With 3 anomalies: « Le futur n'est pas | encore | écrit. » */
export const FRAGMENTS_3: readonly FragmentEntry[] = [
  { id: 'archives-2047', key: 'futurNestPas' },
  { id: 'salle-oubli', key: 'encore' },
  { id: 'signal-307', key: 'ecrit' },
];

export type Enabled = readonly GlitchId[];

export function isGlitchId(value: unknown): value is GlitchId {
  return GLITCHES.some((glitch) => glitch.id === value);
}

export function enabledGlitches(enabled: Enabled = ENABLED_GLITCHES): GlitchDefinition[] {
  return GLITCHES.filter((glitch) => enabled.includes(glitch.id)).sort(
    (a, b) => a.order - b.order,
  );
}

export function totalGlitches(enabled: Enabled = ENABLED_GLITCHES): number {
  return enabledGlitches(enabled).length;
}

/** The glitch a clue points to, only if it is enabled, on this page and active. */
export function findGlitch(
  clueId: string,
  context: MatchContext,
  enabled: Enabled = ENABLED_GLITCHES,
): GlitchDefinition | null {
  const glitch = enabledGlitches(enabled).find((candidate) => candidate.id === clueId);
  if (!glitch) return null;
  if (!glitch.pages(context.pathname)) return null;
  if (!glitch.isActive(context)) return null;
  return glitch;
}

export const MISSING_FRAGMENT = '…';

export interface MessagePart {
  id: GlitchId;
  text: string | null;
}

export interface FinalMessage {
  parts: MessagePart[];
  /** Fragments in anomaly order, « … » for the missing ones. */
  text: string;
  complete: boolean;
}

/** Fragments are always assembled in anomaly order, whatever was found first. */
export function buildMessage(
  found: readonly GlitchId[],
  fragments: Readonly<Record<FragmentKey, string>>,
  enabled: Enabled = ENABLED_GLITCHES,
): FinalMessage {
  const mapping = enabled.includes('temoin-2019') ? FRAGMENTS_4 : FRAGMENTS_3;
  const parts = mapping
    .filter((entry) => enabled.includes(entry.id))
    .map((entry) => ({
      id: entry.id,
      text: found.includes(entry.id) ? fragments[entry.key] : null,
    }));
  return {
    parts,
    text: parts.map((part) => part.text ?? MISSING_FRAGMENT).join(' '),
    complete: parts.every((part) => part.text !== null),
  };
}

export type DialogModel =
  | { kind: 'all' }
  | { kind: 'form'; options: GlitchId[] };

/** Options are the unfound enabled clues; nothing to report once all are found. */
export function dialogModel(
  found: readonly GlitchId[],
  enabled: Enabled = ENABLED_GLITCHES,
): DialogModel {
  const options = enabledGlitches(enabled)
    .map((glitch) => glitch.id)
    .filter((id) => !found.includes(id));
  return options.length === 0 ? { kind: 'all' } : { kind: 'form', options };
}

export const NOTHING_OPTION = 'rien';

/** The fragment a glitch gives, from the mapping that matches the enabled set. */
export function fragmentKeyFor(id: GlitchId, enabled: Enabled = ENABLED_GLITCHES): FragmentKey | null {
  const mapping = enabled.includes('temoin-2019') ? FRAGMENTS_4 : FRAGMENTS_3;
  return mapping.find((entry) => entry.id === id)?.key ?? null;
}
