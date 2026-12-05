import type { Exhibit } from '@app/shared';
import { isFutureMemory } from '../data/museum';
import { useLang, useT } from '../i18n/LanguageContext';

export function ExhibitImage({ exhibit }: { exhibit: Exhibit }) {
  const lang = useLang();
  const t = useT();
  const fading = isFutureMemory(exhibit) ? ' is-future' : '';
  if (exhibit.image) {
    return (
      <img
        className={`exhibit-image${fading}`}
        src={exhibit.image.src}
        alt={exhibit.image.alt}
        width={800}
        height={500}
      />
    );
  }
  return (
    <div
      className={`exhibit-image exhibit-image--placeholder${fading}`}
      data-room={exhibit.room}
      role="img"
      aria-label={t.exhibit.placeholderAlt(exhibit.title[lang])}
    >
      <span aria-hidden="true">{exhibit.year}</span>
    </div>
  );
}
