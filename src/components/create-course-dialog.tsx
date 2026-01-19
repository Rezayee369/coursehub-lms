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
import { Textarea } from '@/components/ui/textarea';
import { Progress } from './ui/progress';

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_FILE_TYPES = ["application/pdf", "video/mp4"];

const formSchema = z.object({
  title: z.string().min(5, 'عنوان باید حداقل 5 کاراکتر باشد.'),
  description: z.string().min(20, 'توضیحات باید حداقل 20 کاراکتر باشد.'),
  coverImage: z
    .instanceof(File)
    .refine((file) => file?.size > 0, 'تصویر کاور الزامی است.')
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type),
      ".jpg, .jpeg, .png and .webp files are accepted."
    ),
  learningFile: z
    .instanceof(File)
    .refine((file) => file?.size > 0, 'فایل آموزشی الزامی است.')
    .refine(
      (file) => ACCEPTED_FILE_TYPES.includes(file?.type),
      ".pdf and .mp4 files are accepted."
    ),
});

type FormData = z.infer<typeof formSchema>;

interface CreateCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (data: FormData) => Promise<void>;
  uploadProgress: number | null;
}

export default function CreateCourseDialog({
  open,
  onOpenChange,
  onCreate,
  uploadProgress,
}: CreateCourseDialogProps) {
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      coverImage: undefined,
      learningFile: undefined,
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: FormData) {
    await onCreate(values);
    form.reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">ایجاد دوره جدید</DialogTitle>
          <DialogDescription>
            برای ایجاد دوره جدید، جزئیات زیر را تکمیل کنید.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>عنوان دوره</FormLabel>
                  <FormControl>
                    <Input placeholder="مثلاً: مقدمه‌ای بر توسعه وب" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>توضیحات دوره</FormLabel>
                    <FormControl>
                      <Textarea
                        id="description"
                        placeholder="دوره خود را در چند جمله توصیف کنید..."
                        className="min-h-[120px]"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="coverImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>تصویر کاور دوره</FormLabel>
                    <FormControl>
                      <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="learningFile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>فایل محتوای آموزشی (PDF, MP4)</FormLabel>
                    <FormControl>
                      <Input type="file" accept=".pdf,.mp4" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isSubmitting && (
                <div className="space-y-2">
                    <Label>در حال بارگذاری فایل‌ها...</Label>
                    <Progress value={uploadProgress} />
                    <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress ?? 0)}%</p>
                </div>
              )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                انصراف
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "در حال ایجاد دوره..." : "ایجاد دوره"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
