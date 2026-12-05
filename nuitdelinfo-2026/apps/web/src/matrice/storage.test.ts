import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { buildMessage } from './glitches';
import {
  FOUND_KEY,
  addFound,
  readFound,
  resetFound,
  sanitizeFound,
  writeFound,
} from './storage';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
    removeItem: (key: string) => {
      delete data[key];
    },
  };
}

const throwing = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

beforeEach(() => resetFound(fakeStorage()));

describe('carnet storage', () => {
  it('stores ids only, never texts', () => {
    const storage = fakeStorage();
    addFound('salle-oubli', storage);
    addFound('signal-307', storage);
    expect(JSON.parse(storage.data[FOUND_KEY] ?? '[]')).toEqual(['salle-oubli', 'signal-307']);
    expect(storage.data[FOUND_KEY]).not.toMatch(/Oubli|sixième|écrit/);
  });

  it('shows found fragments in the new language after a switch', () => {
    const storage = fakeStorage();
    addFound('archives-2047', storage);
    addFound('salle-oubli', storage);
    addFound('signal-307', storage);
    const found = readFound(storage);
    expect(buildMessage(found, fr.matrice.fragments).text).toBe("Le futur n'est pas encore écrit.");
    expect(buildMessage(found, en.matrice.fragments).text).toBe('The future is not yet written.');
    expect(fr.matrice.glitches['salle-oubli'].explanation).not.toBe(
      en.matrice.glitches['salle-oubli'].explanation,
    );
  });

  it('ignores unknown and disabled ids and removes duplicates', () => {
    expect(
      sanitizeFound(['salle-oubli', 'salle-oubli', 'inconnu', 'temoin-2019', 3, null]),
    ).toEqual(['salle-oubli']);
    const storage = fakeStorage({
      [FOUND_KEY]: JSON.stringify(['signal-307', 'signal-307', 'x', 'temoin-2019']),
    });
    expect(readFound(storage)).toEqual(['signal-307']);
  });

  it('ignores corrupted storage', () => {
    expect(readFound(fakeStorage({ [FOUND_KEY]: '{not json' }))).toEqual([]);
    expect(readFound(fakeStorage({ [FOUND_KEY]: '"salle-oubli"' }))).toEqual([]);
  });

  it('falls back to memory when localStorage throws', () => {
    expect(addFound('salle-oubli', throwing)).toEqual(['salle-oubli']);
    expect(readFound(throwing)).toEqual(['salle-oubli']);
    addFound('signal-307', throwing);
    expect(readFound(throwing)).toEqual(['salle-oubli', 'signal-307']);
  });

  it('survives a reload (new read of the same storage)', () => {
    const storage = fakeStorage();
    writeFound(['archives-2047'], storage);
    expect(readFound(storage)).toEqual(['archives-2047']);
  });

  it('reset empties the carnet', () => {
    const storage = fakeStorage();
    addFound('salle-oubli', storage);
    resetFound(storage);
    expect(readFound(storage)).toEqual([]);
    expect(storage.data[FOUND_KEY]).toBeUndefined();
    resetFound(throwing);
    expect(readFound(throwing)).toEqual([]);
  });
});
