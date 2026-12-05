import { Link, useParams } from 'react-router-dom';
import { ExhibitImage } from '../components/ExhibitImage';
import { OriginTag } from '../components/OriginTag';
import { StatusBadge } from '../components/StatusBadge';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { enquetePath, hasEnquete } from '../enquete/config';
import { getExhibit, getTourStep, isFutureMemory } from '../data/museum';
import { useLang, useT } from '../i18n/LanguageContext';
import { exhibitPath, roomPath, tourEndPath } from '../routes';
import { NotFoundPage } from './NotFoundPage';

export function ExhibitPage() {
  const { id = '' } = useParams();
  const lang = useLang();
  const t = useT();
  const exhibit = getExhibit(id);
  useDocumentTitle(exhibit ? exhibit.title[lang] : t.notFound.title);
  if (!exhibit) return <NotFoundPage />;

  const step = getTourStep(exhibit.id);
  const future = isFutureMemory(exhibit);
  // At the end of a chain, the tour continues in the next room.
  const nextRoomExhibit = exhibit.next === null ? (step?.next ?? null) : null;

  return (
    <article className={`exhibit${future ? ' exhibit--future' : ''}`} data-room={exhibit.room}>
      {step && (
        <div className="tour">
          <p className="tour__step">{t.exhibit.tourStep(step.index, step.total)}</p>
          <div
            className="progress"
            role="progressbar"
            aria-label={t.exhibit.tourProgress}
            aria-valuemin={0}
            aria-valuemax={step.total}
            aria-valuenow={step.index}
            aria-valuetext={t.exhibit.tourStep(step.index, step.total)}
          >
            <span className="progress__bar" style={{ width: `${(step.index / step.total) * 100}%` }} />
          </div>
        </div>
      )}

      <header className="exhibit__header">
        <p className="eyebrow">
          <Link to={roomPath(exhibit.room)}>{t.exhibit.room(t.roomNames[exhibit.room])}</Link>
        </p>
        <p className="exhibit__year">
          <span className="sr-only">{t.exhibit.year} : </span>
          {exhibit.year}
        </p>
        <h1 className="page-title">{exhibit.title[lang]}</h1>
        <p className="exhibit__badges">
          <StatusBadge status={exhibit.status} /> <OriginTag origin={exhibit.origin} withLabel />
          {hasEnquete(exhibit.id) && (
            <Link className="exhibit__why" to={enquetePath(exhibit.id)}>
              {t.exhibit.enqueteLink}
            </Link>
          )}
        </p>
        {future && <p className="exhibit__future-note">{t.exhibit.futureNote}</p>}
      </header>

      <div className="exhibit__body">
        <div className="exhibit__text">
          <p>{exhibit.text[lang]}</p>
        </div>
        <figure className="exhibit__figure">
          <ExhibitImage exhibit={exhibit} />
        </figure>
      </div>

      {exhibit.witness && (
        <section className="panel" aria-labelledby="titre-temoin">
          <h2 id="titre-temoin" className="panel__title">
            {t.exhibit.witness}
          </h2>
          <p className="panel__lead">{t.exhibit.witnessBy(exhibit.witness.name)}</p>
          {exhibit.witness.audio && (
            <audio controls src={exhibit.witness.audio} className="audio">
              {t.exhibit.audioFallback}
            </audio>
          )}
          <h3 className="panel__subtitle">{t.exhibit.transcript}</h3>
          <blockquote className="transcript" lang="fr">
            {exhibit.witness.transcript}
          </blockquote>
        </section>
      )}

      <section className="panel" aria-labelledby="titre-sources">
        <h2 id="titre-sources" className="panel__title">
          {t.exhibit.sources}
        </h2>
        {exhibit.sources.length === 0 ? (
          <p>{t.exhibit.noSources}</p>
        ) : (
          <ul className="sources" lang="fr">
            {exhibit.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.label}
                  <span className="sr-only"> {t.exhibit.sourceNewTab}</span>
                </a>
                <span className="sources__meta">
                  {source.kind} · <time dateTime={source.date}>{t.formatDate(source.date)}</time>
                </span>
              </li>
            ))}
          </ul>
        )}
        {hasEnquete(exhibit.id) && (
          <p className="sources__why">
            <Link to={enquetePath(exhibit.id)}>{t.exhibit.enqueteLink}</Link>
          </p>
        )}
      </section>

      <nav className="exhibit-nav" aria-label={t.exhibit.navLabel}>
        {exhibit.previous ? (
          <Link to={exhibitPath(exhibit.previous)} className="button exhibit-nav__previous" rel="prev">
            {t.exhibit.previous}
          </Link>
        ) : (
          <span className="exhibit-nav__end">{t.exhibit.startOfThread}</span>
        )}
        {exhibit.next ? (
          <Link to={exhibitPath(exhibit.next)} className="button button--primary exhibit-nav__next" rel="next">
            {t.exhibit.next}
          </Link>
        ) : nextRoomExhibit ? (
          <Link
            to={exhibitPath(nextRoomExhibit.id)}
            className="button button--primary exhibit-nav__next"
            rel="next"
          >
            {t.exhibit.nextRoom}
            <span className="button__hint">{t.exhibit.nextRoomHint(t.roomNames[nextRoomExhibit.room])}</span>
          </Link>
        ) : (
          <Link to={tourEndPath} className="button button--primary exhibit-nav__next">
            {t.exhibit.endTour}
          </Link>
        )}
      </nav>
    </article>
  );
}
