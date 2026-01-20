import './globals.css';
import { ReactNode } from 'react';
import ClientShell from '@/providers/client-shell';
import { cn } from '@/lib/utils';
import { ptSans, vazirmatn } from '@/lib/fonts';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={cn(ptSans.variable, vazirmatn.variable)}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background font-sans antialiased">
        <ClientShell>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}
