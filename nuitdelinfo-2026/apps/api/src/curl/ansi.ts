// The ANSI kit: colours, widths, wrapping, frames, tables. Pure functions.
// Every width is measured with string-width, so ANSI codes never count.
import stringWidth from 'string-width';

export const WIDTH = 80;

export interface Ctx {
  /** Base URL printed in commands, no trailing slash. */
  base: string;
  /** ANSI colours on (default) or off (?nocolor=1). */
  color: boolean;
  width: number;
}

export function makeCtx(base: string, color = true): Ctx {
  return { base, color, width: WIDTH };
}

/** The palette: ANSI 16 colours only. Faint is paired with grey. */
const CODES = {
  gold: '1;33',
  frame: '34',
  muted: '90',
  command: '1',
  bold: '1',
  future: '2;90',
  documented: '32',
  projected: '36',
  fiction: '35',
  unverified: '33',
  low: '31',
  mid: '33',
  high: '32',
} as const;

export type Style = keyof typeof CODES;

const ESC = '\u001b';
const ANSI_PATTERN = new RegExp(`${ESC}\\[[0-9;]*m`, 'g');

export function paint(ctx: Ctx, style: Style, text: string): string {
  if (!ctx.color || text === '') return text;
  return `${ESC}[${CODES[style]}m${text}${ESC}[0m`;
}

export function stripAnsi(s: string): string {
  return s.replace(ANSI_PATTERN, '');
}

export function visibleWidth(s: string): number {
  return stringWidth(s);
}

export function padVisible(s: string, n: number): string {
  const gap = n - visibleWidth(s);
  return gap > 0 ? s + ' '.repeat(gap) : s;
}

/** Centres `s` in `n` columns (left side gets the smaller half). */
export function centerVisible(s: string, n: number): string {
  const gap = Math.max(0, n - visibleWidth(s));
  const left = Math.floor(gap / 2);
  return ' '.repeat(left) + s + ' '.repeat(gap - left);
}

/** Cuts a plain string to `n` columns, ending with an ellipsis if cut. */
export function truncateVisible(s: string, n: number): string {
  if (visibleWidth(s) <= n) return s;
  if (n < 1) return '';
  let out = '';
  for (const ch of s) {
    if (visibleWidth(out + ch) + 1 > n) break;
    out += ch;
  }
  return `${out.trimEnd()}…`;
}

/** Greedy word wrap on plain text. Overlong words are split. */
export function wrapVisible(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/[ \n]+/).filter(Boolean)) {
    let rest = word;
    while (visibleWidth(rest) > width) {
      if (line) {
        lines.push(line);
        line = '';
      }
      let cut = '';
      for (const ch of rest) {
        if (visibleWidth(cut + ch) > width) break;
        cut += ch;
      }
      if (cut === '') break;
      lines.push(cut);
      rest = rest.slice(cut.length);
    }
    if (!line) line = rest;
    else if (visibleWidth(line) + 1 + visibleWidth(rest) <= width) line += ` ${rest}`;
    else {
      lines.push(line);
      line = rest;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** A horizontal rule, optionally titled: "── Commandes ───…". */
export function rule(ctx: Ctx, title?: string): string {
  const head = title ? `── ${title} ` : '';
  return paint(ctx, 'frame', head + '─'.repeat(Math.max(0, ctx.width - visibleWidth(head))));
}

/** A gold screen title underlined with ═══, indented by two. */
export function heading(ctx: Ctx, title: string): string[] {
  return [
    `  ${paint(ctx, 'gold', title)}`,
    `  ${paint(ctx, 'frame', '═'.repeat(visibleWidth(title)))}`,
  ];
}

export interface BoxOptions {
  title?: string;
  /** Total width including both borders (default 78). */
  width?: number;
  frame?: Style;
}

/** A rounded box. Lines must already fit the inner width (width - 4). */
export function box(ctx: Ctx, lines: string[], options: BoxOptions = {}): string[] {
  const width = options.width ?? 78;
  const style = options.frame ?? 'frame';
  const edge = (s: string): string => paint(ctx, style, s);
  const head = options.title ? `─ ${options.title} ` : '';
  const top = `╭${head}${'─'.repeat(width - 2 - visibleWidth(head))}╮`;
  const body = lines.map((l) => `${edge('│')} ${padVisible(l, width - 4)} ${edge('│')}`);
  return [edge(top), ...body, edge(`╰${'─'.repeat(width - 2)}╯`)].map((l) => `  ${l}`);
}

export interface Column {
  header: string;
  /** Minimum content width. */
  width?: number;
}

/** A framed table. Cells may contain ANSI codes. Indented by two. */
export function table(ctx: Ctx, columns: Column[], rows: string[][]): string[] {
  const widths = columns.map((c, i) =>
    Math.max(c.width ?? 0, visibleWidth(c.header), ...rows.map((r) => visibleWidth(r[i] ?? ''))),
  );
  const edge = (s: string): string => paint(ctx, 'frame', s);
  const line = (left: string, mid: string, right: string): string =>
    edge(left + widths.map((w) => '─'.repeat(w + 2)).join(mid) + right);
  const row = (cells: string[]): string =>
    edge('│') +
    widths.map((w, i) => ` ${padVisible(cells[i] ?? '', w)} `).join(edge('│')) +
    edge('│');
  return [
    line('┌', '┬', '┐'),
    row(columns.map((c) => paint(ctx, 'bold', c.header))),
    line('├', '┼', '┤'),
    ...rows.map(row),
    line('└', '┴', '┘'),
  ].map((l) => `  ${l}`);
}

/** "[■■■□□□]": gold filled cells, muted empty cells. */
export function progress(ctx: Ctx, step: number, total: number, cells = 36): string {
  const ratio = total > 0 ? step / total : 0;
  const filled = Math.min(cells, Math.max(0, Math.round(cells * ratio)));
  return `[${paint(ctx, 'gold', '■'.repeat(filled))}${paint(ctx, 'muted', '□'.repeat(cells - filled))}]`;
}

export interface FooterCommand {
  /** Printed above the command, after "# " unless `plain`. */
  label: string;
  /** Path from the base URL, e.g. "/salles". Omit for a note without command. */
  path?: string;
  /** Extra curl arguments before the URL, e.g. `-d "texte=..."`. */
  flags?: string;
  /** Print the label as is, without "# " (navigation lines). */
  plain?: boolean;
}

/** A `curl` command exactly as a person would type it. */
export function curlLine(ctx: Ctx, path: string, flags?: string): string {
  const url = `${ctx.base}${path}`;
  const target = /[?&]/.test(url) ? `"${url}"` : url;
  return `curl -s${flags ? ` ${flags}` : ''} ${target}`;
}

/** "── Commandes ──" and the next steps, each a copy-pasteable curl line. */
export function footer(ctx: Ctx, commands: FooterCommand[]): string[] {
  const out = [rule(ctx, 'Commandes')];
  for (const c of commands) {
    const bare = c.plain || c.path === undefined;
    const label = truncateVisible(bare ? c.label : `# ${c.label}`, ctx.width - 4);
    out.push(`  ${paint(ctx, 'muted', label)}`);
    if (c.path !== undefined) {
      out.push(`  ${paint(ctx, 'command', curlLine(ctx, c.path, c.flags))}`);
    }
  }
  return out;
}
