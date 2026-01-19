'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { BookOpen, Library, Search } from 'lucide-react';
import { Separator } from './ui/separator';
import { useTranslation } from '@/providers/language-provider';

export default function StudentDashboard() {
  const { profile } = useAuth();
  const { t } = useTranslation();

  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const coursesQuery = query(collection(db, 'courses'));
        const coursesSnapshot = await getDocs(coursesQuery);
        const allCoursesList = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
        setAllCourses(allCoursesList);

        if (profile?.enrolledCourses && profile.enrolledCourses.length > 0) {
          const enrolled = allCoursesList.filter(course => profile.enrolledCourses.includes(course.id));
          setEnrolledCourses(enrolled);
        }
      } catch (error) {
        console.error('Error fetching student dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [profile]);

  if (loading) {
     return (
      <div className="space-y-12">
        <div>
            <Skeleton className="h-8 w-48 mb-6" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
            </div>
        </div>
         <Separator />
        <div>
            <Skeleton className="h-8 w-48 mb-6" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      
      {/* --- Enrolled Courses --- */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.myCourses')}</h2>
        {enrolledCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed border-muted">
            <BookOpen className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">{t('studentDashboard.emptyEnrolledTitle')}</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              {t('studentDashboard.emptyEnrolledDescription')}
            </p>
          </div>
        )}
      </div>

      <Separator />

      {/* --- All Courses --- */}
       <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.allCourses')}</h2>
        {allCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed border-muted">
            <Library className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">{t('studentDashboard.emptyAllTitle')}</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              {t('studentDashboard.emptyAllDescription')}
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
