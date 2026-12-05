// /expo/:id/enquete: « Pourquoi ce statut ? ». The evidence, the rule and three
// anomalies replayed on a copy of the data.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type {
  DecisionChoice,
  Enquete,
  EnqueteDecision,
  EnqueteScenario,
  EvidenceRow,
  ScenarioId,
} from '@app/shared';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { NotFoundPage } from '../pages/NotFoundPage';
import { exhibitPath } from '../routes';
import { ApiError, NetworkError, fetchDecisions, fetchEnquete, postDecision } from './api';
import { hasEnquete } from './config';
import { EvidenceLevelBadge } from './EvidenceLevelBadge';
import {
  CHOICE_LABELS,
  REASON_MAX,
  beforeArrow,
  isHttpLink,
  journalSummary,
  parisTime,
  reasonOk,
  shortDate,
  statusChanged,
  typedLength,
} from './format';
import { strings } from './strings';
import './enquete.css';

type Load =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; enquete: Enquete };

export function EnquetePage() {
  const { id = '' } = useParams();
  return hasEnquete(id) ? <EnqueteView id={id} /> : <NotFoundPage />;
}

function EnqueteView({ id }: { id: string }) {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<ScenarioId | null>(null);
  const [journal, setJournal] = useState<EnqueteDecision[] | 'loading' | 'error'>('loading');
  useDocumentTitle(load.kind === 'ready' ? strings.title(load.enquete.exhibit.title, load.enquete.exhibit.year) : strings.pageTitle);

  useEffect(() => {
    const controller = new AbortController();
    setLoad({ kind: 'loading' });
    fetchEnquete(id, controller.signal).then(
      (enquete) => setLoad({ kind: 'ready', enquete }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setLoad({
          kind: 'error',
          message: error instanceof NetworkError ? strings.needsNetwork : strings.serverError,
        });
      },
    );
    return () => controller.abort();
  }, [id, attempt]);

  // The journal is read from the server, so a reload shows it again.
  useEffect(() => {
    const controller = new AbortController();
    setJournal('loading');
    fetchDecisions(id, controller.signal).then(
      (decisions) => setJournal(decisions),
      () => {
        if (!controller.signal.aborted) setJournal('error');
      },
    );
    return () => controller.abort();
  }, [id, attempt]);

  if (load.kind !== 'ready') {
    return (
      <article className="enquete" lang="fr">
        <p className="enquete__back">
          <Link to={exhibitPath(id)}>{strings.back}</Link>
        </p>
        {load.kind === 'loading' ? (
          <p className="enquete__status" role="status">
            {strings.loading}
          </p>
        ) : (
          <div className="enquete__status" role="alert">
            <p>{load.message}</p>
            <button type="button" className="button" onClick={() => setAttempt((n) => n + 1)}>
              {strings.retry}
            </button>
          </div>
        )}
      </article>
    );
  }

  const { enquete } = load;
  const scenario = enquete.scenarios.find((s) => s.id === selected) ?? null;

  return (
    <article className="enquete" lang="fr">
      <header>
        <p className="enquete__back">
          <Link to={exhibitPath(enquete.exhibit.id)}>{strings.back}</Link>
        </p>
        <h1 className="page-title enquete__title">
          {strings.title(enquete.exhibit.title, enquete.exhibit.year)}
        </h1>
        <p className="enquete__lead">{strings.lead}</p>
      </header>

      <section className="panel" aria-labelledby="enquete-resultat">
        <h2 id="enquete-resultat" className="panel__title">
          {strings.resultHeading}
        </h2>
        <p className="enquete__result">
          <span className="enquete__result-label">{strings.resultLabel}</span>
          <span className="enquete__result-text">{beforeArrow(enquete.result.sentence)} →</span>
          <EvidenceLevelBadge level={enquete.result.level} />
        </p>
      </section>

      <section className="panel" aria-labelledby="enquete-regle">
        <h2 id="enquete-regle" className="panel__title">
          {strings.ruleHeading}
        </h2>
        <ol className="enquete__rule">
          {enquete.rule.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ol>
      </section>

      <section className="panel" aria-labelledby="enquete-sources">
        <h2 id="enquete-sources" className="panel__title">
          {strings.sourcesHeading}
        </h2>
        <EvidenceTable rows={enquete.rows} caption={strings.sourcesCaption} />
      </section>

      <section className="panel" aria-labelledby="enquete-limites">
        <h2 id="enquete-limites" className="panel__title">
          {strings.limitsHeading}
        </h2>
        <ul className="enquete__limits">
          {enquete.limits.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="enquete-rejouer">
        <h2 id="enquete-rejouer" className="panel__title">
          {strings.replayHeading}
        </h2>
        <ul className="enquete__scenarios">
          {enquete.scenarios.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="enquete__scenario-button"
                aria-pressed={s.id === selected}
                onClick={() => setSelected(s.id === selected ? null : s.id)}
              >
                {s.title}
              </button>
            </li>
          ))}
        </ul>
        {scenario ? <ScenarioView scenario={scenario} /> : <p>{strings.replayHint}</p>}
      </section>

      <section className="panel" aria-labelledby="enquete-decision">
        <h2 id="enquete-decision" className="panel__title">
          {strings.decisionHeading}
        </h2>
        {scenario ? (
          <DecisionForm
            key={scenario.id}
            exhibitId={enquete.exhibit.id}
            scenario={scenario}
            onSaved={(decision) =>
              setJournal((current) => (Array.isArray(current) ? [decision, ...current] : [decision]))
            }
          />
        ) : (
          <p>{strings.decisionHint}</p>
        )}
      </section>

      <section className="panel" aria-labelledby="enquete-journal">
        <h2 id="enquete-journal" className="panel__title">
          {strings.journalHeading}
        </h2>
        <p className="enquete__journal-note">{strings.journalNote}</p>
        <Journal journal={journal} scenarios={enquete.scenarios} />
      </section>
    </article>
  );
}

