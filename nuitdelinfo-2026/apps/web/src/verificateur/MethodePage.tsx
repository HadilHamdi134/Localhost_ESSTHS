// /methode: the rules, thresholds, AI behaviour, data handling and limits,
// all rendered from GET /api/methode so the page cannot drift from the code.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MethodInfo, RuleDefinition } from '@app/shared';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';
import { verifierPath } from '../routes';

function RuleList({ rules }: { rules: RuleDefinition[] }) {
  return (
    <ul>
      {rules.map((rule) => (
        <li key={rule.id}>
          <strong>{rule.id}</strong> <span lang="fr">{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function MethodePage() {
  const strings = useT().verificateur;
  useDocumentTitle(strings.method.title);
  const [method, setMethod] = useState<MethodInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/api/methode')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<MethodInfo>;
      })
      .then((info) => {
        if (live) setMethod(info);
      })
      .catch((cause: unknown) => {
        if (live) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      live = false;
    };
  }, []);

  if (error) {
    return (
      <section className="section verifier-page">
        <p role="alert" className="notice">
          {error}
        </p>
      </section>
    );
  }
  if (!method) {
    return (
      <section className="section verifier-page">
        <p>{strings.loading}</p>
      </section>
    );
  }

  const pastRules = method.rules.filter((rule) => rule.mode !== 'future');
  const futureRules = method.rules.filter((rule) => rule.mode !== 'past');

  return (
    <section className="section verifier-page">
      <h1 className="page-title">{strings.method.title}</h1>
      <p className="section__intro">{strings.method.intro}</p>

      <div className="panel">
        <h2 className="panel__title">{strings.method.detection}</h2>
        <p>{strings.method.detectionText}</p>

        <h2 className="panel__title">{strings.method.rules}</h2>
        <h3 className="panel__subtitle">{strings.method.pastGroup}</h3>
        <RuleList rules={pastRules} />
        <h3 className="panel__subtitle">{strings.method.futureGroup}</h3>
        <RuleList rules={futureRules} />

        <h2 className="panel__title">{strings.method.thresholds}</h2>
        <ul>
          <li>
            {strings.method.thresholdsPast(
              method.thresholds.past.low,
              method.thresholds.past.medium,
              method.thresholds.past.high,
            )}
          </li>
          <li>
            {strings.method.thresholdsFuture(
              method.thresholds.future.low,
              method.thresholds.future.medium,
              method.thresholds.future.high,
            )}
          </li>
        </ul>

        <h2 className="panel__title">{strings.method.ai}</h2>
        <p>
          {strings.method.aiText(
            method.model ?? strings.method.noModel,
            method.aiCallsPerAnalysis.web,
            method.aiCallsPerAnalysis.curl,
          )}
        </p>

        <h2 className="panel__title">{strings.method.data}</h2>
        <ul>
          {method.dataHandling.map((line) => (
            <li key={line} lang="fr">{line}</li>
          ))}
        </ul>

        <h2 className="panel__title">{strings.method.curl}</h2>
        <pre className="verifier-code">
          <code>
            curl --data-urlencode "texte=..." {'<site>'}/verifier [--data
            "mode=passe|futur"]
          </code>
        </pre>

        <h2 className="panel__title">{strings.method.limits}</h2>
        <ul>
          {method.limits.map((line) => (
            <li key={line} lang="fr">{line}</li>
          ))}
        </ul>

        <p>{strings.warningSentence}</p>
        <p>{strings.highLevelSentence}</p>
        <p>
          <Link to={verifierPath}>{strings.verifierLink}</Link>
        </p>
      </div>
    </section>
  );
}
