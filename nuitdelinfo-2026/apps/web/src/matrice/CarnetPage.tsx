import { useEffect, useRef, useState } from 'react';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';
import {
  ENABLED_GLITCHES,
  buildMessage,
  enabledGlitches,
  fragmentKeyFor,
  totalGlitches,
} from './glitches';
import { resetFound } from './storage';
import { useFound } from './useFound';

export function CarnetPage() {
  const t = useT();
  const m = t.matrice;
  useDocumentTitle(m.carnet.title);
  const found = useFound();
  const total = totalGlitches();
  const message = buildMessage(found, m.fragments);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirming && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      cancelRef.current?.focus();
    } else if (!confirming && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [confirming]);

  const closeConfirm = () => {
    setConfirming(false);
    resetButtonRef.current?.focus();
  };

  return (
    <section className="section carnet-page">
      <h1 className="page-title">{m.carnet.title}</h1>
      <p className="section__intro">{m.carnet.intro}</p>

      <p className="carnet-progress" aria-live="polite">
        {m.carnet.progress(found.length, total)}
      </p>

      <div className="panel">
        <h2 className="panel__title">{m.carnet.messageTitle}</h2>
        <p className="carnet-message">{message.text}</p>
        {message.complete ? <p>{m.carnet.complete}</p> : null}
      </div>

      <ol className="carnet-list" aria-label={m.carnet.listLabel}>
        {enabledGlitches().map((glitch, index) => {
          const entry = m.glitches[glitch.id];
          const isFound = found.includes(glitch.id);
          const key = fragmentKeyFor(glitch.id, ENABLED_GLITCHES);
          return (
            <li key={glitch.id} className="panel carnet-item">
              {isFound ? (
                <>
                  <h2 className="panel__subtitle">{m.carnet.found(entry.name)}</h2>
                  <p>
                    <strong>{m.carnet.where}</strong>
                    {m.dialog.colon}
                    {entry.where}
                  </p>
                  <p>{entry.explanation}</p>
                  {key ? (
                    <p>
                      {m.dialog.fragmentLabel}
                      {m.dialog.colon}
                      <q>{m.fragments[key]}</q>
                    </p>
                  ) : null}
                </>
              ) : (
                <>
                  <h2 className="panel__subtitle">{m.carnet.unfound(index + 1)}</h2>
                  <p>{entry.clue}</p>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <p className="actions">
        <button
          ref={resetButtonRef}
          type="button"
          className="button button--ghost"
          onClick={() => setConfirming(true)}
        >
          {m.carnet.reset}
        </button>
      </p>

      <dialog
        ref={dialogRef}
        className="carnet-dialog"
        aria-labelledby="carnet-reset-title"
        onClose={closeConfirm}
      >
        <h2 id="carnet-reset-title" className="panel__title">
          {m.carnet.resetTitle}
        </h2>
        <p>{m.carnet.resetText}</p>
        <div className="actions">
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              resetFound();
              closeConfirm();
            }}
          >
            {m.carnet.resetConfirm}
          </button>
          <button
            ref={cancelRef}
            type="button"
            className="button button--ghost"
            onClick={closeConfirm}
          >
            {m.carnet.resetCancel}
          </button>
        </div>
      </dialog>
    </section>
  );
}
