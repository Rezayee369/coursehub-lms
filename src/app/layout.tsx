import type { ReactNode } from 'react';
import '@/app/globals.css';
import { cn } from '@/lib/utils';
import ClientShell from '@/providers/client-shell';
import { ptSans, vazirmatn } from '@/lib/fonts';

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={cn(ptSans.variable, vazirmatn.variable)}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-background font-sans antialiased"
        suppressHydrationWarning
      >
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
