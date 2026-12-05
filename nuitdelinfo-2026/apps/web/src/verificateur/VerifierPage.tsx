// /verifier: "Le Vérificateur". Results in an aria-live region, evidence
// level first, then the prominent two-option mode toggle. No AI here yet: the
// "Assistance IA" panel is a later task.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type {
  AiAssistance,
  Analysis,
  DemoExample,
  Level,
  Mode,
} from '@app/shared';
import { StatusBadge } from '../components/StatusBadge';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';
import type { Messages } from '../i18n/en';
import { methodePath, registrePath } from '../routes';

const MIN_CHARS = 20;
const MAX_CHARS = 2000;
const LEVEL_STEPS: Level[] = ['low', 'medium', 'high'];

interface Source {
  texte?: string;
  exemple?: string;
}

function signed(points: number): string {
  return points > 0 ? `+${points}` : String(points);
}

function LevelMeter({ level }: { level: Level }) {
  const strings = useT().verificateur;
  const step = LEVEL_STEPS.indexOf(level);
  return (
    <p className="verifier-level">
      {strings.levelLabel}{strings.colon}{strings.levelLabels[level]}{' '}
      <span aria-hidden="true">
        {LEVEL_STEPS.map((_, index) => (index <= step ? '●' : '○')).join(' ')}
      </span>
    </p>
  );
}

interface ResultProps {
  analysis: Analysis;
  mode: Mode | null;
  onMode: (mode: Mode) => void;
}

