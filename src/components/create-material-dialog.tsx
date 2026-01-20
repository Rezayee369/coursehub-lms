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
import { useTranslation } from '@/providers/language-provider';

const formSchemaFactory = (t: any) => z.object({
  name: z.string().min(3, { message: t('learningMaterials.dialog.nameMin') }),
  file: z.instanceof(File).refine((file) => file?.size > 0, { message: t('learningMaterials.dialog.fileRequired') }),
});


interface CreateMaterialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  onUploadSuccess: () => void;
}

export default function CreateMaterialDialog({
  open,
  onOpenChange,
  courseId,
  onUploadSuccess,
}: CreateMaterialDialogProps) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();
  const formSchema = formSchemaFactory(t);
  const isSubmitting = uploadProgress !== null;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      file: undefined,
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setUploadProgress(0);
    const file = values.file;
    const folder = `courses/${courseId}/materials`;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);
      
      const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;
      
      const uploadPromise = new Promise<{ secure_url: string; public_id: string; }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', endpoint, true);

          xhr.upload.onprogress = function (e) {
            if (e.lengthComputable) {
              const progress = (e.loaded / e.total) * 100;
              setUploadProgress(progress);
            }
          };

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

      const materialsPath = `courses/${courseId}/materials`;
      await addDoc(collection(db, materialsPath), {
        name: values.name,
        url: secure_url,
        publicId: public_id,
        fileType: file.type,
        createdAt: serverTimestamp(),
      });

      toast({ title: t('toast.success'), description: t('learningMaterials.dialog.success') });
      form.reset();
      onUploadSuccess();
      onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('learningMaterials.dialog.uploadError') });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('learningMaterials.dialog.title')}</DialogTitle>
          <DialogDescription>
            {t('learningMaterials.dialog.description')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('learningMaterials.dialog.name')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('learningMaterials.dialog.namePlaceholder')} {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="file"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('learningMaterials.dialog.file')}</FormLabel>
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
                {isSubmitting ? t('learningMaterials.dialog.uploading') : t('learningMaterials.dialog.upload')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
