import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';
import { CROSSING_SPEED } from '../matrice/glitches';
import { quizPath } from '../routes';
import { CROSSING_DURATION_MS } from '../traversee/engine';
import type { EventId } from '../traversee/engine';
import { useTraversee } from '../traversee/TraverseeContext';

const DEMO_EVENT_IDS: readonly EventId[] = [
  'depart',
  'remous',
  'tunnel',
  'pause',
  'controle',
  'retour',
  'sortie',
];

function formatElapsed(ms: number): string {
  const clamped = Math.max(0, Math.min(CROSSING_DURATION_MS, ms));
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function TraverseePage() {
  const t = useT();
  useDocumentTitle(t.traversee.title);
  const {
    state,
    now,
    start,
    stop,
    reset,
    trigger,
    networkSimulation,
    setNetworkSimulation,
  } = useTraversee();

  const elapsedMs =
    state.status === 'finished'
      ? CROSSING_DURATION_MS
      : state.startedAt !== null && state.status === 'running'
        ? Math.min(CROSSING_DURATION_MS, Math.max(0, now - state.startedAt))
        : 0;

  return (
    <section className="section traversee-page">
      <h1 className="page-title">{t.traversee.title}</h1>
      <p className="section__intro">{t.traversee.intro}</p>

      <div className="actions">
        {state.status === 'idle' ? (
          <button type="button" className="button button--primary" onClick={start}>
            {t.traversee.start}
          </button>
        ) : state.status === 'running' ? (
          <button type="button" className="button button--ghost" onClick={stop}>
            {t.traversee.stop}
          </button>
        ) : (
          <button type="button" className="button button--primary" onClick={reset}>
            {t.traversee.restart}
          </button>
        )}
        <Link to={quizPath} className="button button--ghost">
          {t.traversee.quizLink}
        </Link>
      </div>

      <details className="panel traversee-demo">
        <summary>{t.traversee.demo.title}</summary>
        <p className="panel__lead">{t.traversee.demo.help}</p>
        <div className="traversee-demo__events">
          {DEMO_EVENT_IDS.map((eventId) => (
            <button
              key={eventId}
              type="button"
              className="button button--ghost"
              onClick={() => trigger(eventId)}
            >
              {t.traversee.demo.events[eventId]}
            </button>
          ))}
        </div>
        <div className="actions traversee-demo__network">
          <button
            type="button"
            className="button button--ghost"
            aria-pressed={networkSimulation === 'slow'}
            onClick={() => setNetworkSimulation('slow')}
          >
            {t.traversee.demo.slow}
          </button>
          <button
            type="button"
            className="button button--ghost"
            aria-pressed={networkSimulation === 'offline'}
            onClick={() => setNetworkSimulation('offline')}
          >
            {t.traversee.demo.offline}
          </button>
          <button
            type="button"
            className="button button--ghost"
            aria-pressed={networkSimulation === null}
            onClick={() => setNetworkSimulation(null)}
          >
            {t.traversee.demo.real}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={reset}
          >
            {t.traversee.demo.reset}
          </button>
        </div>
      </details>

      <div className="panel">
        <div className="traversee-progress__header">
          <label htmlFor="traversee-progress" className="traversee-progress__label">
            {t.traversee.progressLabel}
          </label>
          <span className="traversee-progress__time">
            {formatElapsed(elapsedMs)} / 3:00
          </span>
        </div>
        <progress
          id="traversee-progress"
          className="traversee-progress__bar"
          value={elapsedMs}
          max={CROSSING_DURATION_MS}
        />
      </div>

      {state.status === 'finished' ? (
        <section className="panel">
          <h2 className="panel__title">{t.traversee.summaryTitle}</h2>
          <p>{t.traversee.summaryText}</p>
        </section>
      ) : null}

      <section className="panel" aria-live="polite">
        <h2 className="panel__title">{t.traversee.logTitle}</h2>
        {state.fired.length === 0 ? (
          <p className="panel__lead">{t.traversee.logEmpty}</p>
        ) : (
          <ul className="traversee-log">
            {state.fired.map((entry) => {
              const offsetMs =
                state.startedAt !== null ? Math.max(0, entry.at - state.startedAt) : 0;
return (                <Fragment key={`${entry.id}-${entry.at}`}>                  <li className="traversee-log__item">                    <span className="traversee-log__time">{formatElapsed(offsetMs)}</span>                    <span>{t.traversee.events[entry.id]}</span>                  </li>                  {entry.id === 'tunnel' && CROSSING_SPEED === 'demo' ? (                    <li className="traversee-log__item">                      <span className="traversee-log__time">{t.matrice.signalLine.time}</span>                      <span>{t.matrice.signalLine.text}</span>                    </li>                  ) : null}                </Fragment>              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
