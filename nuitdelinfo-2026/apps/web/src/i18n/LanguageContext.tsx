import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Lang } from '../traversee/engine';
import { useTraversee } from '../traversee/TraverseeContext';
import { en } from './en';
import { fr } from './fr';
import type { Messages } from './en';

const MESSAGES: Record<Lang, Messages> = { fr, en };

export const LANG_STORAGE_KEY = 'lang';

const LanguageContext = createContext<Lang>('fr');
const SetLanguageContext = createContext<(lang: Lang) => void>(() => undefined);

/** The language chosen last time, or French. Private mode or no storage: French. */
export function readStoredLang(
  storage: Pick<Storage, 'getItem'> | null = browserStorage(),
): Lang {
  try {
    const value = storage?.getItem(LANG_STORAGE_KEY);
    return value === 'en' || value === 'fr' ? value : 'fr';
  } catch {
    return 'fr';
  }
}

export function storeLang(
  lang: Lang,
  storage: Pick<Storage, 'setItem'> | null = browserStorage(),
): void {
  try {
    storage?.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Storage full or blocked: the choice just lasts until the page closes.
  }
}

function browserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * The language is the LAST ACTION: the visitor's toggle, or a change of the
 * Traversée engine's language (British control -> English, back in France ->
 * French). The engine only overrides when its language actually changes, so it
 * never undoes a saved choice on load.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const { state } = useTraversee();
  const [lang, setChosen] = useState<Lang>(() => readStoredLang());
  const engineLang = state.lang;
  const seenEngineLang = useRef(engineLang);

  const setLang = useCallback((next: Lang) => {
    setChosen(next);
    storeLang(next);
  }, []);

  useEffect(() => {
    if (seenEngineLang.current === engineLang) return;
    seenEngineLang.current = engineLang;
    setLang(engineLang);
  }, [engineLang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={lang}>
      <SetLanguageContext.Provider value={setLang}>{children}</SetLanguageContext.Provider>
    </LanguageContext.Provider>
  );
}

export function useLang(): Lang {
  return useContext(LanguageContext);
}

export function useSetLang(): (lang: Lang) => void {
  return useContext(SetLanguageContext);
}

export function useT(): Messages {
  const lang = useLang();
  return MESSAGES[lang];
}
