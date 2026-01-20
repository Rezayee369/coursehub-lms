'use client';

import { ReactNode } from 'react';
import { ThemeProvider, type Theme } from '@/providers/theme-provider';
import { LanguageProvider } from '@/providers/language-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { Toaster } from '@/components/ui/toaster';

type ClientShellProps = {
  children: ReactNode;
  initialTheme?: Theme;
};

export default function ClientShell({ children, initialTheme }: ClientShellProps) {
  return (
    <ThemeProvider initialTheme={initialTheme}>
      <LanguageProvider>
        <AuthProvider>
          {children}
          <Toaster />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
