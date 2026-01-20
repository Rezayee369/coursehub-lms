'use client';

import { GlobalProvider } from '@/providers/global-provider';
import { Toaster } from '@/components/ui/toaster';
import { useEffect, useState } from 'react';

export default function ClientShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <GlobalProvider>
      {children}
      {isMounted ? <Toaster /> : null}
    </GlobalProvider>
  );
}
