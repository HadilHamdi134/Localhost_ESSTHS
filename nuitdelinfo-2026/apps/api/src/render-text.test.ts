import { describe, expect, it } from 'vitest';
import type { Content } from '@app/shared';
import { getContent } from './data.js';
import { TEXT_WIDTH, renderText, wrap } from './render-text.js';

const maxLine = (text: string) => Math.max(...text.split('\n').map((l) => l.length));

describe('renderText', () => {
  it('never exceeds 80 columns for the real content', () => {
    expect(TEXT_WIDTH).toBe(80);
    expect(maxLine(renderText(getContent()))).toBeLessThanOrEqual(80);
  });

  it('wraps long paragraphs and long unbreakable words within 80 columns', () => {
    const content: Content = {
      title: 'T '.repeat(100),
      tagline: 'word '.repeat(60),
      sections: [{ id: 'x', heading: 'H', body: 'x'.repeat(250) }],
    };
    expect(maxLine(renderText(content))).toBeLessThanOrEqual(80);
  });

  it('contains all the data from the data module (no duplicated content)', () => {
    const content = getContent();
    const text = renderText(content).replace(/\s+/g, ' ');
    expect(text).toContain(content.title);
    for (const s of content.sections) {
      expect(text).toContain(s.heading);
      expect(text).toContain(s.body.replace(/\s+/g, ' '));
    }
  });

  it('wrap handles empty input', () => {
    expect(wrap('')).toEqual([]);
  });
});
