'use client';

import { useState, useEffect } from 'react';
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
import type { Course } from '@/lib/types';
import { Progress } from './ui/progress';
import { Label } from '@/components/ui/label';

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_FILE_TYPES = ["application/pdf", "video/mp4"];

const formSchema = z.object({
  title: z.string().min(5, 'عنوان باید حداقل 5 کاراکتر باشد.'),
  description: z.string().min(20, 'توضیحات باید حداقل 20 کاراکتر باشد.'),
  coverImage: z
    .instanceof(File)
    .optional()
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      ".jpg, .jpeg, .png and .webp files are accepted."
    ),
  learningFile: z
    .instanceof(File)
    .optional()
    .refine(
      (file) => !file || ACCEPTED_FILE_TYPES.includes(file.type),
      ".pdf and .mp4 files are accepted."
    ),
});

type FormData = z.infer<typeof formSchema>;

interface EditCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (data: Partial<FormData>) => Promise<void>;
  course: Course;
  uploadProgress: number | null;
}

export default function EditCourseDialog({
  open,
  onOpenChange,
  onUpdate,
  course,
  uploadProgress,
}: EditCourseDialogProps) {
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: course.title,
      description: course.description,
    },
  });
  
  useEffect(() => {
    if (course) {
      form.reset({
        title: course.title,
        description: course.description,
      });
    }
  }, [course, form, open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: FormData) {
    const changedValues: Partial<FormData> = {};
    if (values.title !== course.title) changedValues.title = values.title;
    if (values.description !== course.description) changedValues.description = values.description;
    if (values.coverImage) changedValues.coverImage = values.coverImage;
    if (values.learningFile) changedValues.learningFile = values.learningFile;

    if(Object.keys(changedValues).length > 0) {
      await onUpdate(changedValues);
    } else {
        onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isSubmitting) onOpenChange(isOpen)}}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">ویرایش دوره</DialogTitle>
          <DialogDescription>
            جزئیات دوره خود را در زیر به‌روزرسانی کنید.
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
                    <FormLabel>تصویر کاور جدید (اختیاری)</FormLabel>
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
                    <FormLabel>فایل محتوای جدید (اختیاری)</FormLabel>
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
                {isSubmitting ? "در حال ذخیره..." : "ذخیره تغییرات"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
