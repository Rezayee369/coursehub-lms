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
import { useToast } from '@/hooks/use-toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuth();
  const formSchema = formSchemaFactory(t);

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
    if (!user) {
        toast({
            variant: 'destructive',
            title: t('toast.error'),
            description: t('instructorDashboard.toastCreateErrorAuth'),
        });
        return;
    }
    
    setIsSubmitting(true);
    const file = values.file;

    try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);
        formData.append("folder", `courses/${courseId}/materials`);

        const res = await fetch(
            `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`,
            {
              method: "POST",
              body: formData,
            }
        );

        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.error?.message || "Cloudinary upload failed");
        }

        const data = await res.json();

        const materialsPath = `courses/${courseId}/materials`;
        await addDoc(collection(db, materialsPath), {
            name: values.name,
            url: data.secure_url,
            publicId: data.public_id,
            fileType: file.type,
            createdAt: serverTimestamp(),
            uploadedBy: user.uid
        });

        toast({ title: t('toast.success'), description: t('learningMaterials.dialog.success') });
        form.reset();
        onUploadSuccess();
        onOpenChange(false);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : t('learningMaterials.dialog.uploadError');
        toast({ variant: 'destructive', title: t('toast.error'), description: errorMessage });
    } finally {
        setIsSubmitting(false);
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
                        <Input type="file" accept=".pdf,video/*" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
