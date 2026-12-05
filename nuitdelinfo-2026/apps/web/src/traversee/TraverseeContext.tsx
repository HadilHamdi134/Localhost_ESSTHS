import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import { quizPath } from '../routes';
import {
  INITIAL_TRAVERSEE_STATE,
  traverseeReducer,
} from './engine';
import type { EventId, TraverseeState } from './engine';
import type { NetworkSimulation } from './network';

interface TraverseeContextValue {
  state: TraverseeState;
  now: number;
  isShaking: boolean;
  networkSimulation: NetworkSimulation;
  start: () => void;
  stop: () => void;
  reset: () => void;
  trigger: (eventId: EventId) => void;
  closePause: () => void;
  setNetworkSimulation: (simulation: NetworkSimulation) => void;
}

const TraverseeContext = createContext<TraverseeContextValue | null>(null);

export function TraverseeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(traverseeReducer, INITIAL_TRAVERSEE_STATE);
  const [now, setNow] = useState(() => Date.now());
  const [networkSimulation, setNetworkSimulation] = useState<NetworkSimulation>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.ambiance = state.ambience;
  }, [state.ambience]);

  useEffect(() => {
    if (state.status !== 'running' && state.shakingUntil === null) {
      return;
    }

    const tickNow = () => {
      const current = Date.now();
      setNow(current);
      dispatch({ type: 'tick', now: current });
    };

    const intervalId = window.setInterval(tickNow, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tickNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.status, state.shakingUntil]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (state.pauseOpen && !dialog.open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      closeButtonRef.current?.focus();
    } else if (!state.pauseOpen && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [state.pauseOpen]);

  const start = useCallback(() => {
    const current = Date.now();
    setNow(current);
    dispatch({ type: 'start', now: current });
  }, []);

  const stop = useCallback(() => {
    dispatch({ type: 'stop' });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: 'reset' });
    setNetworkSimulation(null);
  }, []);

  const trigger = useCallback((eventId: EventId) => {
    const current = Date.now();
    setNow(current);
    dispatch({ type: 'trigger', eventId, now: current });
  }, []);

  const closePause = useCallback(() => {
    dispatch({ type: 'closePause' });
  }, []);

  const isShaking = state.shakingUntil !== null && now < state.shakingUntil;
  const latestEvent = state.fired[state.fired.length - 1] ?? null;
  const t = state.lang === 'en' ? en : fr;

  return (
    <TraverseeContext.Provider
      value={{
        state,
        now,
        isShaking,
        networkSimulation,
        start,
        stop,
        reset,
        trigger,
        closePause,
        setNetworkSimulation,
      }}
    >
      {state.ambience === 'tunnel' ? (
        <>
          <div aria-hidden="true" className="tunnel-lamp" />
          <div aria-hidden="true" className="tunnel-vignette" />
        </>
      ) : null}

      {children}

      {latestEvent ? (
        <div role="status" aria-live="polite" className="traversee-toast">
          {t.traversee.events[latestEvent.id]}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="pause-dialog"
        aria-labelledby="pause-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closePause();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closePause();
          }
        }}
      >
        <h2 id="pause-dialog-title" className="panel__title">
          {t.traversee.pauseTitle}
        </h2>
        <p>{t.traversee.events.pause}</p>
        <div className="actions">
          <Link
            to={quizPath}
            className="button button--primary"
            onClick={closePause}
          >
            {t.traversee.quizLink}
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            className="button button--ghost"
            onClick={closePause}
          >
            {t.traversee.pauseClose}
          </button>
        </div>
      </dialog>
    </TraverseeContext.Provider>
  );
}

export function useTraversee(): TraverseeContextValue {
  const ctx = useContext(TraverseeContext);
  if (!ctx) {
    throw new Error('useTraversee must be used inside TraverseeProvider');
  }
  return ctx;
}
