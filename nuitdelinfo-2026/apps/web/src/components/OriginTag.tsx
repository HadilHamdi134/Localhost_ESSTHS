import type { Origin } from '@app/shared';
import { useT } from '../i18n/LanguageContext';

export function OriginTag({ origin, withLabel = false }: { origin: Origin; withLabel?: boolean }) {
  const t = useT();
  return (
    <span className="tag">
      {withLabel && <span className="tag__label">{t.exhibit.origin} : </span>}
      {t.origins[origin]}
    </span>
  );
}
