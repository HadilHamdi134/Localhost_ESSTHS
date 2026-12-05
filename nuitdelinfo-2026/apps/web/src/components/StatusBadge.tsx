import type { Status } from '@app/shared';
import { useT } from '../i18n/LanguageContext';

export function StatusBadge({ status }: { status: Status }) {
  const t = useT();
  return <span className={`badge badge--${status}`}>{t.status[status]}</span>;
}
