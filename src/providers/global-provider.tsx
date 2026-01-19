'use client';

import { ThemeProvider } from '@/providers/theme-provider';
import { LanguageProvider } from '@/providers/language-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';

export function GlobalProvider({ children }: { children: React.ReactNode }) {
  
  useEffect(() => {
    // This effect runs on the client after hydration.
    // It sets the base classes on the body element. These classes consume
    // CSS variables that are dynamically changed by the ThemeProvider and LanguageProvider,
    // ensuring styles update correctly without causing a hydration mismatch.
    document.body.className = cn(
        'min-h-screen bg-background font-sans antialiased'
    );
  }, []);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <LanguageProvider>
        <AuthProvider>{children}</AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
