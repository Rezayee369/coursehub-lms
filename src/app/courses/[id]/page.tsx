'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Edit, Trash2, ImageOff } from 'lucide-react';
import { format } from 'date-fns-jalali';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import EditCourseDialog from '@/components/edit-course-dialog';
import { useTranslation } from '@/providers/language-provider';
import LearningMaterialsManager from '@/components/learning-materials-manager';
import ExamsManager from '@/components/exams-manager';
import HomeworkManager from '@/components/homework-manager';
import AttendanceManager from '@/components/attendance-manager';
import { deleteCloudinaryResource, deleteResourcesByPrefix } from '@/app/actions/cloudinary';

export default function CourseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, profile, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const isInstructor = profile?.role === 'instructor' && course?.instructorId === user?.uid;

  const fetchCourse = async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const courseDocRef = doc(db, 'courses', courseId);
      const courseDoc = await getDoc(courseDocRef);

      if (courseDoc.exists()) {
        setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
      } else {
        toast({
          variant: 'destructive',
          title: t('toast.error'),
          description: 'Course not found.',
        });
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: 'Failed to load course details.',
      });
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchCourse();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  useEffect(() => {
    if (profile?.enrolledCourses && courseId) {
      setIsEnrolled(profile.enrolledCourses.includes(courseId));
    }
  }, [profile, courseId]);

  const handleEnrollment = async () => {
    if (!user || !course) return;
    setIsEnrolling(true);
    const userDocRef = doc(db, 'users', user.uid);
    try {
      if (isEnrolled) {
        await updateDoc(userDocRef, { enrolledCourses: arrayRemove(course.id) });
        toast({ title: t('toast.success'), description: `${t('coursePage.unenrollToastSuccess')} ${course.title}` });
      } else {
        await updateDoc(userDocRef, { enrolledCourses: arrayUnion(course.id) });
        toast({ title: t('toast.success'), description: `${t('coursePage.enrollToastSuccess')} ${course.title}` });
      }
      setIsEnrolled(!isEnrolled); 
    } catch (error) {
      toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.enrollToastError') });
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    setIsDeleting(true);
    try {
      const folderPrefix = `courses/${course.id}`;
      await deleteResourcesByPrefix(folderPrefix);

      await deleteDoc(doc(db, 'courses', course.id));
      
      toast({ title: t('toast.success'), description: t('coursePage.deleteToastSuccess') });
      router.push('/dashboard');
    } catch (error) {
      console.error("Error deleting course:", error);
      toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.deleteToastError') });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateCourse = async (data: Partial<{ title: string; description: string; category: string; level: 'Beginner' | 'Intermediate' | 'Advanced'; coverImage: File; }>) => {
    if (!course) return;
    
    try {
      const dataToUpdate: any = {};
      if (data.title) dataToUpdate.title = data.title;
      if (data.description) dataToUpdate.description = data.description;
      if (data.category) dataToUpdate.category = data.category;
      if (data.level) dataToUpdate.level = data.level;
  
      if (data.coverImage) {
        try {
          setUploadProgress(0);
          const folder = `courses/${course.id}`;

          if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) {
            throw new Error('Cloudinary configuration is missing for upload preset.');
          }
  
          const formData = new FormData();
          formData.append('file', data.coverImage);
          formData.append('folder', folder);
          formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET);
  
          const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;
          
          const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', (e) => {
              if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                setUploadProgress(Math.round(percentComplete));
              }
            });
  
            xhr.addEventListener('load', () => {
              if (xhr.status === 200) {
                try {
                  const response = JSON.parse(xhr.responseText);
                  resolve(response);
                } catch (error) {
                  reject(new Error('Failed to parse Cloudinary response'));
                }
              } else {
                reject(new Error(`Upload failed with status: ${xhr.statusText} (${xhr.status})`));
              }
            });
  
            xhr.addEventListener('error', () => {
              reject(new Error('Network error during upload'));
            });
  
            xhr.open('POST', endpoint);
            xhr.send(formData);
          });
  
          dataToUpdate.coverImageUrl = uploadResult.secure_url;
          dataToUpdate.coverImagePublicId = uploadResult.public_id;
  
          if (course.coverImagePublicId) {
            try {
              await deleteCloudinaryResource(course.coverImagePublicId);
            } catch (deleteError) {
              console.error('Failed to delete old image:', deleteError);
            }
          }
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
          throw new Error(t('coursePage.updateToastError'));
        }
      }
      
      if (Object.keys(dataToUpdate).length === 0) {
        setShowEditDialog(false);
        return;
      }
      
      const courseDocRef = doc(db, 'courses', course.id);
      await updateDoc(courseDocRef, dataToUpdate);
  
      setCourse(prev => prev ? { ...prev, ...dataToUpdate } : null);
      await fetchCourse();
      
      toast({ title: t('toast.success'), description: t('coursePage.updateToastSuccess') });
      setShowEditDialog(false);
  
    } catch (error) {
      console.error('Update error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({ 
        variant: 'destructive', 
        title: t('toast.error'), 
        description: `${t('coursePage.updateToastError')}: ${errorMessage}` 
      });
    } finally {
      setUploadProgress(null);
    }
  };


  if (loading || authLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Skeleton className="w-full aspect-video rounded-lg" />
            <Skeleton className="h-10 w-3/4 mt-6" />
            <Skeleton className="h-20 w-full mt-4" />
          </div>
          <div>
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!course || !profile) return null;

  return (
    <>
      <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="mb-8">
            <Button variant="ghost" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="ml-2 h-4 w-4" /> {t('coursePage.back')}
            </Button>
            {isInstructor && (
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowEditDialog(true)}>
                        <Edit className="ml-2 h-4 w-4" /> {t('coursePage.edit')}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                         <Button variant="destructive">
                            <Trash2 className="ml-2 h-4 w-4" /> {t('coursePage.delete')}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t('coursePage.deleteDialog.title')}</AlertDialogTitle>
                          <AlertDialogDescription>{t('coursePage.deleteDialog.description')}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={isDeleting}>{t('coursePage.deleteDialog.cancel')}</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteCourse} disabled={isDeleting}>
                            {isDeleting ? t('coursePage.deleteDialog.deleting') : t('coursePage.deleteDialog.confirm')}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                </div>
            )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2">
                 <div className="relative w-full aspect-video rounded-lg overflow-hidden mb-8 bg-muted">
                    {course.coverImageUrl ? (
                        <Image
                            src={course.coverImageUrl}
                            alt={course.title}
                            fill
                            className="object-cover"
                        />
                     ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <ImageOff className="h-16 w-16 text-muted-foreground" />
                        </div>
                     )}
                </div>
                <Tabs defaultValue="details" className="w-full">
                    <TabsList>
                        <TabsTrigger value="details">{t('coursePage.tabs.details')}</TabsTrigger>
                        <TabsTrigger value="materials">{t('coursePage.tabs.materials')}</TabsTrigger>
                        <TabsTrigger value="exams">{t('coursePage.tabs.exams')}</TabsTrigger>
                        <TabsTrigger value="homework">{t('coursePage.tabs.homework')}</TabsTrigger>
                        <TabsTrigger value="attendance">{t('coursePage.tabs.attendance')}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="details" className="mt-6">
                        <h1 className="text-4xl font-bold tracking-tight mb-4">{course.title}</h1>
                        <p className="text-lg text-muted-foreground">{course.description}</p>
                    </TabsContent>
                    <TabsContent value="materials" className="mt-6">
                        <LearningMaterialsManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />
                    </TabsContent>
                     <TabsContent value="exams" className="mt-6">
                        <ExamsManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />
                    </TabsContent>
                    <TabsContent value="homework" className="mt-6">
                        <HomeworkManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />
                    </TabsContent>
                    <TabsContent value="attendance" className="mt-6">
                         <AttendanceManager courseId={courseId} profile={profile} />
                    </TabsContent>
                </Tabs>
            </div>

            <div className="lg:sticky top-24">
                <div className="border rounded-lg p-6 space-y-4">
                    <h2 className="text-xl font-semibold">Course Information</h2>
                     <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t('coursePage.level')}</span>
                        <span className="font-medium">{t(`levels.${course.level}` as any)}</span>
                    </div>
                     <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t('coursePage.category')}</span>
                        <span className="font-medium">{course.category}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Instructor</span>
                        <span className="font-medium">{course.instructorName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t('coursePage.createdBy')}</span>
                        <span className="font-medium">{format(course.createdAt.toDate(), 'PPP')}</span>
                    </div>
                    
                    {profile.role === 'student' && (
                         <Button className="w-full" size="lg" onClick={handleEnrollment} disabled={isEnrolling}>
                            {isEnrolling 
                                ? (isEnrolled ? t('coursePage.enroll.unenrolling') : t('coursePage.enroll.enrolling')) 
                                : (isEnrolled ? t('coursePage.enroll.unenroll') : t('coursePage.enroll.enroll'))
                            }
                        </Button>
                    )}
                </div>
            </div>
        </div>
      </div>
      {isInstructor && course && (
        <EditCourseDialog 
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          course={course}
          onUpdate={handleUpdateCourse}
          uploadProgress={uploadProgress}
        />
      )}
    </>
  );
}
