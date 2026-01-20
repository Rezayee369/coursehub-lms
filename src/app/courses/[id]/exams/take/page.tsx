'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This is a placeholder page to resolve a routing conflict.
// It should be removed if possible.
export default function ConflictingExamPage() {
  const router = useRouter();
  useEffect(() => {
    // Redirect away immediately to avoid confusion.
    router.replace('/dashboard');
  }, [router]);

  return null; // Render nothing
}
