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

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);
  
  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (!profile) {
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
