'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <GlobalProvider>
      {children}
      <Toaster />
    </GlobalProvider>
  );
}
