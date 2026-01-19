'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { useAuth } from '@/hooks/use-auth';
import type { Course } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { ArrowLeft, Calendar, Edit, ImageOff, Trash2, User } from 'lucide-react';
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
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const courseId = params.id as string;

  const fetchCourse = async () => {
    setLoading(true);
    const courseDocRef = doc(db, 'courses', courseId);
    const courseDoc = await getDoc(courseDocRef);

    if (courseDoc.exists()) {
      setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
    } else {
      toast({ variant: 'destructive', title: 'دوره یافت نشد' });
      router.push('/dashboard');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
        toast({ title: 'لغو ثبت‌نام', description: `شما از دوره ${course.title} لغو ثبت‌نام شدید.` });
        setIsEnrolled(false);
      } else {
        await updateDoc(userDocRef, { enrolledCourses: arrayUnion(course.id) });
        toast({ title: 'ثبت‌نام موفق', description: `شما با موفقیت در دوره ${course.title} ثبت‌نام کردید.` });
        setIsEnrolled(true);
      }
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان به‌روزرسانی وضعیت ثبت‌نام وجود ندارد.' });
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    setIsDeleting(true);
    try {
      // Delete all files in the course's storage folder
      const courseFolderRef = ref(storage, `courses/${course.id}`);
      const fileList = await listAll(courseFolderRef);
      await Promise.all(fileList.items.map(itemRef => deleteObject(itemRef)));
      
      // Then delete firestore document
      await deleteDoc(doc(db, 'courses', course.id));
      
      toast({ title: 'دوره حذف شد', description: 'دوره با موفقیت حذف شد.' });
      router.push('/dashboard');
    } catch (error) {
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان حذف دوره وجود ندارد.' });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };
  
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

  const handleUpdateCourse = async (data: { title?: string; description?: string; coverImage?: File; }) => {
    if (!course) return;
    setUploadProgress(0);

    try {
      const dataToUpdate: any = {};
      if (data.title) dataToUpdate.title = data.title;
      if (data.description) dataToUpdate.description = data.description;

      if(data.coverImage) {
        const newCoverImagePath = `courses/${course.id}/cover-${data.coverImage.name}`;
        dataToUpdate.coverImageUrl = await uploadFile(data.coverImage, newCoverImagePath);
        if (course.coverImageUrl) {
          const oldCoverRef = ref(storage, course.coverImageUrl);
          deleteObject(oldCoverRef).catch(e => console.log("Old cover image could not be deleted or did not exist", e));
        }
      }
      setUploadProgress(100);
      
      const courseDocRef = doc(db, 'courses', course.id);
      await updateDoc(courseDocRef, dataToUpdate);

      setCourse(prev => prev ? { ...prev, ...dataToUpdate } : null);
      toast({ title: 'دوره به‌روزرسانی شد', description: 'دوره شما با موفقیت به‌روزرسانی شد.' });
      setShowEditDialog(false);

    } catch (error) {
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان به‌روزرسانی دوره وجود ندارد.' });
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
        بازگشت
      </Button>

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1 space-y-2">
                <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
                <div className="flex items-center text-muted-foreground space-x-6 text-sm" dir="ltr">
                    <div className="flex items-center">
                    <User className="mr-2 h-4 w-4" />
                    <span>{course.instructorName}</span>
                    </div>
                    <div className="flex items-center">
                    <Calendar className="mr-2 h-4 w-4" />
                    <span>ایجاد شده در {format(course.createdAt.toDate(), 'PPP', { locale: faIR })}</span>
                    </div>
                </div>
            </div>
            {isOwner && (
                <div className="flex gap-2 flex-shrink-0">
                    <Button variant="outline" onClick={() => setShowEditDialog(true)}>
                        <Edit className="ml-2 h-4 w-4" /> ویرایش
                    </Button>
                    <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                        <Trash2 className="ml-2 h-4 w-4" /> حذف
                    </Button>
                </div>
            )}
        </div>
      </div>
      
      <Tabs defaultValue="details" className="w-full mt-8">
        <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="details">جزئیات دوره</TabsTrigger>
            <TabsTrigger value="materials">محتوای آموزشی</TabsTrigger>
            <TabsTrigger value="exams">آزمون‌ها</TabsTrigger>
            <TabsTrigger value="homework">تکالیف</TabsTrigger>
            <TabsTrigger value="attendance">حضور و غیاب</TabsTrigger>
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
                            ? (isEnrolled ? "در حال لغو ثبت‌نام..." : "در حال ثبت‌نام...") 
                            : (isEnrolled ? "لغو ثبت‌نام" : "ثبت‌نام در دوره")}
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
            <AlertDialogTitle>آیا کاملاً مطمئن هستید؟</AlertDialogTitle>
            <AlertDialogDescription>
              این عمل قابل بازگشت نیست. این کار به طور دائم این دوره و تمام داده‌های آن را حذف می‌کند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCourse} disabled={isDeleting}>
              {isDeleting ? "در حال حذف..." : "بله، دوره را حذف کن"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
