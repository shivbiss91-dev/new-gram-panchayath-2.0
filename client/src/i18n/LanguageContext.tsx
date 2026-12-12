import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANG, isLangCode, LangCode } from './languages';
import { translations } from './translations';

const STORAGE_KEY = 'gp_language';

type Vars = Record<string, string | number>;

interface LanguageContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  /** Translate a key, e.g. t('nav.dashboard') or t('submit.charCount', { count: 5 }). */
  t: (key: string, vars?: Vars) => string;
  /** Translate a stored English value such as a category or status; falls back to the value itself. */
  tValue: (prefix: 'status' | 'category' | 'priority' | 'dept', value: string) => string;
}

function readStoredLang(): LangCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLangCode(stored)) return stored;
  } catch {
    // Storage can be unavailable (private mode); fall back to the default.
  }
  return DEFAULT_LANG;
}

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: LangCode) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures; the choice still applies for this visit.
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Vars) => {
      const entry = translations[key];
      if (!entry) {
        if (import.meta.env.DEV) console.warn(`[i18n] Missing translation key: ${key}`);
        return interpolate(key, vars);
      }
      return interpolate(entry[lang] || entry.en, vars);
    },
    [lang],
  );

  const tValue = useCallback(
    (prefix: 'status' | 'category' | 'priority' | 'dept', value: string) => {
      const entry = translations[`${prefix}.${value}`];
      return entry ? entry[lang] || entry.en : value;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t, tValue }), [lang, setLang, t, tValue]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}
