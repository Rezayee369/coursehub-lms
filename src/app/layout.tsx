import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import ClientShell from '@/providers/client-shell';
import { cn } from '@/lib/utils';
import { ptSans, vazirmatn } from '@/lib/fonts';
import './globals.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  const theme = cookies().get('theme')?.value ?? 'light';

  return (
    <html
      lang="fa"
      className={cn(
        ptSans.variable,
        vazirmatn.variable,
        theme === 'dark' && 'dark'
      )}
      suppressHydrationWarning
    >
      <body 
        className="min-h-screen bg-background font-sans antialiased"
        suppressHydrationWarning
      >
        <ClientShell theme={theme as 'light' | 'dark'}>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}