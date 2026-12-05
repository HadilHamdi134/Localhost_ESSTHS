import { describe, expect, it } from 'vitest';
import {
  classifyProbeResult,
  INITIAL_HYSTERESIS,
  PROBE_TIMEOUT_MS,
  resolveNetworkDisplay,
  stepHysteresis,
} from './network';

describe('classifyProbeResult', () => {
  it('classifies <= 1200 ms ok responses as online', () => {
    expect(classifyProbeResult(true, 0)).toBe('online');
    expect(classifyProbeResult(true, 1200)).toBe('online');
  });

  it('classifies > 1200 ms ok responses as slow', () => {
    expect(classifyProbeResult(true, 1201)).toBe('slow');
    expect(classifyProbeResult(true, 3500)).toBe('slow');
  });

  it('classifies failed or timed-out probes as offline', () => {
    expect(classifyProbeResult(false, 50)).toBe('offline');
    expect(classifyProbeResult(false, PROBE_TIMEOUT_MS)).toBe('offline');
  });
});

describe('stepHysteresis', () => {
  it('does not change state after a single differing sample', () => {
    const afterOne = stepHysteresis(INITIAL_HYSTERESIS, 'slow');
    expect(afterOne.current).toBe('online');
    expect(afterOne.pending).toBe('slow');
    expect(afterOne.pendingCount).toBe(1);
  });

  it('changes state only after 2 consecutive identical differing samples', () => {
    const first = stepHysteresis(INITIAL_HYSTERESIS, 'offline');
    expect(first.current).toBe('online');

    const second = stepHysteresis(first, 'offline');
    expect(second.current).toBe('offline');
    expect(second.pending).toBeNull();
    expect(second.pendingCount).toBe(0);
  });

  it('resets pending count if a sample returns to current state or switches target', () => {
    const firstSlow = stepHysteresis(INITIAL_HYSTERESIS, 'slow');
    const backToOnline = stepHysteresis(firstSlow, 'online');
    expect(backToOnline.current).toBe('online');
    expect(backToOnline.pending).toBeNull();

    const firstOffline = stepHysteresis(firstSlow, 'offline');
    expect(firstOffline.current).toBe('online');
    expect(firstOffline.pending).toBe('offline');
    expect(firstOffline.pendingCount).toBe(1);
  });
});

describe('resolveNetworkDisplay', () => {
  it('returns measured state when no simulation is active', () => {
    expect(resolveNetworkDisplay('slow', null)).toEqual({
      state: 'slow',
      simulated: false,
    });
  });

  it('overrides measured state when simulation is active', () => {
    expect(resolveNetworkDisplay('online', 'offline')).toEqual({
      state: 'offline',
      simulated: true,
    });
    expect(resolveNetworkDisplay('offline', 'slow')).toEqual({
      state: 'slow',
      simulated: true,
    });
  });
});