function ScenarioView({ scenario }: { scenario: EnqueteScenario }) {
  const changed = statusChanged(scenario.initial, scenario.corrected);
  return (
    <div className="enquete__scenario">
      <p>{scenario.anomaly}</p>
      <p className="enquete__copy-note">{strings.workingCopy}</p>
      <EvidenceTable rows={scenario.rows} caption={strings.copyCaption} />
      <div className="enquete__cards">
        <section className="enquete__card" aria-labelledby={`initial-${scenario.id}`}>
          <h3 id={`initial-${scenario.id}`} className="enquete__card-title">
            {strings.initialCard}
          </h3>
          <p className="enquete__card-sentence">
            <span>{beforeArrow(scenario.initial.sentence)} →</span>
            <EvidenceLevelBadge level={scenario.initial.level} />
          </p>
        </section>
        <section className="enquete__card" aria-labelledby={`corrected-${scenario.id}`}>
          <h3 id={`corrected-${scenario.id}`} className="enquete__card-title">
            {strings.correctedCard}
          </h3>
          <p className="enquete__card-sentence">
            <span>{beforeArrow(scenario.corrected.sentence)} →</span>
            <EvidenceLevelBadge level={scenario.corrected.level} />
          </p>
        </section>
      </div>
      <p className="enquete__verdict">
        {changed ? strings.ruleChanged(scenario.rule) : strings.ruleFixedCount(scenario.rule)}
      </p>
      <p className="enquete__correction">
        <strong>{strings.proposed}</strong> {scenario.correction}
      </p>
    </div>
  );
}

