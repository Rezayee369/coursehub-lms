import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import ClientShell from '@/providers/client-shell';
import { cn } from '@/lib/utils';
import { ptSans, vazirmatn } from '@/lib/fonts';
import './globals.css';

type Lang = 'en' | 'fa';

export default function RootLayout({ children }: { children: ReactNode }) {
  const themeCookie = cookies().get('theme')?.value;
  // On the server, we can't know the system theme. So we default to 'light'
  // and let the client-side provider handle the 'system' value.
  const theme: 'light' | 'dark' = themeCookie === 'dark' ? 'dark' : 'light';
  
  const language = (cookies().get('language')?.value as Lang) || 'en';
  const dir = language === 'fa' ? 'rtl' : 'ltr';

  return (
    <html
      lang={language}
      dir={dir}
      className={cn(
        ptSans.variable,
        vazirmatn.variable,
        theme === 'dark' && 'dark' // Apply dark class on server if cookie is 'dark'
      )}
      suppressHydrationWarning
    >
      <body 
        className="min-h-screen bg-background font-sans antialiased"
        suppressHydrationWarning
      >
        {/* Pass the server-determined theme and language to the client shell */}
        <ClientShell theme={theme} language={language}>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}
