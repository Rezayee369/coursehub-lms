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
    storageKey?: string;
}

export function LanguageProvider({
    children,
    storageKey = 'language',
}: LanguageProviderProps) {
  // Default to 'en' to avoid hydration mismatch. Client will update from cookie.
  const [language, setLanguageState] = useState<Lang>('en');

  useEffect(() => {
    // This effect runs only on the client.
    const cookieValue = (document.cookie || '')
      .split('; ')
      .find(row => row.startsWith(`${storageKey}=`))
      ?.split('=')[1];
      
    const storedLanguage = cookieValue as Lang | undefined;
    
    if (storedLanguage && ['en', 'fa'].includes(storedLanguage)) {
      setLanguageState(storedLanguage);
    }
  }, [storageKey]);

  useEffect(() => {
    const dir = language === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);
  
  const setLanguage = useCallback((lang: Lang) => {
    document.cookie = `${storageKey}=${lang};path=/;max-age=31536000`;
    setLanguageState(lang);
  }, [storageKey]);

  const t = useCallback((key: TranslationKey, vars: Record<string, string | number> = {}): string => {
    let text = get(translations[language], key) || get(translations['en'], key);

    if (text === undefined) {
        console.warn(`Translation key not found for language '${language}': "${key}"`);
        return key;
    }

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
