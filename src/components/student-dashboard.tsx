'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query, doc, getDoc, where, documentId } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course, UserProfile } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { BookMarked, Library } from 'lucide-react';
import { Separator } from './ui/separator';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loadingEnrolled, setLoadingEnrolled] = useState(true);
  const [loadingAll, setLoadingAll] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      if (!user) return;

      setLoadingEnrolled(true);
      setLoadingAll(true);

      try {
        // Fetch user profile to get enrolled courses
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userProfile = userDoc.data() as UserProfile;
          const enrolledCourseIds = userProfile.enrolledCourses || [];

          if (enrolledCourseIds.length > 0) {
            const enrolledQuery = query(collection(db, 'courses'), where(documentId(), 'in', enrolledCourseIds));
            const enrolledSnapshot = await getDocs(enrolledQuery);
            const enrolledList = enrolledSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Course[];
            setEnrolledCourses(enrolledList);
          } else {
            setEnrolledCourses([]);
          }
        }
      } catch (error) {
        console.error('Error fetching enrolled courses:', error);
      } finally {
        setLoadingEnrolled(false);
      }

      try {
        // Fetch all courses
        const allCoursesQuery = query(collection(db, 'courses'), orderBy('createdAt', 'desc'));
        const allCoursesSnapshot = await getDocs(allCoursesQuery);
        const allCoursesList = allCoursesSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Course[];
        setAllCourses(allCoursesList);
      } catch (error) {
        console.error('Error fetching all courses:', error);
      } finally {
        setLoadingAll(false);
      }
    };

    fetchCourses();
  }, [user]);

  const loading = loadingEnrolled || loadingAll;

  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">My Courses</h2>
        {loadingEnrolled ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
          </div>
        ) : enrolledCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed">
            <Library className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">Your bookshelf is empty</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              You haven&apos;t enrolled in any courses yet. Browse the available courses below to get started.
            </p>
          </div>
        )}
      </div>

      <Separator />

      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">All Courses</h2>
        {loadingAll ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
          </div>
        ) : allCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed">
            <BookMarked className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">No Courses Available</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              It looks like there are no courses here yet. Please check back later!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
