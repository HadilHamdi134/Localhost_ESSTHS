// A sliding-window limiter per key (the client IP). The clock is injected.
export interface Limiter {
  /** True when the request is allowed (and counted). */
  take(key: string): boolean;
}

export interface LimiterOptions {
  limit?: number;
  windowMs?: number;
  now?: () => number;
}

const MAX_KEYS = 5000;

export function createLimiter(options: LimiterOptions = {}): Limiter {
  const limit = options.limit ?? 10;
  const windowMs = options.windowMs ?? 60_000;
  const now = options.now ?? Date.now;
  const hits = new Map<string, number[]>();

  const recent = (times: number[], at: number): number[] =>
    times.filter((t) => at - t < windowMs);

  return {
    take(key) {
      const at = now();
      if (hits.size > MAX_KEYS) {
        for (const [k, times] of hits) {
          if (recent(times, at).length === 0) hits.delete(k);
        }
      }
      const times = recent(hits.get(key) ?? [], at);
      if (times.length >= limit) {
        hits.set(key, times);
        return false;
      }
      times.push(at);
      hits.set(key, times);
      return true;
    },
  };
}
