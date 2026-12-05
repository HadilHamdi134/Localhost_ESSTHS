// The template explanation (the only explanation, web and curl) and the plain
// text renderers. Every produced line is wrapped to `width` (80 by default).
import type { MethodInfo, RegistreEntry, Verdict } from '@app/shared';
import { wrap } from '../render-text.js';
import {
  DISCLAIMER,
  HIGH_LEVEL_SENTENCE,
  LEVEL_LABELS,
  MODE_LABELS,
  STATUS_LABELS,
  WARNING_SENTENCE,
} from './wording.js';

const HANGING = 20;

function list(reasons: string[]): string {
  if (reasons.length === 0) return 'aucun';
  return reasons.map((reason) => reason.replace(/\.$/, '')).join('; ');
}

/** "Mode passé (détecté). Niveau de preuve faible (-6 points, 4 règles). …" */
export function explainTemplate(verdict: Verdict): string {
  const mode = MODE_LABELS[verdict.mode];
  const source = verdict.modeSource === 'auto' ? 'détecté' : 'choisi';
  const level = LEVEL_LABELS[verdict.level];
  const positives = verdict.hits
    .filter((hit) => hit.points > 0)
    .map((hit) => hit.reason);
  const negatives = verdict.hits
    .filter((hit) => hit.points < 0)
    .map((hit) => hit.reason);
  const infos = verdict.hits
    .filter((hit) => hit.category === 'info')
    .map((hit) => hit.reason);
  const parts = [
    `Mode ${mode} (${source}). Niveau de preuve ${level} ` +
      `(${verdict.score} points, ${verdict.hits.length} règles).`,
    `Points forts : ${list(positives)}.`,
    `Points faibles : ${list(negatives)}.`,
  ];
  if (infos.length > 0) parts.push(`À noter : ${list(infos)}.`);
  return parts.join(' ');
}

function signed(points: number): string {
  return points > 0 ? `+${points}` : String(points);
}

function wrapIndented(text: string, width: number, prefix: string): string[] {
  const available = Math.max(width - prefix.length, HANGING);
  return wrap(text, available).map((line, index) =>
    index === 0 ? `${prefix}${line}` : `${' '.repeat(prefix.length)}${line}`,
  );
}

function bullets(items: string[], width: number): string[] {
  return items.flatMap((item) => wrapIndented(item, width, '  - '));
}

const TITLE = 'LE VÉRIFICATEUR · Musée des Mémoires du Futur';

/** POST /verifier and the curl view of one analysis: never over `width`. */
export function renderVerdictText(verdict: Verdict, width = 80): string {
  const lines: string[] = [];
  lines.push(...wrap(TITLE, width), '='.repeat(Math.min(TITLE.length, width)));
  lines.push(
    ...wrap(
      `Mode : ${MODE_LABELS[verdict.mode]} ` +
        `(${verdict.modeSource === 'auto' ? 'détecté' : 'choisi'})`,
      width,
    ),
    ...wrap(
      `Niveau de preuve : ${LEVEL_LABELS[verdict.level]} ` +
        `(${verdict.score} points)`,
      width,
    ),
    ...wrap(`Statut : ${STATUS_LABELS[verdict.status]}`, width),
    ...wrap(`Sources citées : ${verdict.citedSources} (non contrôlées)`, width),
    '',
  );
  lines.push(
    ...wrap(
      verdict.hits.length === 0 ? 'Règles déclenchées : aucune' : 'Règles déclenchées',
      width,
    ),
  );
  for (const hit of verdict.hits) {
    lines.push(
      ...wrapIndented(hit.reason, width, `  [${signed(hit.points)}] ${hit.id}  `),
    );
  }
  lines.push('', ...wrap('Ce qui aiderait', width), ...bullets(verdict.toHelp, width));
  lines.push(
    '',
    ...wrap("Ce que nous n'avons pas pu vérifier", width),
    ...bullets(verdict.notChecked, width),
    '',
    ...wrap(verdict.explanation, width),
    '',
    ...wrap(WARNING_SENTENCE, width),
    ...wrap(HIGH_LEVEL_SENTENCE, width),
    ...wrap(DISCLAIMER, width),
  );
  return `${lines.join('\n')}\n`;
}

