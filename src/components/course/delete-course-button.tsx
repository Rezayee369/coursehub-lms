'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/providers/language-provider';
import { deleteCourse } from '@/services/course/delete-course';

interface DeleteCourseButtonProps {
  courseId: string;
  isInstructor: boolean;
}

export default function DeleteCourseButton({ courseId, isInstructor }: DeleteCourseButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteCourse(courseId);
      toast({
        title: t('toast.success'),
        description: t('coursePage.deleteToastSuccess'),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('coursePage.deleteToastError');
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: errorMessage,
      });
      setIsDeleting(false);
    }
  };

  if (!isInstructor) {
    return null;
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" className="flex-1" disabled={isDeleting}>
          <Trash2 className="mr-2 h-4 w-4" />
          {isDeleting ? t('coursePage.deleteDialog.deleting') : t('coursePage.delete')}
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
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? t('coursePage.deleteDialog.deleting') : t('coursePage.deleteDialog.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
