import { redirect } from 'next/navigation';

export default function ConflictingExamPage() {
  // This page is intentionally made to redirect to resolve a build conflict.
  // The conflicting path is this file itself, which creates a static route segment
  // that clashes with the dynamic route at `../[examId]/take/page.tsx`.
  redirect('/dashboard');
}
