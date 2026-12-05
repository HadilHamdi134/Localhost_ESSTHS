import { describe, expect, it } from 'vitest';
import { LANG_STORAGE_KEY, readStoredLang, storeLang } from './LanguageContext';
import { en } from './en';
import { fr } from './fr';

const fake = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
};

describe('the saved language', () => {
  it('defaults to French: nothing saved, no storage, or garbage', () => {
    expect(readStoredLang(fake())).toBe('fr');
    expect(readStoredLang(null)).toBe('fr');
    expect(readStoredLang(fake({ [LANG_STORAGE_KEY]: 'de' }))).toBe('fr');
  });

  it('reads and writes fr and en under the key "lang"', () => {
    const storage = fake();
    storeLang('en', storage);
    expect(storage.data).toEqual({ lang: 'en' });
    expect(readStoredLang(storage)).toBe('en');
    storeLang('fr', storage);
    expect(readStoredLang(storage)).toBe('fr');
  });

  it('survives a storage that throws (private mode, quota)', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(readStoredLang(broken)).toBe('fr');
    expect(() => storeLang('en', broken)).not.toThrow();
  });
});

describe('the toggle strings', () => {
  it('exist in both languages', () => {
    expect(fr.langToggle.hint).toBe('passer le site en anglais');
    expect(en.langToggle.hint).toBe('switch the site to French');
  });
});
