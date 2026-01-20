'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Calendar, Edit, Trash2, Library, GraduationCap, Tag, ImageOff } from 'lucide-react';
import { format } from 'date-fns';
import { faIR } from 'date-fns/locale';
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
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/providers/language-provider';

// Import the managers
import LearningMaterialsManager from '@/components/learning-materials-manager';
import ExamsManager from '@/components/exams-manager';
import HomeworkManager from '@/components/homework-manager';
import AttendanceManager from '@/components/attendance-manager';

// Import the dialog
import EditCourseDialog from '@/components/edit-course-dialog';

// Import server actions
import { getCloudinarySignature, deleteCloudinaryResource, deleteResourcesByPrefix } from '@/app/actions/cloudinary';

export default function CourseDetailPage() {
    // Hooks
    const router = useRouter();
    const params = useParams();
    const { user, profile, loading: authLoading } = useAuth();
    const { toast } = useToast();
    const { t, language } = useTranslation();

    // State
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [isEnrolled, setIsEnrolled] = useState(false);
    const [isEnrolling, setIsEnrolling] = useState(false);
    const [showEditDialog, setShowEditDialog] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);

    const courseId = params.id as string;

    // Fetch course data
    useEffect(() => {
        const fetchCourse = async () => {
            setLoading(true);
            const courseDocRef = doc(db, 'courses', courseId);
            const courseDoc = await getDoc(courseDocRef);

            if (courseDoc.exists()) {
                setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
            } else {
                toast({ variant: 'destructive', title: t('toast.error'), description: 'Course not found.' });
                router.push('/dashboard');
            }
            setLoading(false);
        };

        if (courseId) {
            fetchCourse();
        }
    }, [courseId, router, toast, t]);

    // Check enrollment status
    useEffect(() => {
        if (profile && course) {
            setIsEnrolled(profile.enrolledCourses?.includes(course.id) ?? false);
        }
    }, [profile, course]);

    // Handlers
    const handleEnrollment = async () => {
        if (!user || !profile) return;
        setIsEnrolling(true);
        const userDocRef = doc(db, 'users', user.uid);
        try {
            if (isEnrolled) {
                await updateDoc(userDocRef, {
                    enrolledCourses: arrayRemove(course!.id)
                });
                toast({ title: t('toast.success'), description: `${t('coursePage.unenrollToastSuccess')} ${course?.title}` });
            } else {
                 await updateDoc(userDocRef, {
                    enrolledCourses: arrayUnion(course!.id)
                });
                toast({ title: t('toast.success'), description: `${t('coursePage.enrollToastSuccess')} ${course?.title}` });
            }
            // Manually update profile to reflect change immediately
            if (profile.enrolledCourses) {
                profile.enrolledCourses = isEnrolled 
                    ? profile.enrolledCourses?.filter(id => id !== course!.id) 
                    : [...(profile.enrolledCourses || []), course!.id];
            }
            setIsEnrolled(!isEnrolled);
        } catch (error) {
            toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.enrollToastError') });
        } finally {
            setIsEnrolling(false);
        }
    };
    
    const handleUpdateCourse = async (data: Partial<{ title: string; description: string; category: string; level: 'Beginner' | 'Intermediate' | 'Advanced'; coverImage: File; }>) => {
      if (!course) return;
      setUploadProgress(0);
      try {
        const dataToUpdate: any = {};
        if (data.title) dataToUpdate.title = data.title;
        if (data.description) dataToUpdate.description = data.description;
        if (data.category) dataToUpdate.category = data.category;
        if (data.level) dataToUpdate.level = data.level;

        if (data.coverImage) {
          const folder = `courses/${course.id}`;
          const { signature, timestamp } = await getCloudinarySignature(folder);

          const formData = new FormData();
          formData.append('file', data.coverImage);
          formData.append('folder', folder);
          formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY!);
          formData.append('signature', signature);
          formData.append('timestamp', timestamp.toString());

          const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`;
          
          const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', (e) => {
              if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                setUploadProgress(Math.round(percentComplete));
              }
            });

            xhr.addEventListener('load', () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                try {
                  const response = JSON.parse(xhr.responseText);
                  resolve(response);
                } catch (error) {
                  reject(new Error('Failed to parse response'));
                }
              } else {
                reject(new Error(`Upload failed with status: ${xhr.status}`));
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
            await deleteCloudinaryResource(course.coverImagePublicId);
          }
        }
        
        const courseDocRef = doc(db, 'courses', course.id);
        await updateDoc(courseDocRef, dataToUpdate);

        setCourse(prev => prev ? { ...prev, ...dataToUpdate } as Course : null);
        toast({ title: t('toast.success'), description: t('coursePage.updateToastSuccess') });
        setShowEditDialog(false);

      } catch (error) {
        console.error('Update error:', error);
        toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.updateToastError') });
      } finally {
        setUploadProgress(null);
      }
    };
    
    const handleDeleteCourse = async () => {
      if (!course) return;
      setIsDeleting(true);
      try {
        // Delete all resources from cloudinary in the course folder
        await deleteResourcesByPrefix(`courses/${courseId}`);

        // Delete the course document from firestore
        await deleteDoc(doc(db, 'courses', courseId));

        toast({ title: t('toast.success'), description: t('coursePage.deleteToastSuccess') });
        router.push('/dashboard');
      } catch (error) {
         console.error('Delete error:', error);
         toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.deleteToastError') });
      } finally {
         setIsDeleting(false);
         setShowDeleteDialog(false);
      }
    };
    
    const formatDate = (timestamp: Timestamp | undefined) => {
        if (!timestamp) return '';
        const date = timestamp.toDate();
        const locale = language === 'fa' ? faIR : undefined;
        return format(date, 'PPP', { locale });
    };

    // Render logic
    if (loading || authLoading) {
        return (
            <div className="p-4 md:p-6 lg:p-8 space-y-8">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-96 w-full" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                </div>
            </div>
        );
    }

    if (!course || !profile) {
        return null;
    }

    const isInstructorOwner = profile.role === 'instructor' && course.instructorId === profile.uid;

    return (
        <div className="p-4 md:p-6 lg:p-8">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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
                                <ImageOff className="h-24 w-24 text-muted-foreground" />
                            </div>
                        )}
                    </div>
                    <Tabs defaultValue="details" className="w-full">
                        <TabsList className="grid w-full grid-cols-5 mb-6">
                           <TabsTrigger value="details">{t('coursePage.tabs.details')}</TabsTrigger>
                           <TabsTrigger value="materials">{t('coursePage.tabs.materials')}</TabsTrigger>
                           <TabsTrigger value="exams">{t('coursePage.tabs.exams')}</TabsTrigger>
                           <TabsTrigger value="homework">{t('coursePage.tabs.homework')}</TabsTrigger>
                           <TabsTrigger value="attendance">{t('coursePage.tabs.attendance')}</TabsTrigger>
                        </TabsList>
                        <TabsContent value="details">
                            <Card>
                                <CardContent className="pt-6">
                                    <p className="text-muted-foreground">{course.description}</p>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="materials">
                             <LearningMaterialsManager courseId={course.id} profile={profile} isEnrolled={isEnrolled} />
                        </TabsContent>
                        <TabsContent value="exams">
                             <ExamsManager courseId={course.id} profile={profile} isEnrolled={isEnrolled} />
                        </TabsContent>
                        <TabsContent value="homework">
                            <HomeworkManager courseId={course.id} profile={profile} isEnrolled={isEnrolled} />
                        </TabsContent>
                         <TabsContent value="attendance">
                            <AttendanceManager courseId={course.id} profile={profile} />
                        </TabsContent>
                    </Tabs>
                </div>
                <div className="lg:col-span-1 space-y-6">
                    {profile.role === 'student' && (
                        <Button onClick={handleEnrollment} disabled={isEnrolling} className="w-full" size="lg">
                            {isEnrolling 
                                ? (isEnrolled ? t('coursePage.enroll.unenrolling') : t('coursePage.enroll.enrolling')) 
                                : (isEnrolled ? t('coursePage.enroll.unenroll') : t('coursePage.enroll.enroll'))
                            }
                        </Button>
                    )}
                     {isInstructorOwner && (
                        <div className="flex gap-2">
                            <Button onClick={() => setShowEditDialog(true)} className="w-full">
                                <Edit className="mr-2 h-4 w-4" /> {t('coursePage.edit')}
                            </Button>
                             <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                                <AlertDialogTrigger asChild>
                                     <Button variant="destructive" className="w-full">
                                        <Trash2 className="mr-2 h-4 w-4" /> {t('coursePage.delete')}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>{t('coursePage.deleteDialog.title')}</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {t('coursePage.deleteDialog.description')}
                                    </AlertDialogDescription>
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
                    <Card>
                        <CardHeader>
                             <h3 className="text-lg font-semibold">{t('coursePage.tabs.details')}</h3>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="flex items-center gap-3">
                                <Library className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">{t('coursePage.category')}</p>
                                    <p className="font-medium">{course.category}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <GraduationCap className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">{t('coursePage.level')}</p>
                                    <p className="font-medium">{t(`levels.${course.level}` as any)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Tag className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">{t('instructorDashboard.myCourses')}</p>
                                    <p className="font-medium">{course.instructorName}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Calendar className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">{t('coursePage.createdBy')}</p>
                                    <p className="font-medium">{formatDate(course.createdAt)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {isInstructorOwner && (
                <EditCourseDialog
                    open={showEditDialog}
                    onOpenChange={setShowEditDialog}
                    course={course}
                    onUpdate={handleUpdateCourse}
                    uploadProgress={uploadProgress}
                />
            )}
        </div>
    );
}
