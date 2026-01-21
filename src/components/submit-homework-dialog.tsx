'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Progress } from './ui/progress';
import { Label } from './ui/label';
import { useToast } from '@/hooks/use-toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Homework } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { useTranslation } from '@/providers/language-provider';
import { Textarea } from './ui/textarea';

const formSchemaFactory = (t: any) => z.object({
  answerText: z.string().optional(),
  submissionFile: z.instanceof(File).optional(),
}).refine(data => !!data.answerText || !!data.submissionFile, {
  message: t('homework.submitDialog.validation.oneRequired'),
  path: ['answerText'],
});


interface SubmitHomeworkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  homework: Homework;
  onUploadSuccess: () => void;
}

export default function SubmitHomeworkDialog({
  open,
  onOpenChange,
  courseId,
  homework,
  onUploadSuccess,
}: SubmitHomeworkDialogProps) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useTranslation();
  const formSchema = formSchemaFactory(t);
  const isSubmitting = uploadProgress !== null;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      answerText: '',
      submissionFile: undefined,
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('homework.submitDialog.toast.authError') });
        return;
    }

    setUploadProgress(0);
    const file = values.submissionFile;
    const answerText = values.answerText;
    const folder = `courses/${courseId}/homeworkSubmissions/${user.uid}`;
    
    const submissionData: any = {
        courseId,
        homeworkId: homework.id,
        studentId: user.uid,
        submittedAt: serverTimestamp(),
    };

    if (answerText) {
        submissionData.answerText = answerText;
    }

    try {
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);
        formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);

        const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;

        const xhr = new XMLHttpRequest();
        xhr.open('POST', endpoint, true);

        xhr.upload.onprogress = function (e) {
            if (e.lengthComputable) {
            const progress = (e.loaded / e.total) * 100;
            setUploadProgress(progress);
            }
        };

        const uploadPromise = new Promise<{ secure_url: string; public_id: string; }>((resolve, reject) => {
            xhr.onload = function () {
                if (xhr.status === 200) {
                    resolve(JSON.parse(xhr.responseText));
                } else {
                    reject(new Error(`Upload failed: ${xhr.statusText}`));
                }
            };
            xhr.onerror = function () {
                reject(new Error('Upload failed with a network error.'));
            };
            xhr.send(formData);
        });
            
        const { secure_url, public_id } = await uploadPromise;
        submissionData.fileUrl = secure_url;
        submissionData.publicId = public_id;
      }
      
      await addDoc(collection(db, 'homeworkSubmissions'), submissionData);
      toast({ title: t('toast.success'), description: t('homework.submitDialog.toast.success') });
      form.reset();
      onUploadSuccess();
      onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('homework.submitDialog.toast.saveError') });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('homework.submitDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('homework.submitDialog.description', { homeworkTitle: homework.title })}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <FormField
                control={form.control}
                name="answerText"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('homework.submitDialog.textAnswer')}</FormLabel>
                    <FormControl>
                        <Textarea placeholder={t('homework.submitDialog.textAnswerPlaceholder')} {...field} disabled={isSubmitting} rows={8} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            <div className="relative flex items-center">
                <div className="flex-grow border-t border-muted"></div>
                <span className="flex-shrink mx-4 text-xs text-muted-foreground uppercase">{t('homework.submitDialog.or')}</span>
                <div className="flex-grow border-t border-muted"></div>
            </div>
             <FormField
                control={form.control}
                name="submissionFile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('homework.submitDialog.file')}</FormLabel>
                    <FormControl>
                        <Input type="file" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isSubmitting && (
                <div className="space-y-2">
                    <Label>{t('learningMaterials.dialog.uploading')}</Label>
                    <Progress value={uploadProgress} />
                    <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress ?? 0)}%</p>
                </div>
              )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                {t('homework.dialog.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('homework.submitDialog.submittingButton') : t('homework.submitDialog.submitButton')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
