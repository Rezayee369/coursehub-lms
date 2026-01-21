'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove, collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Course, UserProfile } from '@/lib/types';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Calendar, Tag, BarChart2, Edit, Trash2, ImageOff } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { format } from 'date-fns';
import { useTranslation } from '@/providers/language-provider';
import EditCourseDialog from '@/components/edit-course-dialog';
import LearningMaterialsManager from '@/components/learning-materials-manager';
import ExamsManager from '@/components/exams-manager';
import HomeworkManager from '@/components/homework-manager';
import AttendanceManager from '@/components/attendance-manager';
import { deleteCloudinaryResource, deleteResourcesByPrefix, getCloudinarySignature } from '@/app/actions/cloudinary';

export default function CoursePage() {
    const router = useRouter();
    const params = useParams();
    const { user, profile } = useAuth();
    const { toast } = useToast();
    const { t } = useTranslation();
    
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [isEnrolled, setIsEnrolled] = useState(false);
    const [enrollmentLoading, setEnrollmentLoading] = useState(false);
    const [showEditDialog, setShowEditDialog] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);

    const courseId = params.id as string;
    const isInstructor = profile?.role === 'instructor' && course?.instructorId === user?.uid;
    
    const fetchCourse = async () => {
        if (!courseId) return;
        setLoading(true);
        const courseDocRef = doc(db, 'courses', courseId);
        const courseDoc = await getDoc(courseDocRef);

        if (courseDoc.exists()) {
            setCourse({ id: courseDoc.id, ...courseDoc.data() } as Course);
        } else {
            toast({ variant: 'destructive', title: 'Error', description: 'Course not found.' });
            router.push('/dashboard');
        }
        setLoading(false);
    };

    useEffect(() => {
        if (courseId) {
            fetchCourse();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    useEffect(() => {
        if (profile && course) {
            setIsEnrolled(profile.enrolledCourses?.includes(course.id) ?? false);
        }
    }, [profile, course]);

    const handleEnroll = async () => {
        if (!user || !course) return;
        setEnrollmentLoading(true);
        const userDocRef = doc(db, 'users', user.uid);
        try {
            await updateDoc(userDocRef, { enrolledCourses: arrayUnion(course.id) });
            setIsEnrolled(true);
            toast({ title: t('toast.success'), description: `${t('coursePage.enrollToastSuccess')} "${course.title}"` });
        } catch (error) {
            toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.enrollToastError') });
        } finally {
            setEnrollmentLoading(false);
        }
    };

    const handleUnenroll = async () => {
        if (!user || !course) return;
        setEnrollmentLoading(true);
        const userDocRef = doc(db, 'users', user.uid);
        try {
            await updateDoc(userDocRef, { enrolledCourses: arrayRemove(course.id) });
            setIsEnrolled(false);
            toast({ title: t('toast.success'), description: `${t('coursePage.unenrollToastSuccess')} "${course.title}"` });
        } catch (error) {
            toast({ variant: 'destructive', title: t('toast.error'), description: t('coursePage.enrollToastError') });
        } finally {
            setEnrollmentLoading(false);
        }
    };

    const handleDeleteCourse = async () => {
        if (!course) return;
        try {
            const subcollections = ['materials', 'exams', 'homework', 'attendance'];
            for (const sub of subcollections) {
                const subcollectionRef = collection(db, 'courses', course.id, sub);
                const snapshot = await getDocs(subcollectionRef);
                const batch = writeBatch(db);
                snapshot.docs.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
            }

            await deleteDoc(doc(db, 'courses', course.id));
            
            const folder = `courses/${course.id}`;
            await deleteResourcesByPrefix(folder);

            toast({ title: t('toast.success'), description: t('coursePage.deleteToastSuccess') });
            router.push('/dashboard');
        } catch (error) {
            console.error("Error deleting course:", error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            toast({ variant: 'destructive', title: t('toast.error'), description: `${t('coursePage.deleteToastError')}: ${errorMessage}` });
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
                setUploadProgress(0);
                const folder = `courses/${course.id}`;
                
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
                    
                    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
                    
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
            }
            
            if (Object.keys(dataToUpdate).length === 0) {
                setShowEditDialog(false);
                return;
            }
            
            const courseDocRef = doc(db, 'courses', course.id);
            await updateDoc(courseDocRef, dataToUpdate);

            await fetchCourse();
            
            toast({ title: t('toast.success'), description: t('coursePage.updateToastSuccess') });
            setShowEditDialog(false);

        } catch (error) {
            console.error('Update error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            toast({ variant: 'destructive', title: t('toast.error'), description: `${t('coursePage.updateToastError')}: ${errorMessage}` });
        } finally {
            setUploadProgress(null);
        }
    };

    if (loading) {
        return (
            <div className="p-4 md:p-6 lg:p-8 space-y-6">
                <Skeleton className="h-8 w-40" />
                <div className="grid md:grid-cols-3 gap-8">
                    <div className="md:col-span-2 space-y-4">
                        <Skeleton className="h-12 w-3/4" />
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-96 w-full" />
                    </div>
                    <div className="space-y-4">
                        <Skeleton className="h-48 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                </div>
            </div>
        );
    }
    
    if (!course) {
        return null;
    }

    return (
        <div className="p-4 md:p-6 lg:p-8">
            <Button variant="ghost" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('coursePage.back')}
            </Button>

            <div className="relative w-full h-64 md:h-80 lg:h-96 rounded-lg overflow-hidden mb-8 bg-muted">
                {course.coverImageUrl ? (
                    <Image
                        src={course.coverImageUrl}
                        alt={course.title}
                        fill
                        className="object-cover"
                        priority
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <ImageOff className="h-24 w-24 text-muted-foreground" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="absolute bottom-0 left-0 p-8">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">{course.title}</h1>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <Tabs defaultValue="details" className="w-full">
                        <TabsList>
                            <TabsTrigger value="details">{t('coursePage.tabs.details')}</TabsTrigger>
                            <TabsTrigger value="materials">{t('coursePage.tabs.materials')}</TabsTrigger>
                            <TabsTrigger value="exams">{t('coursePage.tabs.exams')}</TabsTrigger>
                            <TabsTrigger value="homework">{t('coursePage.tabs.homework')}</TabsTrigger>
                            <TabsTrigger value="attendance">{t('coursePage.tabs.attendance')}</TabsTrigger>
                        </TabsList>
                        <TabsContent value="details" className="mt-6">
                           <Card>
                                <CardHeader>
                                    <CardTitle>Course Description</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground whitespace-pre-wrap">{course.description}</p>
                                </CardContent>
                           </Card>
                        </TabsContent>
                        <TabsContent value="materials" className="mt-6">
                            <Card>
                                <CardHeader><CardTitle>{t('learningMaterials.title')}</CardTitle></CardHeader>
                                <CardContent>
                                    <LearningMaterialsManager courseId={course.id} profile={profile!} isEnrolled={isEnrolled} />
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="exams" className="mt-6">
                             <Card>
                                <CardHeader><CardTitle>{t('exams.title')}</CardTitle></CardHeader>
                                <CardContent>
                                    <ExamsManager courseId={course.id} profile={profile!} isEnrolled={isEnrolled} />
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="homework" className="mt-6">
                            <Card>
                                <CardHeader><CardTitle>{t('homework.title')}</CardTitle></CardHeader>
                                <CardContent>
                                    <HomeworkManager courseId={course.id} profile={profile!} isEnrolled={isEnrolled} />
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="attendance" className="mt-6">
                             <Card>
                                <CardHeader><CardTitle>{t('coursePage.tabs.attendance')}</CardTitle></CardHeader>
                                <CardContent>
                                    <AttendanceManager courseId={course.id} profile={profile!} />
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Course Info</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                           <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{t('coursePage.createdBy')} {format(course.createdAt.toDate(), 'PPP')}</span>
                           </div>
                           <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <span>{t('coursePage.category')}: {course.category}</span>
                           </div>
                           {course.level && (
                               <div className="flex items-center gap-2">
                                    <BarChart2 className="h-4 w-4 text-muted-foreground" />
                                    <span>{t('coursePage.level')}: {t(`levels.${course.level}` as any)}</span>
                               </div>
                           )}
                        </CardContent>
                        <CardFooter>
                            {isInstructor ? (
                                <div className="w-full flex gap-2">
                                    <Button onClick={() => setShowEditDialog(true)} className="flex-1">
                                        <Edit className="mr-2 h-4 w-4" /> {t('coursePage.edit')}
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" className="flex-1">
                                                <Trash2 className="mr-2 h-4 w-4" /> {t('coursePage.delete')}
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>{t('coursePage.deleteDialog.title')}</AlertDialogTitle>
                                                <AlertDialogDescription>{t('coursePage.deleteDialog.description')}</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>{t('coursePage.deleteDialog.cancel')}</AlertDialogCancel>
                                                <AlertDialogAction onClick={handleDeleteCourse}>{t('coursePage.deleteDialog.confirm')}</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            ) : profile?.role === 'student' ? (
                                isEnrolled ? (
                                    <Button variant="outline" onClick={handleUnenroll} disabled={enrollmentLoading} className="w-full">
                                        {enrollmentLoading ? t('coursePage.enroll.unenrolling') : t('coursePage.enroll.unenroll')}
                                    </Button>
                                ) : (
                                    <Button onClick={handleEnroll} disabled={enrollmentLoading} className="w-full">
                                        {enrollmentLoading ? t('coursePage.enroll.enrolling') : t('coursePage.enroll.enroll')}
                                    </Button>
                                )
                            ) : null}
                        </CardFooter>
                    </Card>
                </div>
            </div>

            {isInstructor && (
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
