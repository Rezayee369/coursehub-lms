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
import { getCloudinarySignature } from '@/app/actions/cloudinary';

const formSchema = z.object({
  submissionFile: z
    .instanceof(File)
    .refine((file) => file?.size > 0, 'انتخاب فایل الزامی است.'),
});

type FormData = z.infer<typeof formSchema>;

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
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      submissionFile: undefined,
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: FormData) {
    if (!user) {
        toast({ variant: 'destructive', title: 'خطا', description: 'برای ارسال تکلیف باید وارد شوید.' });
        return;
    }

    setUploadProgress(0);
    const file = values.submissionFile;
    const folder = `courses/${courseId}/homeworkSubmissions/${user.uid}`;

    try {
      const { signature, timestamp } = await getCloudinarySignature(folder);
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY!);
      formData.append('signature', signature);
      formData.append('timestamp', timestamp.toString());
      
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
                  reject(new Error('Upload failed'));
              }
          };
          xhr.onerror = function () {
              reject(new Error('Upload failed with a network error.'));
          };
          xhr.send(formData);
      });
        
      const { secure_url, public_id } = await uploadPromise;

      await addDoc(collection(db, 'homeworkSubmissions'), {
        courseId,
        homeworkId: homework.id,
        studentId: user.uid,
        fileUrl: secure_url,
        publicId: public_id,
        submittedAt: serverTimestamp(),
      });
      toast({ title: 'موفقیت', description: 'تکلیف شما با موفقیت ارسال شد.' });
      form.reset();
      onUploadSuccess();
      onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: 'خطا در ذخیره‌سازی', description: 'امکان ذخیره اطلاعات ارسال وجود ندارد.' });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">ارسال تکلیف</DialogTitle>
          <DialogDescription>
            برای تکلیف «{homework.title}» فایل خود را بارگذاری کنید.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
             <FormField
                control={form.control}
                name="submissionFile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>انتخاب فایل تکلیف</FormLabel>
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
                {isSubmitting ? "در حال ارسال..." : "ارسال و پایان"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
