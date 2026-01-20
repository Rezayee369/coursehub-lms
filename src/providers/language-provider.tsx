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

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
    children: ReactNode;
    initialLanguage?: Lang;
    storageKey?: string;
}

export function LanguageProvider({
    children,
    initialLanguage = 'en',
    storageKey = 'language',
}: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Lang>(initialLanguage);

  useEffect(() => {
    const dir = language === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);
  
  const setLanguage = useCallback((lang: Lang) => {
    // Persist to cookie for future server renders.
    document.cookie = `${storageKey}=${lang};path=/;max-age=31536000`;
    // Update state
    setLanguageState(lang);
  }, [storageKey]);

  const t = useCallback((key: TranslationKey, vars: Record<string, string | number> = {}): string => {
    // Fallback to English if a translation is missing.
    let text = get(translations[language], key) || get(translations['en'], key);

    if (text === undefined) {
        console.warn(`Translation key not found for language '${language}': "${key}"`);
        return key;
    }

    // Replace placeholders like {variable}
    for (const [varKey, varValue] of Object.entries(vars)) {
        text = text.replace(`{${varKey}}`, String(varValue));
    }
    
    return text;
  }, [language]);

  const value: LanguageContextType = {
    language,
    setLanguage,
    dir: language === 'fa' ? 'rtl' : 'ltr',
    t,
  };

  return (
    <LanguageContext.Provider value={value}>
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
