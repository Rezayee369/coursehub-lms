'use client';

import { useEffect, useState } from 'react';
import { GlobalProvider } from '@/providers/global-provider';

export default function ClientShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return <GlobalProvider>{children}</GlobalProvider>;
}
