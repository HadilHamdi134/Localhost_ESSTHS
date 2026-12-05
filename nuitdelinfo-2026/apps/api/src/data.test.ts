import { describe, expect, it } from 'vitest';
import { getContent } from './data.js';

describe('data module', () => {
  it('returns a title, a tagline and sections with unique ids', () => {
    const content = getContent();
    expect(content.title).not.toBe('');
    expect(content.tagline).not.toBe('');
    expect(content.sections.length).toBeGreaterThan(0);
    const ids = content.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of content.sections) {
      expect(s.heading).not.toBe('');
      expect(s.body).not.toBe('');
    }
  });

  it('returns a copy so callers cannot mutate the source', () => {
    const a = getContent();
    a.title = 'changed';
    expect(getContent().title).not.toBe('changed');
  });
});
