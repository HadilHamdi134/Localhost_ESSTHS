import { Link } from 'react-router-dom';
import type { Exhibit } from '@app/shared';
import { isFutureMemory } from '../data/museum';
import { useLang, useT } from '../i18n/LanguageContext';
import { exhibitPath } from '../routes';
import { OriginTag } from './OriginTag';
import { StatusBadge } from './StatusBadge';

/** A card linking to an exhibit. Renders its title as an <h2>. */
export function ExhibitCard({ exhibit, showRoom = false }: { exhibit: Exhibit; showRoom?: boolean }) {
  const lang = useLang();
  const t = useT();
  return (
    <article className="exhibit-card">
      <p className="exhibit-card__year">{exhibit.year}</p>
      <h2 className="exhibit-card__title">
        <Link to={exhibitPath(exhibit.id)} className="exhibit-card__link">
          {exhibit.title[lang]}
          {isFutureMemory(exhibit) && <span className="sr-only"> — {t.exhibit.futureNote}</span>}
        </Link>
      </h2>
      <p className="exhibit-card__meta">
        <StatusBadge status={exhibit.status} /> <OriginTag origin={exhibit.origin} />
      </p>
      {showRoom && <p className="exhibit-card__room">{t.exhibit.room(t.roomNames[exhibit.room])}</p>}
    </article>
  );
}
