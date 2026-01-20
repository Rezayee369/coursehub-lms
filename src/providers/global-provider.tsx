'use client';

import { AuthProvider } from './auth-provider';
import { LanguageProvider } from './language-provider';
import { ThemeProvider } from './theme-provider';

export function GlobalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
