import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { cn } from '@/lib/utils';
import ClientShell from '@/providers/client-shell';
import { ptSans, vazirmatn } from '@/lib/fonts';

type Lang = 'en' | 'fa';

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();

  const themeCookie = cookieStore.get('theme')?.value;
  const language = (cookieStore.get('language')?.value as Lang) || 'en';

  const theme: 'light' | 'dark' = themeCookie === 'dark' ? 'dark' : 'light';
  const dir = language === 'fa' ? 'rtl' : 'ltr';

  return (
    <html
      lang={language}
      dir={dir}
      className={cn(ptSans.variable, vazirmatn.variable, theme)}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-background font-sans antialiased"
        suppressHydrationWarning
      >
        <ClientShell theme={theme} language={language}>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}
