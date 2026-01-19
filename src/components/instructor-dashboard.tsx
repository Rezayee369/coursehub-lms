'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy, addDoc, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import CreateCourseDialog from './create-course-dialog';
import { Button } from './ui/button';
import { PlusCircle, BookHeart } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';

export default function InstructorDashboard() {
  const { user, profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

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
      toast({
        variant: 'destructive',
        title: 'خطا',
        description: 'خطا در بارگیری دوره‌ها.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCourses();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const uploadFile = (file: File, path: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const storageRef = ref(storage, path);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        }
      );
    });
  };

  const handleCreateCourse = async (data: { title: string; description: string; coverImage: File; learningFile: File; }) => {
    if (!user || !profile) {
      toast({
        variant: 'destructive',
        title: 'خطای احراز هویت',
        description: 'برای ایجاد دوره باید وارد شوید.',
      });
      return;
    }

    setUploadProgress(0);

    try {
      const courseDocRef = doc(collection(db, 'courses'));
      const courseId = courseDocRef.id;

      const coverImagePath = `courses/${courseId}/cover-${data.coverImage.name}`;
      const learningFilePath = `courses/${courseId}/content-${data.learningFile.name}`;

      const coverImageUrl = await uploadFile(data.coverImage, coverImagePath);
      setUploadProgress(50); // half-way after first upload
      const learningFileUrl = await uploadFile(data.learningFile, learningFilePath);
      setUploadProgress(100);

      await setDoc(courseDocRef, {
        title: data.title,
        description: data.description,
        instructorId: user.uid,
        instructorName: profile.email,
        createdAt: serverTimestamp(),
        coverImageUrl,
        learningFileUrl,
      });

      toast({
        title: 'دوره ایجاد شد',
        description: 'دوره جدید شما با موفقیت ایجاد شد.',
      });
      
      await fetchCourses();
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'خطا در ایجاد دوره',
        description: error.message || 'خطای غیرمنتظره‌ای رخ داد.',
      });
    } finally {
        setUploadProgress(null);
    }
  };
  
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">دوره‌های من</h1>
          <p className="text-muted-foreground mt-1">
            دوره‌های خود را اینجا ایجاد، مدیریت و منتشر کنید.
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <PlusCircle className="ml-2 h-4 w-4" /> ایجاد دوره جدید
        </Button>
      </div>

      <CreateCourseDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onCreate={handleCreateCourse}
        uploadProgress={uploadProgress}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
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
        <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed">
            <BookHeart className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-2xl font-semibold tracking-tight">بوم شما خالی است</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            به نظر می‌رسد هنوز هیچ دوره‌ای ایجاد نکرده‌اید. برای شروع و اشتراک‌گذاری دانش خود، روی دکمه بالا کلیک کنید.
          </p>
        </div>
      )}
    </div>
  );
}
