'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { translations, TranslationKey } from '@/lib/i18n';

type Lang = 'fa' | 'en';

function get(obj: any, path: string): string | undefined {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}

type LanguageContextType = {
  language: Lang;
  setLanguage: (lang: Lang) => void;
  dir: 'rtl' | 'ltr';
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Lang>('en');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('lang') as Lang | null;
    if (stored) {
      setLanguage(stored);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      const dir = language === 'fa' ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
      document.documentElement.dir = dir;
      localStorage.setItem('lang', language);
    }
  }, [language, mounted]);

  const t = useCallback((key: TranslationKey, vars: Record<string, string | number> = {}): string => {
    let text = get(translations[language], key) || get(translations['en'], key);

    if (text === undefined) {
        console.warn(`Translation key not found: "${key}"`);
        return key;
    }

    for (const [varKey, varValue] of Object.entries(vars)) {
        text = text.replace(`{${varKey}}`, String(varValue));
    }
    
    return text;
  }, [language]);

  if (!mounted) {
    return null;
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        dir: language === 'fa' ? 'rtl' : 'ltr',
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}

export const useTranslation = useLanguage;
