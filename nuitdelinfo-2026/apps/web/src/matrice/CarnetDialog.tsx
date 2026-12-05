import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext';
import { carnetPath } from '../routes';
import { useTraversee } from '../traversee/TraverseeContext';
import {
  CROSSING_SPEED,
  ENABLED_GLITCHES,
  NOTHING_OPTION,
  dialogModel,
  findGlitch,
  fragmentKeyFor,
  totalGlitches,
} from './glitches';
import type { GlitchId } from './glitches';
import { addFound } from './storage';
import { useFound } from './useFound';

type Stage = { kind: 'form' } | { kind: 'found'; id: GlitchId } | { kind: 'nothing' };

/** Footer controls: the report button, the carnet link and the report dialog. */
export function CarnetFooter() {
  const t = useT();
  const { pathname } = useLocation();
  const { state } = useTraversee();
  const found = useFound();
  const total = totalGlitches();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>({ kind: 'form' });
  const [choice, setChoice] = useState('');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  // Move focus inside the dialog whenever its content changes.
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [open, stage, found.length]);

  const openDialog = () => {
    setStage({ kind: 'form' });
    setChoice('');
    setMissing(false);
    setOpen(true);
  };

  const closeDialog = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (choice === '') {
      setMissing(true);
      return;
    }
    const glitch = findGlitch(choice, {
      pathname,
      traverseeFired: state.fired.map((entry) => entry.id),
      speed: CROSSING_SPEED,
    });
    if (glitch && choice !== NOTHING_OPTION) {
      addFound(glitch.id);
      setStage({ kind: 'found', id: glitch.id });
    } else {
      setStage({ kind: 'nothing' });
    }
  };

  const model = dialogModel(found);
  const m = t.matrice;

  const renderBody = () => {
    if (stage.kind === 'found') {
      const entry = m.glitches[stage.id];
      const key = fragmentKeyFor(stage.id, ENABLED_GLITCHES);
      return (
        <>
          <h2 id="carnet-dialog-title" className="panel__title" tabIndex={-1} data-autofocus>
            {m.dialog.foundTitle}
          </h2>
          <p>
            <strong>{entry.name}</strong>
          </p>
          <p>{entry.explanation}</p>
          {key ? (
            <p>
              {m.dialog.fragmentLabel}
              {m.dialog.colon}
              <q>{m.fragments[key]}</q>
            </p>
          ) : null}
          <div className="actions">
            <Link to={carnetPath} className="button button--primary" onClick={closeDialog}>
              {m.dialog.toNotebook}
            </Link>
            <button type="button" className="button button--ghost" onClick={closeDialog}>
              {m.dialog.close}
            </button>
          </div>
        </>
      );
    }
    if (stage.kind === 'nothing') {
      return (
        <>
          <h2 id="carnet-dialog-title" className="panel__title">
            {m.dialog.title}
          </h2>
          <p role="status" tabIndex={-1} data-autofocus>
            {m.dialog.nothing}
          </p>
          <div className="actions">
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                setStage({ kind: 'form' });
                setChoice('');
              }}
            >
              {m.dialog.again}
            </button>
            <button type="button" className="button button--ghost" onClick={closeDialog}>
              {m.dialog.close}
            </button>
          </div>
        </>
      );
    }
    if (model.kind === 'all') {
      return (
        <>
          <h2 id="carnet-dialog-title" className="panel__title">
            {m.carnet.title}
          </h2>
          <p tabIndex={-1} data-autofocus>
            {m.dialog.allFound}
          </p>
          <div className="actions">
            <Link to={carnetPath} className="button button--primary" onClick={closeDialog}>
              {m.dialog.toNotebook}
            </Link>
            <button type="button" className="button button--ghost" onClick={closeDialog}>
              {m.dialog.close}
            </button>
          </div>
        </>
      );
    }
    return (
      <form onSubmit={submit}>
        <h2 id="carnet-dialog-title" className="panel__title">
          {m.dialog.title}
        </h2>
        <fieldset className="carnet-options">
          <legend className="sr-only">{m.dialog.legend}</legend>
          {model.options.map((id, index) => (
            <label key={id} className="carnet-option">
              <input
                type="radio"
                name="carnet-choice"
                value={id}
                checked={choice === id}
                data-autofocus={index === 0 ? '' : undefined}
                onChange={() => {
                  setChoice(id);
                  setMissing(false);
                }}
              />{' '}
              {m.glitches[id].clue}
            </label>
          ))}
          <label className="carnet-option">
            <input
              type="radio"
              name="carnet-choice"
              value={NOTHING_OPTION}
              checked={choice === NOTHING_OPTION}
              onChange={() => {
                setChoice(NOTHING_OPTION);
                setMissing(false);
              }}
            />{' '}
            {m.dialog.nothingOption}
          </label>
        </fieldset>
        {missing ? (
          <p role="alert" className="notice">
            {m.dialog.chooseOne}
          </p>
        ) : null}
        <div className="actions">
          <button type="submit" className="button button--primary">
            {m.dialog.submit}
          </button>
          <button type="button" className="button button--ghost" onClick={closeDialog}>
            {m.dialog.close}
          </button>
        </div>
      </form>
    );
  };

  return (
    <div className="carnet-footer">
      <button ref={buttonRef} type="button" className="carnet-footer__button" onClick={openDialog}>
        <span aria-hidden="true">🔍</span> {m.footer.report}
      </button>
      <span aria-live="polite" className="carnet-footer__count">
        <Link to={carnetPath}>{m.footer.notebook(found.length, total)}</Link>
      </span>
      <dialog
        ref={dialogRef}
        className="carnet-dialog"
        aria-labelledby="carnet-dialog-title"
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
      >
        {open ? renderBody() : null}
      </dialog>
    </div>
  );
}
