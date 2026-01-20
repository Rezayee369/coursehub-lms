'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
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
import { useTranslation } from '@/providers/language-provider';
import { deleteCloudinaryResource } from '@/app/actions/cloudinary';

interface LearningMaterialsManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function LearningMaterialsManager({ courseId, profile, isEnrolled }: LearningMaterialsManagerProps) {
  if (!profile) {
    return <Skeleton className="h-48 w-full" />;
  }
  
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<LearningMaterial | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<LearningMaterial | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();

  const isInstructor = profile.role === 'instructor';

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const materialsPath = `courses/${courseId}/materials`;
      const q = query(collection(db, materialsPath), orderBy('createdAt', 'asc'));
      const querySnapshot = await getDocs(q);
      const materialsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as LearningMaterial[];
      setMaterials(materialsList);
    } catch (error) {
      console.error("Error fetching materials:", error);
      toast({ variant: 'destructive', title: t('toast.error'), description: t('learningMaterials.toast.fetchError') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const handleDelete = async (material: LearningMaterial) => {
    if (!window.confirm(`${t('learningMaterials.deleteConfirm')} "${material.name}"?`)) return;

    try {
      await deleteCloudinaryResource(material.publicId);
      
      const materialDocRef = doc(db, `courses/${courseId}/materials`, material.id);
      await deleteDoc(materialDocRef);
      
      setMaterials(materials.filter(m => m.id !== material.id));
      if (selectedVideo?.id === material.id) setSelectedVideo(null);
      if (selectedPdf?.id === material.id) setSelectedPdf(null);
      toast({ title: t('toast.success'), description: t('learningMaterials.toast.deleteSuccess') });
    } catch (error) {
      console.error("Error deleting material:", error);
      toast({ variant: 'destructive', title: t('toast.error'), description: t('learningMaterials.toast.deleteError') });
    }
  };

  const handleSelectVideo = (material: LearningMaterial) => {
    setSelectedPdf(null);
    setSelectedVideo(material);
  }

  const handleSelectPdf = (material: LearningMaterial) => {
    setSelectedVideo(null);
    setSelectedPdf(material);
  }

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }
  
  if (!isInstructor && !isEnrolled) {
     return (
       <Alert>
         <AlertTitle>{t('toast.accessDenied')}</AlertTitle>
         <AlertDescription>
           {t('learningMaterials.accessDenied')}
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
            {t('learningMaterials.add')}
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
                {t('videoNotSupported')}
            </video>
        </div>
      )}

      {selectedPdf && (
        <div className="space-y-4">
            <h3 className="text-xl font-semibold">{selectedPdf.name}</h3>
            <div className='w-full aspect-[4/3] rounded-lg overflow-hidden border'>
                <iframe src={selectedPdf.url} className="w-full h-full" title={selectedPdf.name} />
            </div>
        </div>
      )}

      {materials.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">{t('learningMaterials.empty')}</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('learningMaterials.dialog.name')}</TableHead>
                <TableHead className="w-[120px] text-left">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {materials.map(material => (
                <TableRow key={material.id}>
                  <TableCell className="font-medium flex items-center gap-3">
                    {material.fileType.startsWith('video') ? <Video className="h-5 w-5 text-muted-foreground" /> : <File className="h-5 w-5 text-muted-foreground" />}
                    <span>{material.name}</span>
                  </TableCell>
                  <TableCell className="text-left">
                    <div className="flex items-center gap-2">
                      {isInstructor ? (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(material)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <>
                          {material.fileType.startsWith('video') ? (
                            <Button variant="outline" size="sm" onClick={() => handleSelectVideo(material)}>
                              {t('learningMaterials.play')}
                            </Button>
                          ) : material.fileType === 'application/pdf' ? (
                             <Button variant="outline" size="sm" onClick={() => handleSelectPdf(material)}>
                                {t('learningMaterials.preview')}
                            </Button>
                          ) : (
                            <Button variant="outline" size="sm" asChild>
                              <a href={material.url} target="_blank" rel="noopener noreferrer">
                                <Download className="ml-2 h-4 w-4" />
                                {t('learningMaterials.download')}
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
