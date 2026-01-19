'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, deleteObject } from 'firebase/storage';
import type { LearningMaterial, UserProfile } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Trash2, File, Video, Download } from 'lucide-react';
import CreateMaterialDialog from './create-material-dialog';
import { Skeleton } from './ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

interface LearningMaterialsManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function LearningMaterialsManager({ courseId, profile, isEnrolled }: LearningMaterialsManagerProps) {
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<LearningMaterial | null>(null);
  const { toast } = useToast();

  const isInstructor = profile.role === 'instructor';

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'learningMaterials'),
        where('courseId', '==', courseId),
        orderBy('createdAt', 'asc')
      );
      const querySnapshot = await getDocs(q);
      const materialsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as LearningMaterial[];
      setMaterials(materialsList);
    } catch (error) {
      console.error("Error fetching materials:", error);
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان بارگیری محتوای آموزشی وجود ندارد.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const handleDelete = async (material: LearningMaterial) => {
    if (!window.confirm(`آیا از حذف فایل "${material.name}" مطمئن هستید؟`)) return;

    try {
      // Delete file from storage
      const fileRef = ref(storage, material.url);
      await deleteObject(fileRef);
      // Delete document from firestore
      await deleteDoc(doc(db, 'learningMaterials', material.id));
      setMaterials(materials.filter(m => m.id !== material.id));
      toast({ title: 'فایل حذف شد', description: 'فایل آموزشی با موفقیت حذف شد.' });
    } catch (error) {
      console.error("Error deleting material:", error);
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان حذف فایل وجود ندارد.' });
    }
  };

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }
  
  if (!isInstructor && !isEnrolled) {
     return (
       <Alert>
         <AlertTitle>دسترسی محدود</AlertTitle>
         <AlertDescription>
           برای مشاهده محتوای آموزشی، ابتدا باید در این دوره ثبت‌نام کنید.
         </AlertDescription>
       </Alert>
     );
  }

  return (
    <div className="space-y-6">
      {isInstructor && (
        <div className="flex justify-end">
          <Button onClick={() => setIsDialogOpen(true)}>
            <PlusCircle className="ml-2 h-4 w-4" />
            افزودن فایل آموزشی
          </Button>
          <CreateMaterialDialog
            open={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            courseId={courseId}
            onUploadSuccess={fetchMaterials}
          />
        </div>
      )}

      {selectedVideo && (
        <div className="space-y-4">
            <h3 className="text-xl font-semibold">{selectedVideo.name}</h3>
            <video key={selectedVideo.id} controls className="w-full aspect-video rounded-lg bg-black">
                <source src={selectedVideo.url} type={selectedVideo.fileType} />
                مرورگر شما از تگ ویدیو پشتیبانی نمی‌کند.
            </video>
        </div>
      )}

      {materials.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">هنوز هیچ فایل آموزشی برای این دوره بارگذاری نشده است.</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>نام فایل</TableHead>
                <TableHead className="w-[120px]">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {materials.map(material => (
                <TableRow key={material.id}>
                  <TableCell className="font-medium flex items-center gap-3">
                    {material.fileType.startsWith('video') ? <Video className="h-5 w-5 text-muted-foreground" /> : <File className="h-5 w-5 text-muted-foreground" />}
                    <span>{material.name}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {isInstructor ? (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(material)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <>
                          {material.fileType.startsWith('video') ? (
                            <Button variant="outline" size="sm" onClick={() => setSelectedVideo(material)}>
                              پخش
                            </Button>
                          ) : (
                            <Button variant="outline" size="sm" asChild>
                              <a href={material.url} target="_blank" rel="noopener noreferrer">
                                <Download className="ml-2 h-4 w-4" />
                                دانلود
                              </a>
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
