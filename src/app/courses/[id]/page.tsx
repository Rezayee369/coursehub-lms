'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { ArrowLeft, Calendar, Edit, ImageOff, Trash2, User, BarChart, Tag } from 'lucide-react';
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
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import EditCourseDialog from '@/components/edit-course-dialog';
import LearningMaterialsManager from '@/components/learning-materials-manager';
import ExamsManager from '@/components/exams-manager';
import HomeworkManager from '@/components/homework-manager';
import AttendanceManager from '@/components/attendance-manager';
import { useTranslation } from '@/providers/language-provider';
import { deleteCloudinaryResource, deleteResourcesByPrefix, getCloudinarySignature } from '@/app/actions/cloudinary';


export default function CourseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const courseId = params.id as string;

  const fetchCourse = async () => {
    setLoading(true);
    const courseDocRef = doc(db, 'courses', courseId);
    const courseDoc = await getDoc(courseDocRef);

    if (courseDoc.exists()) {
      setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
    } else {
      toast({ variant: 'destructive', title: t('toast.error'), description: t('exams.toast.fetchError') });
      router.push('/dashboard');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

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
        toast({ title: t('toast.success'), description: `${t('coursePage.unenrollToastSuccess')} ${course.title}` });
        setIsEnrolled(false);
      } else {
        await updateDoc(userDocRef, { enrolledCourses: arrayUnion(course.id) });
        toast({ title: t('toast.success'), description: `${t('coursePage.enrollToastSuccess')} ${course.title}` });
        setIsEnrolled(true);
      }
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
      // Delete all associated files in Cloudinary
      if (course.coverImagePublicId) {
        await deleteCloudinaryResource(course.coverImagePublicId);
      }
      await deleteResourcesByPrefix(`courses/${course.id}`);
      
      // Delete the course document from Firestore
      await deleteDoc(doc(db, 'courses', course.id));
      
      // Note: This does not delete sub-collections like exams, homework, materials etc. from Firestore.
      // A more robust solution would use a Firebase Function to handle cascading deletes.

      toast({ title: t('toast.success'), description: t('coursePage.deleteToastSuccess') });
      router.push('/dashboard');
    } catch (error) {
      toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.deleteToastError') });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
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

      if(data.coverImage) {
        setUploadProgress(0);
        const folder = `courses/${course.id}`;
        const { signature, timestamp } = await getCloudinarySignature(folder);

        const formData = new FormData();
        formData.append('file', data.coverImage);
        formData.append('folder', folder);
        formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY!);
        formData.append('signature', signature);
        formData.append('timestamp', timestamp.toString());

        const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`;
        
        const res = await fetch(endpoint, { method: 'POST', body: formData });
        
        if (!res.ok) throw new Error('Cloudinary upload failed');

        const { secure_url, public_id } = await res.json();
        
        dataToUpdate.coverImageUrl = secure_url;
        dataToUpdate.coverImagePublicId = public_id;
        
        setUploadProgress(100);

        if (course.coverImagePublicId) {
          await deleteCloudinaryResource(course.coverImagePublicId);
        }
      }
      
      const courseDocRef = doc(db, 'courses', course.id);
      await updateDoc(courseDocRef, dataToUpdate);

      setCourse(prev => prev ? { ...prev, ...dataToUpdate } : null);
      toast({ title: t('toast.success'), description: t('coursePage.updateToastSuccess') });
      setShowEditDialog(false);

    } catch (error) {
      toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.updateToastError') });
    } finally {
        setUploadProgress(null);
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
        <ArrowLeft className="ml-2 h-4 w-4" />
        {t('coursePage.back')}
      </Button>

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1 space-y-4">
                <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
                <div className="flex items-center flex-wrap text-muted-foreground gap-x-6 gap-y-2 text-sm" dir="ltr">
                    <div className="flex items-center">
                        <User className="mr-2 h-4 w-4" />
                        <span>{course.instructorName}</span>
                    </div>
                    <div className="flex items-center">
                        <Calendar className="mr-2 h-4 w-4" />
                        <span>{t('coursePage.createdBy')} {format(course.createdAt.toDate(), 'PPP', { locale: faIR })}</span>
                    </div>
                     <div className="flex items-center">
                        <BarChart className="mr-2 h-4 w-4" />
                        <span>{t('coursePage.level')}: {t(`levels.${course.level}` as any)}</span>
                    </div>
                     <div className="flex items-center">
                        <Tag className="mr-2 h-4 w-4" />
                        <span>{t('coursePage.category')}: {course.category}</span>
                    </div>
                </div>
            </div>
            {isOwner && (
                <div className="flex gap-2 flex-shrink-0">
                    <Button variant="outline" onClick={() => setShowEditDialog(true)}>
                        <Edit className="ml-2 h-4 w-4" /> {t('coursePage.edit')}
                    </Button>
                    <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                        <Trash2 className="ml-2 h-4 w-4" /> {t('coursePage.delete')}
                    </Button>
                </div>
            )}
        </div>
      </div>
      
      <Tabs defaultValue="details" className="w-full mt-8">
        <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="details">{t('coursePage.tabs.details')}</TabsTrigger>
            <TabsTrigger value="materials">{t('coursePage.tabs.materials')}</TabsTrigger>
            <TabsTrigger value="exams">{t('coursePage.tabs.exams')}</TabsTrigger>
            <TabsTrigger value="homework">{t('coursePage.tabs.homework')}</TabsTrigger>
            <TabsTrigger value="attendance">{t('coursePage.tabs.attendance')}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="details" className="mt-6">
            <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
                <div className="md:col-span-2 space-y-6">
                    <p className="text-lg text-muted-foreground leading-relaxed">{course.description}</p>
                </div>
                <div className="md:col-span-1 space-y-4">
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-muted">
                        {course.coverImageUrl ? (
                        <Image src={course.coverImageUrl} alt={course.title} fill className="object-cover" />
                        ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <ImageOff className="h-12 w-12 text-muted-foreground" />
                        </div>
                        )}
                    </div>

                    {profile?.role === 'student' && (
                        <Button onClick={handleEnroll} disabled={isEnrolling} className="w-full">
                        {isEnrolling 
                            ? (isEnrolled ? t('coursePage.enroll.unenrolling') : t('coursePage.enroll.enrolling')) 
                            : (isEnrolled ? t('coursePage.enroll.unenroll') : t('coursePage.enroll.enroll'))}
                        </Button>
                    )}
                </div>
            </div>
        </TabsContent>
        
        <TabsContent value="materials" className="mt-6">
            {profile && <LearningMaterialsManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />}
        </TabsContent>
        
        <TabsContent value="exams" className="mt-6">
            {profile && <ExamsManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />}
        </TabsContent>

        <TabsContent value="homework" className="mt-6">
            {profile && <HomeworkManager courseId={courseId} profile={profile} isEnrolled={isEnrolled} />}
        </TabsContent>
        
        <TabsContent value="attendance" className="mt-6">
            {profile && <AttendanceManager courseId={courseId} profile={profile} />}
        </TabsContent>
      </Tabs>


      {isOwner && course && (
        <EditCourseDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          onUpdate={handleUpdateCourse}
          course={course}
          uploadProgress={uploadProgress}
        />
      )}

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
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
  );
}
