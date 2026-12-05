// Data Detective in the terminal: `/expo/:id/enquete`. A pure renderer: data in,
// string out. Reading only: deciding is done in the browser.
import type {
  Enquete,
  EnqueteDecision,
  EnqueteScenario,
  EvidenceLevel,
  EvidenceResult,
  EvidenceRow,
} from '@app/shared';
import { cleanReason } from '../enquete/clean.js';
import {
  type Ctx,
  type FooterCommand,
  type Style,
  footer,
  heading,
  padVisible,
  paint,
  rule,
  truncateVisible,
  wrapVisible,
} from './ansi.js';
import { ENQUETE_SCREEN } from './strings.js';

const INDENT = '  ';

/** Colour is a second cue: the level is always written out in full. */
const LEVEL_STYLE: Record<EvidenceLevel, Style> = {
  documented: 'high',
  'to-confirm': 'mid',
  'to-check': 'low',
  unverified: 'muted',
};

/** The journal shows this many decisions in the terminal. */
export const JOURNAL_LINES = 5;

const stamp = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Paris',
});

/** « 04/12 01:12 » in Paris time, or an empty string for an unreadable date. */
export function journalStamp(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? '' : stamp.format(at).replace(', ', ' ').replace(' à ', ' ');
}

/** « 03/12/2026 » from YYYY-MM-DD, or null. */
function shortDate(iso: string | null): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null;
}

const beforeArrow = (sentence: string): string => sentence.split(' → ')[0] ?? sentence;

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** A paragraph wrapped in the 80 columns, with a hanging first-line prefix. */
function hang(first: string, rest: string, text: string, width: number): string[] {
  return wrapVisible(text, width - first.length).map((l, i) => (i === 0 ? first : rest) + l);
}

/** « 2 sites distincts → [ Documenté ] », the level written and coloured. */
function resultLine(ctx: Ctx, result: EvidenceResult): string {
  const level = paint(ctx, LEVEL_STYLE[result.level], `[ ${result.label} ]`);
  return `${beforeArrow(result.sentence)} → ${level}`;
}

function sourceLines(ctx: Ctx, rows: EvidenceRow[]): string[] {
  const out: string[] = [];
  for (const row of rows) {
    const prefix = `${INDENT}${row.n}. `;
    out.push(...hang(prefix, ' '.repeat(prefix.length), row.label, ctx.width - 2));
    const checked = shortDate(row.checkedAt);
    const facts = [
      row.domain ?? 'adresse invalide',
      checked ? `consultée le ${checked}` : 'consultation non enregistrée',
      `${row.event} : ${row.year}`,
      row.note,
    ].join(' · ');
    out.push(
      ...hang(' '.repeat(prefix.length), ' '.repeat(prefix.length), facts, ctx.width - 2).map((l) =>
        paint(ctx, row.counted ? 'muted' : 'low', l),
      ),
    );
  }
  return out;
}

function changedRow(row: EvidenceRow): string {
  return row.change === 'ajoutée'
    ? `+ ${row.label} · ${row.domain ?? row.url}`
    : `~ ${row.label} · ${row.change}`;
}

function scenarioLines(ctx: Ctx, scenario: EnqueteScenario): string[] {
  const out: string[] = [
    `${INDENT}${paint(ctx, 'gold', scenario.title.toUpperCase())} · ${lowerFirst(scenario.anomaly)}`,
  ];
  for (const row of scenario.rows.filter((r) => r.change !== null)) {
    out.push(...hang(`${INDENT}`, `${INDENT}  `, changedRow(row), ctx.width - 2));
  }
  const line = (label: string, result: EvidenceResult): string =>
    `${INDENT}${padVisible(label, 29)}${padVisible(beforeArrow(result.sentence), 25)}→ ${paint(
      ctx,
      LEVEL_STYLE[result.level],
      result.label,
    )}`;
  out.push(
    line(ENQUETE_SCREEN.initial, scenario.initial),
    line(ENQUETE_SCREEN.corrected(scenario.rule), scenario.corrected),
  );
  out.push(
    ...hang(
      `${INDENT}${ENQUETE_SCREEN.proposed} `,
      `${INDENT}`,
      scenario.correction,
      ctx.width - 2,
    ),
  );
  return out;
}

function journalLines(
  ctx: Ctx,
  enquete: Enquete,
  decisions: EnqueteDecision[],
): string[] {
  const out = [
    ...hang(INDENT, INDENT, ENQUETE_SCREEN.journal(JOURNAL_LINES), ctx.width - 2).map((l) =>
      paint(ctx, 'gold', l),
    ),
  ];
  const shown = decisions.slice(0, JOURNAL_LINES);
  if (shown.length === 0) out.push(`${INDENT}${paint(ctx, 'muted', ENQUETE_SCREEN.noDecision)}`);
  for (const d of shown) {
    const scenario = enquete.scenarios.find((s) => s.id === d.scenario)?.title ?? d.scenario;
    const choice = ENQUETE_SCREEN.choices[d.choice] ?? d.choice;
    out.push(`${INDENT}${[journalStamp(d.at), scenario, choice].filter(Boolean).join(' · ')}`);
    // One logical line: whatever the store holds, cleaned again before printing.
    const reason = cleanReason(d.reason);
    out.push(...hang('    « ', '      ', `${reason} »`, ctx.width - 2).map((l) => paint(ctx, 'muted', l)));
  }
  return out;
}

/**
 * `/expo/:id/enquete`: the rule, the sources, three replayed anomalies and the
 * journal. Every line fits the 80 columns; no address is printed but the
 * footer commands.
 */
export function renderEnquete(ctx: Ctx, enquete: Enquete, decisions: EnqueteDecision[]): string {
  const { exhibit } = enquete;
  const title = `ENQUÊTE · ${exhibit.title.toUpperCase()} (${exhibit.year})`;
  const out: string[] = [
    ...heading(ctx, truncateVisible(title, ctx.width - 4)),
    ...wrapVisible(ENQUETE_SCREEN.lead, ctx.width - 4).map((l) => INDENT + l),
    '',
    `${INDENT}${paint(ctx, 'gold', ENQUETE_SCREEN.result)} ${resultLine(ctx, enquete.result)}`,
    '',
    INDENT + paint(ctx, 'gold', ENQUETE_SCREEN.ruleHeading),
  ];
  enquete.rule.forEach((sentence, i) => {
    out.push(...hang(`${INDENT}${i + 1}. `, '     ', sentence, ctx.width - 2));
  });
  out.push('', INDENT + paint(ctx, 'gold', ENQUETE_SCREEN.sources), ...sourceLines(ctx, enquete.rows));
  out.push('', INDENT + paint(ctx, 'gold', ENQUETE_SCREEN.limits));
  for (const limit of enquete.limits) out.push(...hang(`${INDENT}• `, '    ', limit, ctx.width - 2));
  out.push('', rule(ctx, ENQUETE_SCREEN.replay), '');
  for (const scenario of enquete.scenarios) out.push(...scenarioLines(ctx, scenario), '');
  out.push(...journalLines(ctx, enquete, decisions), '');
  const commands: FooterCommand[] = [
    { label: "Revenir à l'œuvre", path: `/expo/${exhibit.id}` },
    { label: 'Toutes les commandes', path: '/aide' },
  ];
  out.push(...footer(ctx, commands));
  return `${out.join('\n')}\n`;
}
