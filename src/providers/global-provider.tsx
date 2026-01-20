'use client';

import { AuthProvider } from './auth-provider';
import { LanguageProvider } from './language-provider';
import { ThemeProvider } from './theme-provider';

export function GlobalProvider({
  children,
  theme,
}: {
  children: React.ReactNode;
  theme: 'light' | 'dark';
}) {
  return (
    <AuthProvider>
      <ThemeProvider initialTheme={theme}>
        <LanguageProvider>{children}</LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
