'use client';

import { GlobalProvider } from '@/providers/global-provider';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <GlobalProvider>
      {children}
    </GlobalProvider>
  );
}
