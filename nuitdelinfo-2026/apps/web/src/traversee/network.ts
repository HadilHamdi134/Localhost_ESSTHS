export type NetworkState = 'online' | 'slow' | 'offline';
export type NetworkSimulation = 'slow' | 'offline' | null;

export const SLOW_THRESHOLD_MS = 1200;
export const PROBE_TIMEOUT_MS = 8000;
export const PROBE_INTERVAL_MS = 15000;
export const CONFIRM_DELAY_MS = 3000;

export interface HysteresisState {
  current: NetworkState;
  pending: NetworkState | null;
  pendingCount: number;
}

export const INITIAL_HYSTERESIS: HysteresisState = {
  current: 'online',
  pending: null,
  pendingCount: 0,
};

/** Classify a single /health probe by success and response duration. */
export function classifyProbeResult(ok: boolean, durationMs: number): NetworkState {
  if (!ok) return 'offline';
  if (durationMs > SLOW_THRESHOLD_MS) return 'slow';
  return 'online';
}

/**
 * Hysteresis filter: state changes only after 2 consecutive identical results
 * that differ from the current state.
 */
export function stepHysteresis(
  prev: HysteresisState,
  sample: NetworkState,
): HysteresisState {
  if (sample === prev.current) {
    return { current: prev.current, pending: null, pendingCount: 0 };
  }
  const count = prev.pending === sample ? prev.pendingCount + 1 : 1;
  if (count >= 2) {
    return { current: sample, pending: null, pendingCount: 0 };
  }
  return { current: prev.current, pending: sample, pendingCount: count };
}

/** Combine measured network state with optional demo simulation override. */
export function resolveNetworkDisplay(
  measured: NetworkState,
  simulation: NetworkSimulation,
): { state: NetworkState; simulated: boolean } {
  if (simulation !== null) {
    return { state: simulation, simulated: true };
  }
  return { state: measured, simulated: false };
}
