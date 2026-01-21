'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, setDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import CourseCard from './course-card';
import CreateCourseDialog from './create-course-dialog';
import { Button } from './ui/button';
import { PlusCircle, BookHeart } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/providers/language-provider';
import { getCloudinarySignature } from '@/app/actions/cloudinary';

export default function InstructorDashboard() {
  const { user, profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { t } = useTranslation();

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
        title: t('toast.error'),
        description: t('instructorDashboard.toastCreateErrorTitle'),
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

  const handleCreateCourse = async (data: { title: string; description: string; category: string; level: 'Beginner' | 'Intermediate' | 'Advanced'; coverImage: File; }) => {
    if (!user || !profile) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('instructorDashboard.toastCreateErrorAuth'),
      });
      return;
    }

    setUploadProgress(0);

    try {
      const courseDocRef = doc(collection(db, 'courses'));
      const courseId = courseDocRef.id;
      const folder = `courses/${courseId}`;

      const { timestamp, signature } = await getCloudinarySignature(folder);

      if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY) {
        throw new Error('Cloudinary public configuration is missing.');
      }

      const formData = new FormData();
      formData.append('file', data.coverImage);
      formData.append('folder', folder);
      formData.append('timestamp', timestamp.toString());
      formData.append('signature', signature);
      formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY);

      const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;

      const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', endpoint);

        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const percentComplete = (e.loaded / e.total) * 100;
            setUploadProgress(Math.round(percentComplete));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch (error) {
              reject(new Error('Failed to parse Cloudinary response'));
            }
          } else {
             try {
                const errorResponse = JSON.parse(xhr.responseText);
                reject(new Error(errorResponse.error?.message || `Upload failed with status: ${xhr.status}`));
            } catch {
                reject(new Error(`Upload failed with status: ${xhr.status}`));
            }
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        xhr.send(formData);
      });
      
      const { secure_url, public_id } = uploadResult;

      await setDoc(courseDocRef, {
        title: data.title,
        description: data.description,
        category: data.category,
        level: data.level,
        instructorId: user.uid,
        instructorName: profile.email,
        createdAt: serverTimestamp(),
        coverImageUrl: secure_url,
        coverImagePublicId: public_id,
      });

      toast({
        title: t('instructorDashboard.toastCreateSuccessTitle'),
        description: t('instructorDashboard.toastCreateSuccessDescription'),
      });
      
      await fetchCourses();
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('instructorDashboard.toastCreateErrorTitle'),
        description: error.message || 'An unexpected error occurred.',
      });
    } finally {
        setUploadProgress(null);
    }
  };
  
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('instructorDashboard.myCourses')}</h1>
          <p className="text-muted-foreground mt-1">
            {t('instructorDashboard.subtitle')}
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <PlusCircle className="ml-2 h-4 w-4" /> {t('instructorDashboard.createCourse')}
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
        <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed border-muted">
            <BookHeart className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-2xl font-semibold tracking-tight">{t('instructorDashboard.emptyTitle')}</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            {t('instructorDashboard.emptyDescription')}
          </p>
           <Button onClick={() => setIsDialogOpen(true)} className="mt-6">
            <PlusCircle className="ml-2 h-4 w-4" /> {t('instructorDashboard.createCourse')}
          </Button>
        </div>
      )}
    </div>
  );
}
