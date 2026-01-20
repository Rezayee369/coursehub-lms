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
import { getCloudinarySignature } from '@/app/actions/cloudinary';

const formSchema = z.object({
  name: z.string().min(3, 'نام فایل باید حداقل 3 کاراکتر باشد.'),
  file: z
    .instanceof(File)
    .refine((file) => file?.size > 0, 'انتخاب فایل الزامی است.'),
});

type FormData = z.infer<typeof formSchema>;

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
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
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

  async function onSubmit(values: FormData) {
    setUploadProgress(0);
    const file = values.file;
    const folder = `courses/${courseId}/materials`;

    try {
      const { signature, timestamp } = await getCloudinarySignature(folder);
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY!);
      formData.append('signature', signature);
      formData.append('timestamp', timestamp.toString());
      
      const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;
      
      // Note: Using XMLHttpRequest for progress tracking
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
                  reject(new Error('Upload failed'));
              }
          };
          xhr.onerror = function () {
              reject(new Error('Upload failed with a network error.'));
          };
          xhr.send(formData);
      });
        
      const { secure_url, public_id } = await uploadPromise;

      await addDoc(collection(db, 'learningMaterials'), {
        courseId: courseId,
        name: values.name,
        url: secure_url,
        publicId: public_id,
        fileType: file.type,
        createdAt: serverTimestamp(),
      });

      toast({ title: 'موفقیت', description: 'فایل آموزشی با موفقیت بارگذاری شد.' });
      form.reset();
      onUploadSuccess();
      onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: 'خطا در بارگذاری', description: 'امکان بارگذاری فایل وجود ندارد.' });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">افزودن فایل آموزشی</DialogTitle>
          <DialogDescription>
            یک فایل جدید (مانند PDF یا ویدیو) به این دوره اضافه کنید.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>نام نمایشی فایل</FormLabel>
                  <FormControl>
                    <Input placeholder="مثلاً: فصل اول - مقدمه" {...field} disabled={isSubmitting} />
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
                    <FormLabel>انتخاب فایل</FormLabel>
                    <FormControl>
                        <Input type="file" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isSubmitting && (
                <div className="space-y-2">
                    <Label>در حال بارگذاری...</Label>
                    <Progress value={uploadProgress} />
                    <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress ?? 0)}%</p>
                </div>
              )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                انصراف
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "در حال بارگذاری..." : "بارگذاری و ذخیره"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
