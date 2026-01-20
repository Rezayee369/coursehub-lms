'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';
import { useEffect, useState } from 'react';

export default function ClientShell({
  children,
  theme,
}: {
  children: React.ReactNode;
  theme: 'light' | 'dark';
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <GlobalProvider theme={theme}>
      {children}
      {isMounted ? <Toaster /> : null}
    </GlobalProvider>
  );
}