/** The separate "Assistance IA" panel: never influences the result. */
function AiPanel({ ai }: { ai: AiAssistance }) {
  const colon = useT().verificateur.colon;
  const strings = useT().verificateur.ai;
  return (
    <aside className="panel verifier-ai" aria-live="polite">
      <h2 className="panel__title">{strings.title}</h2>
      <p className="verifier-ai-label">{strings.label}</p>
      {aiNotice(ai, strings)}
      {ai.claims.length > 0 ? (
        <ul>
          {ai.claims.map((claim) => (
            <li key={`${claim.kind}-${claim.text}`}>
              <p className="panel__lead">
                <strong>{strings.kind[claim.kind]}</strong> —{' '}
                <span lang="fr">{claim.text}</span>
              </p>
              <p>
                {strings.toCheck}{colon}<span lang="fr">{claim.toCheck.join(' · ')}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}

function aiNotice(ai: AiAssistance, strings: Messages["verificateur"]["ai"]) {
  if (ai.state === 'off') return <p>{strings.off}</p>;
  if (ai.state === 'cached') return <p>{strings.cached}</p>;
  if (ai.state === 'unavailable') return <p role="status">{strings.unavailable}</p>;
  if (ai.claims.length === 0) return <p>{strings.none}</p>;
  return null;
}

function Result({ analysis, mode, onMode }: ResultProps) {
  const strings = useT().verificateur;
  const detected = analysis.modeSource === 'auto';
  return (
    <section className="panel">
      <h2 className="panel__title">{strings.result}</h2>
      <LevelMeter level={analysis.level} />

      <fieldset className="verifier-fieldset">
        <legend className="verifier-legend">{strings.modeLegend}</legend>
        <div className="verifier-row">
          <label className="verifier-radio">
            <input
              type="radio"
              name="verificateur-mode"
              value="past"
              checked={mode === 'past'}
              onChange={() => onMode('past')}
            />{' '}
            {strings.pastOption}
          </label>
          <label className="verifier-radio">
            <input
              type="radio"
              name="verificateur-mode"
              value="future"
              checked={mode === 'future'}
              onChange={() => onMode('future')}
            />{' '}
            {strings.futureOption}
          </label>
        </div>
        <p className="verifier-mode-note">
          {detected
            ? `${strings.detected}${strings.colon}${strings.modeLabels[analysis.mode]}`
            : `${strings.chosen}${strings.colon}${strings.modeLabels[analysis.mode]}`}
        </p>
      </fieldset>

      <p>
        <StatusBadge status={analysis.status} />
      </p>
      <p>{strings.sources(analysis.citedSources)}</p>

      <h3>{strings.rules}</h3>
      {analysis.hits.length === 0 ? (
        <p>{strings.noRules}</p>
      ) : (
        <ul>
          {analysis.hits.map((hit) => (
            <li key={`${hit.id}-${hit.reason}`}>
              <strong>{signed(hit.points)}</strong> {hit.id} — <span lang="fr">{hit.reason}</span>
            </li>
          ))}
        </ul>
      )}

      <h3>{strings.toHelp}</h3>
      <ul>
        {analysis.toHelp.map((item) => (
          <li key={item} lang="fr">{item}</li>
        ))}
      </ul>

      <h3>{strings.notChecked}</h3>
      <ul>
        {analysis.notChecked.map((item) => (
          <li key={item} lang="fr">{item}</li>
        ))}
      </ul>

      <p className="panel__lead" lang="fr">
        {analysis.explanation}
      </p>
      <p>{strings.warningSentence}</p>
      <p>{strings.highLevelSentence}</p>
      <p className="verifier-disclaimer">{strings.disclaimer}</p>
      <p>
        <Link to={methodePath}>{strings.methodLink}</Link>
      </p>
    </section>
  );
}

export function VerifierPage() {
  const strings = useT().verificateur;
  useDocumentTitle(strings.navTitle);
  const [text, setText] = useState('');
  const [examples, setExamples] = useState<DemoExample[]>([]);
  const [asked, setAsked] = useState<Source | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<keyof Messages["verificateur"] | null>(null);
  // The offline notice comes with a « Réessayer » button that resends `asked`.
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let live = true;
    fetch('/api/verifier/exemples')
      .then((res) => (res.ok ? (res.json() as Promise<DemoExample[]>) : []))
      .then((list) => {
        if (live) setExamples(list);
      })
      .catch(() => {
        if (live) setExamples([]);
      });
    return () => {
      live = false;
    };
  }, []);

  const run = async (source: Source, chosen: Mode | null): Promise<void> => {
    setBusy(true);
    setError(null);
    setOffline(false);
    try {
      // Always try the real request (navigator.onLine is never trusted) and
      // give up after 10 s, so the button never stays busy forever.
      const res = await fetch('/api/verifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...source, ...(chosen ? { mode: chosen } : {}) }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        setError(
          res.status === 429
            ? "tooMany"
            : res.status === 400
              ? "required"
              : "unavailable",
        );
        return;
      }
      setAnalysis((await res.json()) as Analysis);
    } catch {
      setOffline(true);
      setError("offline");
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (value.length < MIN_CHARS || value.length > MAX_CHARS) {
      setError("required");
      return;
    }
    setAsked({ texte: value });
    void run({ texte: value }, mode);
  };

  const pick = (demo: DemoExample): void => {
    setText(demo.text);
    setAsked({ exemple: demo.id });
    void run({ exemple: demo.id }, mode);
  };

  const chooseMode = (chosen: Mode): void => {
    setMode(chosen);
    if (asked) void run(asked, chosen);
  };

  return (
    <section className="section verifier-page">
      <h1 className="page-title">{strings.navTitle}</h1>
      <p className="section__intro">{strings.intro}</p>

      <form onSubmit={submit} className="verifier-form">
        <label htmlFor="verificateur-texte" className="verifier-label">
          {strings.label}
        </label>
        <textarea
          id="verificateur-texte"
          className="verifier-textarea"
          value={text}
          maxLength={MAX_CHARS}
          lang="fr"
          placeholder={strings.placeholder}
          onChange={(event) => setText(event.target.value)}
          rows={6}
        />
        <p className="verifier-count">
          {text.length} / {MAX_CHARS}
        </p>
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? strings.busy : strings.submit}
        </button>
      </form>

      <p className="section__intro">
        <Link to={registrePath}>{strings.registre.navTitle}</Link>{strings.colon}
        {strings.registreBlurb}
      </p>

      <h2 className="panel__subtitle">{strings.examples}</h2>
      <div className="actions verifier-examples">
        {examples.map((demo) => (
          <button
            key={demo.id}
            type="button"
            className="button button--ghost"
            disabled={busy}
            onClick={() => pick(demo)}
          >
            <span lang="fr">{demo.label}</span>
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {error ? (
          <p role="alert" className="notice">
            {strings[error] as string}
          </p>
        ) : null}
        {offline && asked ? (
          <p>
            <button
              type="button"
              className="button button--ghost"
              disabled={busy}
              onClick={() => {
                setOffline(false);
                setError(null);
                void run(asked, mode);
              }}
            >
              {strings.retry}
            </button>
          </p>
        ) : null}
        {analysis ? (
          <>
            <Result analysis={analysis} mode={mode} onMode={chooseMode} />
            <AiPanel ai={analysis.ai} />
          </>
        ) : null}
      </div>
    </section>
  );
}
