import './globals.css';
import { ReactNode } from 'react';
import { cookies } from 'next/headers';
import ClientShell from '@/providers/client-shell';
import { cn } from '@/lib/utils';
import { ptSans, vazirmatn } from '@/lib/fonts';
import { type Theme } from '@/providers/theme-provider';

export default function RootLayout({ children }: { children: ReactNode }) {
  // 1. Read theme from cookie on the server. Default to 'system'.
  const theme = (cookies().get('theme')?.value as Theme) || 'system';

  return (
    <html
      lang="en"
      // 2. Apply 'dark' class if theme is explicitly dark.
      // This prevents a flash of unstyled content on the server render.
      className={cn(ptSans.variable, vazirmatn.variable, theme === 'dark' && 'dark')}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background font-sans antialiased">
        {/* 3. Pass server-side theme to the client shell for hydration sync */}
        <ClientShell initialTheme={theme}>{children}</ClientShell>
      </body>
    </html>
  );
}
