import type { EvidenceLevel } from '@app/shared';
import { LEVEL_LABELS } from './format';

/** The level of an « Indice de preuve »: text, shape and colour, never colour alone. */
export function EvidenceLevelBadge({ level }: { level: EvidenceLevel }) {
  return <span className={`evidence-badge evidence-badge--${level}`}>{LEVEL_LABELS[level]}</span>;
}
