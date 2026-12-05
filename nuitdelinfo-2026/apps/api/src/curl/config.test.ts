import { describe, expect, it } from 'vitest';
import { readPublicUrl } from './config.js';

const production = (publicUrl?: string): NodeJS.ProcessEnv => ({
  NODE_ENV: 'production',
  ...(publicUrl === undefined ? {} : { PUBLIC_URL: publicUrl }),
});

describe('readPublicUrl', () => {
  it('accepts a valid https origin in production', () => {
    for (const url of ['https://musee.example.com', 'https://p01--musee--9xkq2m4h7v.code.run']) {
      expect(readPublicUrl(production(url))).toBe(url);
    }
  });

  it('rejects a missing or empty value in production', () => {
    expect(() => readPublicUrl(production())).toThrow(/PUBLIC_URL is required/);
    expect(() => readPublicUrl(production('  '))).toThrow(/PUBLIC_URL is required/);
  });

  it('rejects a path, a trailing slash, http, a query and garbage', () => {
    const bad = [
      'https://musee.example.com/',
      'https://musee.example.com/accueil',
      'https://musee.example.com?x=1',
      'http://musee.example.com',
      'https://user:pw@musee.example.com',
      'musee.example.com',
    ];
    for (const url of bad) {
      expect(() => readPublicUrl(production(url)), url).toThrow(/https origin/);
    }
  });

  it('does not require it in dev and tests (the Host header is used)', () => {
    expect(readPublicUrl({})).toBeUndefined();
    expect(readPublicUrl({ NODE_ENV: 'development' })).toBeUndefined();
    expect(readPublicUrl({ NODE_ENV: 'test', PUBLIC_URL: 'nonsense' })).toBeUndefined();
  });
});
