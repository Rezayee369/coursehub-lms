'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  // This component ensures that all providers are rendered on both the server and the client,
  // allowing pages to use context hooks during Server-Side Rendering.
  // Potential hydration mismatches from providers that manipulate the DOM
  // are handled by `suppressHydrationWarning` in the root layout.
  return (
    <GlobalProvider>
      {children}
      <Toaster />
    </GlobalProvider>
  );
}
