import { useLang, useSetLang, useT } from '../i18n/LanguageContext';

/** One header button, showing the language it switches TO. */
export function LanguageToggle() {
  const lang = useLang();
  const setLang = useSetLang();
  const t = useT();
  const target = lang === 'fr' ? 'en' : 'fr';
  const name = target === 'en' ? 'English' : 'Français';
  return (
    <button
      type="button"
      className="lang-toggle"
      lang={target}
      aria-label={`${name}, ${t.langToggle.hint}`}
      onClick={() => setLang(target)}
    >
      {name}
    </button>
  );
}
