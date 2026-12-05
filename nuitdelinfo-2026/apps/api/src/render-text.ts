import type { Content } from '@app/shared';

export const TEXT_WIDTH = 80;

/** Greedy word wrap. Words longer than `width` are split. */
export function wrap(text: string, width: number = TEXT_WIDTH): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let rest = word;
    while (rest.length > width) {
      if (line) {
        lines.push(line);
        line = '';
      }
      lines.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    if (!line) line = rest;
    else if (line.length + 1 + rest.length <= width) line += ` ${rest}`;
    else {
      lines.push(line);
      line = rest;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function heading(text: string, underline: string, width: number): string[] {
  const lines = wrap(text, width);
  const length = Math.max(...lines.map((l) => l.length), 0);
  return [...lines, underline.repeat(length)];
}

/** Renders the content as plain text, no line longer than `width`. */
export function renderText(content: Content, width: number = TEXT_WIDTH): string {
  const out: string[] = [
    ...heading(content.title, '=', width),
    '',
    ...wrap(content.tagline, width),
  ];
  for (const section of content.sections) {
    out.push('', ...heading(section.heading, '-', width), ...wrap(section.body, width));
  }
  return `${out.join('\n')}\n`;
}
