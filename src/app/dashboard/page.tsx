'use client';

import { useAuth } from '@/hooks/use-auth';
import StudentDashboard from '@/components/student-dashboard';
import InstructorDashboard from '@/components/instructor-dashboard';
import AdminDashboard from '@/components/admin-dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslation } from '@/providers/language-provider';

export default function DashboardPage() {
  const { profile, loading, user } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-80 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!profile) {
    // This case might happen briefly or if there's an error fetching the profile
    return (
       <div className="flex items-center justify-center h-full">
         <p>{t('dashboard.profileError')}</p>
       </div>
    );
  }

  return (
    <>
      {profile.role === 'student' && <StudentDashboard />}
      {profile.role === 'instructor' && <InstructorDashboard />}
      {profile.role === 'admin' && <AdminDashboard />}
    </>
  );
}
