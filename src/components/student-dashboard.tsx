'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import RecommendedCourses from './recommended-courses';

export default function StudentDashboard() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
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
    <div className="container mx-auto p-4">
      <RecommendedCourses />
      
      <h2 className="text-3xl font-bold tracking-tight mt-12 mb-6">All Courses</h2>
      
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-80 w-full" />
          ))}
        </div>
      ) : courses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map(course => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-card rounded-lg border border-dashed">
          <h3 className="text-xl font-semibold">No Courses Available</h3>
          <p className="text-muted-foreground mt-2">
            It looks like there are no courses here yet. Please check back later.
          </p>
        </div>
      )}
    </div>
  );
}
