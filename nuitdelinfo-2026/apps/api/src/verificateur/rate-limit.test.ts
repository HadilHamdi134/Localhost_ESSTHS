import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit.js';

describe('createRateLimiter', () => {
  it('allows up to the limit, then refuses', () => {
    const clock = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => clock });
    expect(limiter.take('1.2.3.4')).toBe(true);
    expect(limiter.take('1.2.3.4')).toBe(true);
    expect(limiter.take('1.2.3.4')).toBe(false);
  });

  it('counts each key separately', () => {
    const clock = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => clock });
    expect(limiter.take('1.2.3.4')).toBe(true);
    expect(limiter.take('5.6.7.8')).toBe(true);
    expect(limiter.take('1.2.3.4')).toBe(false);
  });

  it('allows again once the window has passed', () => {
    let clock = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => clock });
    expect(limiter.take('1.2.3.4')).toBe(true);
    expect(limiter.take('1.2.3.4')).toBe(false);
    clock = 60_000;
    expect(limiter.take('1.2.3.4')).toBe(true);
  });
});
