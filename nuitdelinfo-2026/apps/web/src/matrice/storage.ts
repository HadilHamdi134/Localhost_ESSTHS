// Progress of the carnet: glitch ids only, never texts, so a language switch
// shows the found explanations in the new language.
import { ENABLED_GLITCHES, isGlitchId } from './glitches';
import type { Enabled, GlitchId } from './glitches';

export const FOUND_KEY = 'matrice.found';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

let memoryFound: GlitchId[] = [];
const listeners = new Set<() => void>();

function getLocalStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Drops unknown or disabled ids and duplicates. */
export function sanitizeFound(raw: unknown, enabled: Enabled = ENABLED_GLITCHES): GlitchId[] {
  if (!Array.isArray(raw)) return [];
  const result: GlitchId[] = [];
  for (const value of raw) {
    if (isGlitchId(value) && enabled.includes(value) && !result.includes(value)) {
      result.push(value);
    }
  }
  return result;
}

export function readFound(
  storage: StorageLike | null = getLocalStorage(),
  enabled: Enabled = ENABLED_GLITCHES,
): GlitchId[] {
  if (!storage) return sanitizeFound(memoryFound, enabled);
  try {
    const raw = storage.getItem(FOUND_KEY);
    if (raw === null) return sanitizeFound(memoryFound, enabled);
    return sanitizeFound(JSON.parse(raw) as unknown, enabled);
  } catch {
    return sanitizeFound(memoryFound, enabled);
  }
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function writeFound(
  ids: readonly GlitchId[],
  storage: StorageLike | null = getLocalStorage(),
): void {
  memoryFound = sanitizeFound(ids, ids);
  try {
    storage?.setItem(FOUND_KEY, JSON.stringify(memoryFound));
  } catch {
    // The in-memory set keeps the progress for this visit.
  }
  notify();
}

export function addFound(
  id: GlitchId,
  storage: StorageLike | null = getLocalStorage(),
  enabled: Enabled = ENABLED_GLITCHES,
): GlitchId[] {
  const next = sanitizeFound([...readFound(storage, enabled), id], enabled);
  writeFound(next, storage);
  return next;
}

export function resetFound(storage: StorageLike | null = getLocalStorage()): void {
  memoryFound = [];
  try {
    storage?.removeItem(FOUND_KEY);
  } catch {
    // Nothing else to clear.
  }
  notify();
}

export function subscribeFound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
