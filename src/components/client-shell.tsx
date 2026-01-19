'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';
import { useState, useEffect } from 'react';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  return (
    <GlobalProvider>
      {children}
      {hasMounted ? <Toaster /> : null}
    </GlobalProvider>
  );
}