function EvidenceTable({ rows, caption }: { rows: EvidenceRow[]; caption: string }) {
  return (
    // Focusable so the keyboard can scroll it on a narrow screen.
    <div className="enquete-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="enquete-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{strings.columns.n}</th>
            <th scope="col">{strings.columns.source}</th>
            <th scope="col">{strings.columns.site}</th>
            <th scope="col">{strings.columns.checked}</th>
            <th scope="col">{strings.columns.event}</th>
            <th scope="col">{strings.columns.year}</th>
            <th scope="col">{strings.columns.contribution}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.n} className={row.change ? 'is-changed' : undefined}>
              <th scope="row">{row.n}</th>
              <td>
                {isHttpLink(row.url) ? (
                  <a href={row.url} target="_blank" rel="noopener noreferrer">
                    {row.label}
                    <span className="sr-only"> {strings.newTab}</span>
                  </a>
                ) : (
                  row.label
                )}
                {row.change && (
                  <>
                    <br />
                    <span className="enquete-tag">
                      <span className="sr-only">{strings.changeLabel}</span>
                      {row.change}
                    </span>
                  </>
                )}
              </td>
              <td>{row.domain ?? '—'}</td>
              <td>{shortDate(row.checkedAt) ?? strings.noDate}</td>
              <td>{row.event}</td>
              <td>{row.year}</td>
              <td>
                <span className="enquete-contribution__mark" aria-hidden="true">
                  {row.counted ? '✓' : '✕'}
                </span>
                {row.note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DecisionForm({
  exhibitId,
  scenario,
  onSaved,
}: {
  exhibitId: string;
  scenario: EnqueteScenario;
  onSaved: (decision: EnqueteDecision) => void;
}) {
  const [choice, setChoice] = useState<DecisionChoice | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const length = typedLength(reason);
  const valid = choice !== null && reasonOk(reason);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const decision = await postDecision(exhibitId, { scenario: scenario.id, choice, reason });
      onSaved(decision);
      setReason('');
      setChoice(null);
      setMessage({ kind: 'ok', text: strings.saved });
    } catch (error) {
      // The text stays in the form so nothing has to be typed again.
      setMessage({
        kind: 'error',
        text:
          error instanceof NetworkError
            ? strings.saveNeedsNetwork
            : error instanceof ApiError && error.message
              ? error.message
              : strings.saveFailed,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="enquete-form" onSubmit={submit} noValidate>
      <p className="enquete-form__for">{strings.decisionFor(scenario.title)}</p>
      <fieldset className="enquete-form__choices">
        <legend>{strings.choiceLegend}</legend>
        {(['accept', 'leave'] as const).map((value) => (
          <label key={value} className="enquete-form__choice">
            <input
              type="radio"
              name={`choice-${scenario.id}`}
              value={value}
              checked={choice === value}
              onChange={() => setChoice(value)}
            />
            <span>{strings.choices[value]}</span>
          </label>
        ))}
      </fieldset>

      <label className="enquete-form__label" htmlFor={`reason-${scenario.id}`}>
        {strings.reasonLabel}
      </label>
      <textarea
        id={`reason-${scenario.id}`}
        className="enquete-form__textarea"
        rows={4}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        aria-describedby={`reason-help-${scenario.id}`}
        autoComplete="off"
      />
      <p id={`reason-help-${scenario.id}`} className="enquete-form__help">
        <span className="enquete-form__warning">{strings.noPersonalData}</span>{' '}
        <span className={length > REASON_MAX ? 'enquete-form__counter is-over' : 'enquete-form__counter'}>
          {strings.reasonCounter(length)}
        </span>
      </p>

      <button type="submit" className="button button--primary" disabled={!valid || busy}>
        {busy ? strings.saving : strings.save}
      </button>
      <p className={`enquete-form__message${message?.kind === 'error' ? ' is-error' : ''}`} role="status" aria-live="polite">
        {message?.text}
      </p>
    </form>
  );
}

function Journal({
  journal,
  scenarios,
}: {
  journal: EnqueteDecision[] | 'loading' | 'error';
  scenarios: EnqueteScenario[];
}) {
  if (journal === 'loading') return <p>{strings.journalLoading}</p>;
  if (journal === 'error') return <p role="alert">{strings.journalNeedsNetwork}</p>;
  if (journal.length === 0) return <p>{strings.journalEmpty}</p>;
  const titleOf = (id: ScenarioId): string => scenarios.find((s) => s.id === id)?.title ?? id;
  return (
    <ol className="enquete-journal">
      {journal.map((decision) => (
        <li key={decision.id} className="enquete-journal__item">
          <p className="enquete-journal__head">
            <time dateTime={decision.at}>{parisTime(decision.at)}</time> · {titleOf(decision.scenario)} ·{' '}
            {CHOICE_LABELS[decision.choice]}
          </p>
          {/* Plain text: React escapes it, whatever the visitor typed. */}
          <p className="enquete-journal__reason">{decision.reason}</p>
          <p className="enquete-journal__result">{journalSummary(decision)}</p>
        </li>
      ))}
    </ol>
  );
}
