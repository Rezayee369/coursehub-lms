'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import RecommendedCourses from './recommended-courses';
import { useAuth } from '@/hooks/use-auth';
import { BookMarked } from 'lucide-react';

export default function StudentDashboard() {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const coursesCollection = collection(db, 'courses');
        const q = query(coursesCollection, orderBy('createdAt', 'desc'));
        const courseSnapshot = await getDocs(q);
        const coursesList = courseSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as Course[];
        setCourses(coursesList);
      } catch (error) {
        console.error('Error fetching courses:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  return (
    <div className="space-y-8">
      <div className="p-8 rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20">
          <h1 className="text-3xl font-bold tracking-tight">Welcome back, {profile?.email.split('@')[0] || 'Student'}!</h1>
          <p className="text-muted-foreground mt-2">
            Ready to dive in? Here are some recommendations just for you.
          </p>
      </div>

      <RecommendedCourses />
      
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">All Courses</h2>
        
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-lg" />
            ))}
          </div>
        ) : courses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card/50 rounded-lg border-2 border-dashed">
            <BookMarked className="w-16 h-16 text-primary mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">No Courses Available</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              It looks like there are no courses here yet. Please check back later, or ask an instructor to create one!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
