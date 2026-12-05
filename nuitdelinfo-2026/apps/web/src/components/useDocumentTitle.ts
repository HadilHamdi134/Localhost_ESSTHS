import { useEffect } from 'react';
import { useT } from '../i18n/LanguageContext';

export function useDocumentTitle(title: string) {
  const t = useT();
  useEffect(() => {
    document.title = t.pageTitle(title);
  }, [t, title]);
}
