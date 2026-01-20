'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';
import { useEffect, useState } from 'react';

export default function ClientShell({
  children,
  theme,
  language,
}: {
  children: React.ReactNode;
  theme: 'light' | 'dark';
  language: 'en' | 'fa';
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <GlobalProvider theme={theme} language={language}>
      {children}
      {isMounted ? <Toaster /> : null}
    </GlobalProvider>
  );
}
