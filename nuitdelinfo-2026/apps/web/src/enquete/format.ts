// Small pure helpers of the enquête page.
import type { DecisionChoice, EnqueteDecision, EvidenceLevel, EvidenceResult } from '@app/shared';

/** « 03/12/2026 » from a YYYY-MM-DD date, or null when it is not one. */
export function shortDate(iso: string | null): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null;
}

/** « 2 sites distincts » from « 2 sites distincts → Documenté ». */
export function beforeArrow(sentence: string): string {
  return sentence.split(' → ')[0] ?? sentence;
}

/** Only http: and https: addresses become links. */
export function isHttpLink(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Does the correction change the status, or only the count? */
export function statusChanged(initial: EvidenceResult, corrected: EvidenceResult): boolean {
  return initial.level !== corrected.level;
}

/** WCAG relative luminance of a #RRGGBB colour. */
export function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two #RRGGBB colours. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/** Same words as LEVEL_LABELS on the server (apps/api/src/enquete/rule.ts). */
export const LEVEL_LABELS: Record<EvidenceLevel, string> = {
  documented: 'Documenté',
  'to-confirm': 'À confirmer',
  'to-check': 'À vérifier',
  unverified: 'Non vérifié',
};

export const REASON_MIN = 10;
export const REASON_MAX = 200;

/**
 * What the visitor has typed, as a person counts it: runs of white space
 * (newlines included) count as one space, ends trimmed. The server cleans the
 * text for real (control characters, e-mails, phones) and has the last word.
 */
export function typedLength(raw: string): number {
  return [...raw.replace(/\s+/g, ' ').trim()].length;
}

export const reasonOk = (raw: string): boolean => {
  const length = typedLength(raw);
  return length >= REASON_MIN && length <= REASON_MAX;
};

/** « 01:12 » in the Paris time zone. */
export function parisTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  }).format(date);
}

export const CHOICE_LABELS: Record<DecisionChoice, string> = {
  accept: 'Accepter la correction proposée',
  leave: "Laisser l'anomalie à vérifier",
};

/** « 3 sources citées → 2 sites distincts · Documenté → Documenté ». */
export function journalSummary(decision: Pick<EnqueteDecision, 'initial' | 'corrected'>): string {
  const { initial, corrected } = decision;
  return (
    `${beforeArrow(initial.sentence)} → ${beforeArrow(corrected.sentence)} · ` +
    `${LEVEL_LABELS[initial.level]} → ${LEVEL_LABELS[corrected.level]}`
  );
}
