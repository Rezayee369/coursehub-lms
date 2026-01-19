'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import { CreateCourseDialog } from './create-course-dialog';
import { Button } from './ui/button';
import { PlusCircle } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchCourses = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const coursesCollection = collection(db, 'courses');
      const q = query(
        coursesCollection,
        where('instructorId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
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

  useEffect(() => {
    fetchCourses();
  }, [user]);

  const onCourseCreated = () => {
    fetchCourses();
    setIsDialogOpen(false);
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight">My Courses</h1>
        <CreateCourseDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onCourseCreated={onCourseCreated}
        >
          <Button onClick={() => setIsDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Create New Course
          </Button>
        </CreateCourseDialog>
      </div>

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
          <h3 className="text-xl font-semibold">You haven&apos;t created any courses yet.</h3>
          <p className="text-muted-foreground mt-2">
            Click the button above to get started and create your first course.
          </p>
        </div>
      )}
    </div>
  );
}
