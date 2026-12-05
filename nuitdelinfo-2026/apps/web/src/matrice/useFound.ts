import { useSyncExternalStore } from 'react';
import { readFound, subscribeFound } from './storage';
import type { GlitchId } from './glitches';

let cache: readonly GlitchId[] = [];
let cacheKey = '';

function getSnapshot(): readonly GlitchId[] {
  const next = readFound();
  const key = next.join(',');
  if (key !== cacheKey) {
    cacheKey = key;
    cache = next;
  }
  return cache;
}

/** Found glitch ids, live: the footer counter and the carnet stay in sync. */
export function useFound(): readonly GlitchId[] {
  return useSyncExternalStore(subscribeFound, getSnapshot, getSnapshot);
}
