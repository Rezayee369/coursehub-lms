import { notFound } from 'next/navigation';

export default function ConflictingExamPage() {
  // This page is intentionally made to return a 404 Not Found error
  // to resolve a routing conflict with `../[examId]/take/page.tsx`.
  notFound();
}
