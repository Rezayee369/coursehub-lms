'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { ArrowLeft, BookOpen, Calendar, Edit, ImageOff, Trash2, User } from 'lucide-react';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import EditCourseDialog from '@/components/edit-course-dialog';

export default function CourseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const courseId = params.id as string;

  useEffect(() => {
    if (courseId) {
      const fetchCourse = async () => {
        setLoading(true);
        const courseDocRef = doc(db, 'courses', courseId);
        const courseDoc = await getDoc(courseDocRef);

        if (courseDoc.exists()) {
          setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
        } else {
          toast({ variant: 'destructive', title: 'Course not found' });
          router.push('/dashboard');
        }
        setLoading(false);
      };
      fetchCourse();
    }
  }, [courseId, router, toast]);

  useEffect(() => {
    if (profile && course) {
      setIsEnrolled(profile.enrolledCourses?.includes(course.id) ?? false);
    }
  }, [profile, course]);

  const handleEnroll = async () => {
    if (!user || !course) return;
    setIsEnrolling(true);
    const userDocRef = doc(db, 'users', user.uid);
    try {
      if (isEnrolled) {
        await updateDoc(userDocRef, { enrolledCourses: arrayRemove(course.id) });
        toast({ title: 'Unenrolled', description: `You have been unenrolled from ${course.title}.` });
        setIsEnrolled(false);
      } else {
        await updateDoc(userDocRef, { enrolledCourses: arrayUnion(course.id) });
        toast({ title: 'Enrolled!', description: `You have successfully enrolled in ${course.title}.` });
        setIsEnrolled(true);
      }
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update enrollment.' });
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'courses', course.id));
      toast({ title: 'Course Deleted', description: 'The course has been successfully deleted.' });
      router.push('/dashboard');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not delete the course.' });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleUpdateCourse = async (data: { title: string; description: string }) => {
    if (!course) return;
    const courseDocRef = doc(db, 'courses', course.id);
    try {
      await updateDoc(courseDocRef, data);
      setCourse(prev => prev ? { ...prev, ...data } : null);
      toast({ title: 'Course Updated', description: 'Your course has been successfully updated.' });
      setShowEditDialog(false);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update the course.' });
    }
  };

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-8">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!course) {
    return null;
  }
  
  const isOwner = profile?.uid === course.instructorId;

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <Button variant="ghost" onClick={() => router.back()} className="mb-8">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Courses
      </Button>

      <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
        <div className="md:col-span-2 space-y-6">
          <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
          <div className="flex items-center text-muted-foreground space-x-6 text-sm">
            <div className="flex items-center">
              <User className="mr-2 h-4 w-4" />
              <span>{course.instructorName}</span>
            </div>
            <div className="flex items-center">
              <Calendar className="mr-2 h-4 w-4" />
              <span>Created on {format(course.createdAt.toDate(), 'PPP')}</span>
            </div>
          </div>
          <p className="text-lg text-muted-foreground leading-relaxed">{course.description}</p>
        </div>
        
        <div className="md:col-span-1 space-y-4">
          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-muted">
            {course.imageUrl ? (
              <Image src={course.imageUrl} alt={course.title} fill className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ImageOff className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>

          {profile?.role === 'student' && (
            <Button onClick={handleEnroll} disabled={isEnrolling} className="w-full">
              {isEnrolling 
                ? (isEnrolled ? "Unenrolling..." : "Enrolling...") 
                : (isEnrolled ? "Unenroll" : "Enroll Now")}
            </Button>
          )}

          {isOwner && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(true)} className="w-full">
                <Edit className="mr-2 h-4 w-4" /> Edit
              </Button>
              <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)} className="w-full">
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </Button>
            </div>
          )}
        </div>
      </div>

      {isOwner && course && (
        <EditCourseDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          onUpdate={handleUpdateCourse}
          course={course}
        />
      )}

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this course and all of its data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCourse} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Yes, delete course"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
