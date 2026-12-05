import { describe, expect, it } from 'vitest';
import {
  box,
  centerVisible,
  curlLine,
  footer,
  heading,
  makeCtx,
  paint,
  progress,
  rule,
  stripAnsi,
  table,
  truncateVisible,
  visibleWidth,
  wrapVisible,
} from './ansi.js';
import { HOST_SPEC, problems } from './testkit.js';

const on = makeCtx(HOST_SPEC, true);
const off = makeCtx(HOST_SPEC, false);

describe('paint and widths', () => {
  it('wraps in ANSI codes, or returns the text when colour is off', () => {
    expect(paint(on, 'gold', 'x')).toBe('\u001b[1;33mx\u001b[0m');
    expect(paint(off, 'gold', 'x')).toBe('x');
    expect(paint(on, 'gold', '')).toBe('');
  });

  it('measures without ANSI codes', () => {
    const painted = paint(on, 'future', 'souvenir');
    expect(stripAnsi(painted)).toBe('souvenir');
    expect(visibleWidth(painted)).toBe(8);
  });

  it('counts box-drawing and marker characters as one column', () => {
    expect(visibleWidth('═━┃┆●○■□≈→←║▀╭╮╰╯')).toBe(17);
  });

  it('truncates with an ellipsis and never beyond the width', () => {
    expect(truncateVisible('court', 10)).toBe('court');
    const cut = truncateVisible("L’interface qui disparaît à jamais", 12);
    expect(visibleWidth(cut)).toBeLessThanOrEqual(12);
    expect(cut.endsWith('…')).toBe(true);
  });

  it('centres with the smaller half on the left', () => {
    expect(centerVisible('ab', 5)).toBe(' ab  ');
  });
});

describe('wrapVisible', () => {
  const text = 'Un texte assez long pour passer sur plusieurs lignes, avec des mots courts et longs.';

  it('wraps at the width and keeps every word', () => {
    const lines = wrapVisible(text, 20);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(visibleWidth(l)).toBeLessThanOrEqual(20);
    expect(lines.join(' ')).toBe(text);
  });

  it('splits a word longer than the width', () => {
    const lines = wrapVisible('a'.repeat(25), 10);
    expect(lines).toEqual(['a'.repeat(10), 'a'.repeat(10), 'a'.repeat(5)]);
  });

  it('returns nothing for blank text', () => {
    expect(wrapVisible('  ', 10)).toEqual([]);
  });
});

describe('frames', () => {
  it('draws a rule of exactly the context width', () => {
    expect(visibleWidth(rule(on, 'Commandes'))).toBe(80);
    expect(visibleWidth(rule(on))).toBe(80);
  });

  it('underlines a heading with ═', () => {
    const [title, line] = heading(off, 'PLAN DU MUSÉE');
    expect(title).toBe('  PLAN DU MUSÉE');
    expect(line).toBe(`  ${'═'.repeat(13)}`);
  });

  it('draws a box of the requested width with a title', () => {
    const lines = box(off, ['Salle · 2034', 'ligne'], { title: 'Œuvre' });
    expect(lines).toHaveLength(4);
    for (const l of lines) expect(visibleWidth(l)).toBe(80);
    expect(lines[0]).toContain('╭─ Œuvre ─');
    expect(problems(`${lines.join('\n')}\n`)).toEqual([]);
  });

  it('draws a table whose columns fit their content', () => {
    const lines = table(
      off,
      [{ header: 'N°', width: 3 }, { header: 'Salle' }],
      [['1', 'Numérique'], ['2', 'Santé']],
    );
    expect(lines).toHaveLength(6);
    expect(new Set(lines.map((l) => visibleWidth(l))).size).toBe(1);
    expect(lines[1]).toBe('  │ N°  │ Salle     │');
  });

  it('fills the progress bar in proportion', () => {
    const plain = (s: string): string => stripAnsi(s);
    expect(plain(progress(on, 4, 9, 36))).toBe(`[${'■'.repeat(16)}${'□'.repeat(20)}]`);
    expect(plain(progress(on, 0, 9, 10))).toBe(`[${'□'.repeat(10)}]`);
    expect(plain(progress(on, 9, 9, 10))).toBe(`[${'■'.repeat(10)}]`);
  });
});

describe('footer', () => {
  it('prints each command exactly as a person types it', () => {
    const lines = footer(off, [
      { label: 'Une salle', path: '/salle/x' },
      { label: 'Une nuance', path: '/salles?nocolor=1' },
      { label: 'Vérifier', path: '/verifier', flags: '-d "texte=Bonjour le monde, ici."' },
      { label: '← Retour', path: '/', plain: true },
    ]);
    expect(lines[0]).toMatch(/^── Commandes ─+$/);
    expect(lines.slice(1)).toEqual([
      '  # Une salle',
      `  curl -s ${HOST_SPEC}/salle/x`,
      '  # Une nuance',
      `  curl -s "${HOST_SPEC}/salles?nocolor=1"`,
      '  # Vérifier',
      `  curl -s -d "texte=Bonjour le monde, ici." ${HOST_SPEC}/verifier`,
      '  ← Retour',
      `  curl -s ${HOST_SPEC}/`,
    ]);
  });

  it('bolds commands and mutes labels, only with colour', () => {
    const lines = footer(on, [{ label: 'Une salle', path: '/salle/x' }]);
    expect(lines[1]).toContain('\u001b[90m');
    expect(lines[2]).toContain(`\u001b[1m${curlLine(on, '/salle/x')}\u001b[0m`);
    expect(footer(off, [{ label: 'x', path: '/y' }]).join('')).not.toContain('\u001b');
  });
});
