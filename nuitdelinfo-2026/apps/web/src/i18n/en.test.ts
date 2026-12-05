import { describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return [prefix];
  }
  const entries = Object.entries(obj as Record<string, unknown>);
  return entries.flatMap(([key, value]) =>
    collectKeys(value, prefix ? `${prefix}.${key}` : key),
  );
}

describe('i18n parity', () => {
  it('en has the exact same key structure as fr', () => {
    expect(collectKeys(en).sort()).toEqual(collectKeys(fr).sort());
  });
});
