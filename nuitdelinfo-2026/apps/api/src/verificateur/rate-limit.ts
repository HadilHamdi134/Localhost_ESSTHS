// In-memory rate limit: 10 analyses per minute per IP by default. It resets
// on restart and counts per instance, which /methode says as a known limit.

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  /** Clock, injectable so tests do not wait a minute. */
  now?: () => number;
}

export interface RateLimiter {
  /** True when this call is allowed; false once the limit is reached. */
  take(key: string): boolean;
}

/** Beyond this many keys, the whole window is dropped (one instance only). */
const MAX_KEYS = 5_000;

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const now = options.now ?? Date.now;
  const calls = new Map<string, number[]>();
  return {
    take(key: string): boolean {
      const at = now();
      const recent = (calls.get(key) ?? []).filter(
        (time) => at - time < options.windowMs,
      );
      if (recent.length >= options.limit) {
        calls.set(key, recent);
        return false;
      }
      if (!calls.has(key) && calls.size >= MAX_KEYS) calls.clear();
      recent.push(at);
      calls.set(key, recent);
      return true;
    },
  };
}
