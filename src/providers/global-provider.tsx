'use client';

import { AuthProvider } from './auth-provider';
import { LanguageProvider } from './language-provider';
import { ThemeProvider } from './theme-provider';

export function GlobalProvider({
  children,
  theme,
  language,
}: {
  children: React.ReactNode;
  theme: 'light' | 'dark';
  language: 'en' | 'fa';
}) {
  return (
    <AuthProvider>
      <ThemeProvider initialTheme={theme}>
        <LanguageProvider initialLanguage={language}>
          {children}
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
