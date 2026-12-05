import { describe, expect, it } from 'vitest';
import { createLimiter } from './limiter.js';

describe('createLimiter (sliding window)', () => {
  it('allows `limit` requests per window and refuses the next', () => {
    const limiter = createLimiter({ limit: 3, windowMs: 1000, now: () => 0 });
    expect([1, 2, 3, 4].map(() => limiter.take('a'))).toEqual([true, true, true, false]);
  });

  it('slides: a request frees its place once the window has passed', () => {
    let at = 0;
    const limiter = createLimiter({ limit: 2, windowMs: 1000, now: () => at });
    limiter.take('a'); // t=0
    at = 500;
    limiter.take('a'); // t=500
    expect(limiter.take('a')).toBe(false);
    at = 1001; // the first one is out of the window
    expect(limiter.take('a')).toBe(true);
    expect(limiter.take('a')).toBe(false);
  });

  it('counts each key on its own', () => {
    const limiter = createLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    expect(limiter.take('a')).toBe(true);
    expect(limiter.take('b')).toBe(true);
    expect(limiter.take('a')).toBe(false);
  });

  it('does not count a refused request against the window', () => {
    let at = 0;
    const limiter = createLimiter({ limit: 1, windowMs: 1000, now: () => at });
    limiter.take('a');
    for (at = 100; at < 900; at += 100) expect(limiter.take('a')).toBe(false);
    at = 1001;
    expect(limiter.take('a')).toBe(true);
  });

  it('defaults to 10 per minute', () => {
    const limiter = createLimiter({ now: () => 0 });
    expect(Array.from({ length: 11 }, () => limiter.take('ip')).filter(Boolean)).toHaveLength(10);
  });
});