/** GET /methode without Accept: text/html: the method, in 80 columns. */
export function renderMethodText(
  method: MethodInfo,
  base: string,
  width = 80,
): string {
  const title = 'LE VÉRIFICATEUR · Comment marche le Vérificateur ?';
  const lines: string[] = [...wrap(title, width), '='.repeat(Math.min(title.length, width))];
  lines.push(
    ...wrap(
      'Deux modes : passé (niveau de preuve) et futur (plausibilité). Le mode se ' +
        "détecte par phrase : une année après 2026 = futur, quelle que soit la " +
        'conjugaison ; sans année, seuls les marqueurs de futur comptent. Le ' +
        'conditionnel (-rait) n\'est pas un marqueur.',
      width,
    ),
    '',
    ...wrap('Règles et points', width),
  );
  for (const rule of method.rules) {
    lines.push(
      ...wrapIndented(
        `${rule.id} [${rule.mode}] ${rule.label}`,
        width,
        '  - ',
      ),
    );
  }
  lines.push(
    '',
    ...wrap('Seuils', width),
    ...wrap(`Passé : faible ${method.thresholds.past.low}, moyen ` +
      `${method.thresholds.past.medium}, élevé ${method.thresholds.past.high}.`, width),
    ...wrap(`Futur : faible ${method.thresholds.future.low}, moyen ` +
      `${method.thresholds.future.medium}, élevé ${method.thresholds.future.high}.`, width),
    '',
    ...wrap('Assistance IA', width),
    ...wrap(`Modèle : ${method.model ?? 'aucun pour l\'instant'}.`, width),
    ...wrap(
      `Appels par analyse : ${method.aiCallsPerAnalysis.web} sur le web, ` +
        `${method.aiCallsPerAnalysis.curl} en curl.`,
      width,
    ),
  );
  for (const line of method.dataHandling) lines.push(...wrapIndented(line, width, '  - '));
  lines.push('', ...wrap('En curl', width));
  lines.push(
    ...wrapIndented(
      `curl --data-urlencode "texte=..." ${base}/verifier ` +
        '[--data "mode=passe|futur"]',
      width,
      '  $ ',
    ),
    '',
    ...wrap('Limites connues', width),
  );
  for (const line of method.limits) lines.push(...wrapIndented(line, width, '  - '));
  lines.push('', ...wrap(WARNING_SENTENCE, width), ...wrap(HIGH_LEVEL_SENTENCE, width));
  return `${lines.join('\n')}\n`;
}

/** GET /registre without Accept: text/html: the pending claims, 80 columns. */
export function renderRegistreText(
  entries: RegistreEntry[],
  width = 80,
): string {
  const title = 'LE VÉRIFICATEUR · Registre';
  const lines: string[] = [
    ...wrap(title, width),
    '='.repeat(Math.min(title.length, width)),
    ...wrap('Registre temporaire (non conservé au redémarrage).', width),
    ...wrap(
      `En attente, les plus récentes d'abord (${entries.length}, max 50).`,
      width,
    ),
    ...wrap('Séparé des œuvres du musée : aucun lien vers /expo.', width),
  ];
  if (entries.length === 0) {
    lines.push('', ...wrap("Aucune analyse enregistrée pour l'instant.", width));
  }
  for (const entry of entries) {
    lines.push(
      '',
      ...wrap(
        `${entry.createdAt} · ${MODE_LABELS[entry.mode]} · ` +
          `${LEVEL_LABELS[entry.level]} · ${STATUS_LABELS[entry.status]} · ` +
          `${entry.channel} · ${entry.count} fois`,
        width,
      ),
    );
    if (entry.ruleIds.length > 0) {
      lines.push(
        ...wrapIndented(`Règles : ${entry.ruleIds.join(', ')}`, width, '  '),
      );
    }
    lines.push(...wrapIndented(`« ${entry.excerpt} »`, width, '  '));
  }
  lines.push(
    '',
    ...wrap(
      'Effacement administrateur : DELETE /api/registre avec ADMIN_TOKEN.',
      width,
    ),
  );
  return `${lines.join('\n')}\n`;
}
