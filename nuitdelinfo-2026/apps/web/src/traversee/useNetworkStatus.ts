import { useCallback, useEffect, useRef, useState } from 'react';
import {
  classifyProbeResult,
  CONFIRM_DELAY_MS,
  INITIAL_HYSTERESIS,
  PROBE_INTERVAL_MS,
  PROBE_TIMEOUT_MS,
  resolveNetworkDisplay,
  stepHysteresis,
} from './network';
import type {
  HysteresisState,
  NetworkSimulation,
  NetworkState,
} from './network';

async function runHealthProbe(): Promise<NetworkState> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const startedAt = performance.now();
  try {
    const res = await fetch('/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    const durationMs = performance.now() - startedAt;
    return classifyProbeResult(res.ok, durationMs);
  } catch {
    return 'offline';
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function useNetworkStatus(simulation: NetworkSimulation = null): {
  state: NetworkState;
  simulated: boolean;
} {
  const [hysteresis, setHysteresis] = useState<HysteresisState>(INITIAL_HYSTERESIS);
  const confirmTimerRef = useRef<number | null>(null);
  const probingRef = useRef(false);

  const probe = useCallback(async () => {
    if (probingRef.current) return;
    probingRef.current = true;
    try {
      const sample = await runHealthProbe();
      setHysteresis((prev) => {
        const next = stepHysteresis(prev, sample);
        if (next.pending !== null) {
          if (confirmTimerRef.current !== null) {
            window.clearTimeout(confirmTimerRef.current);
          }
          confirmTimerRef.current = window.setTimeout(() => {
            confirmTimerRef.current = null;
            void probe();
          }, CONFIRM_DELAY_MS);
        }
        return next;
      });
    } finally {
      probingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void probe();

    const intervalId = window.setInterval(() => {
      void probe();
    }, PROBE_INTERVAL_MS);

    const handleOnline = () => {
      void probe();
    };
    const handleOffline = () => {
      void probe();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void probe();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      if (confirmTimerRef.current !== null) {
        window.clearTimeout(confirmTimerRef.current);
      }
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [probe]);

  return resolveNetworkDisplay(hysteresis.current, simulation);
}
