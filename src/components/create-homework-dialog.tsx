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
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns-jalali';
import { useTranslation } from '@/providers/language-provider';

const formSchemaFactory = (t: any) => z.object({
  title: z.string().min(3, { message: t('homework.dialog.validation.titleMin') }),
  description: z.string().optional(),
  dueDate: z.date({
    required_error: t('homework.dialog.validation.dueDate'),
  }),
  attachment: z
    .instanceof(File)
    .optional(),
});

type FormData = z.infer<ReturnType<typeof formSchemaFactory>>;

interface CreateHomeworkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  onUploadSuccess: () => void;
}

export default function CreateHomeworkDialog({
  open,
  onOpenChange,
  courseId,
  onUploadSuccess,
}: CreateHomeworkDialogProps) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();
  const formSchema = formSchemaFactory(t);
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      dueDate: undefined,
      attachment: undefined,
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: FormData) {
    setUploadProgress(0);
    const attachmentFile = values.attachment;
    let attachmentUrl = '';
    let publicId = '';

    try {
        if (attachmentFile) {
            const folder = `courses/${courseId}/homeworkAttachments`;
            
            const formData = new FormData();
            formData.append('file', attachmentFile);
            formData.append('folder', folder);
            formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);
            
            const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;

            const uploadResult = await new Promise<{ secure_url: string; public_id: string; }>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', endpoint);
                xhr.upload.onprogress = (e) => setUploadProgress((e.loaded / e.total) * 100);
                xhr.onload = () => {
                    if (xhr.status === 200) resolve(JSON.parse(xhr.responseText));
                    else reject(new Error(`Upload failed: ${xhr.statusText}`));
                };
                xhr.onerror = () => reject(new Error("Network error during upload."));
                xhr.send(formData);
            });
            attachmentUrl = uploadResult.secure_url;
            publicId = uploadResult.public_id;
        }

        await addDoc(collection(db, 'courses', courseId, 'homework'), {
            title: values.title,
            description: values.description,
            dueDate: values.dueDate,
            attachmentUrl: attachmentUrl,
            attachmentPublicId: publicId,
            createdAt: serverTimestamp(),
        });

        toast({ title: t('toast.success'), description: t('homework.dialog.toast.success') });
        form.reset();
        onUploadSuccess();
        onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('homework.dialog.toast.error') });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('homework.dialog.createTitle')}</DialogTitle>
          <DialogDescription>
            {t('homework.dialog.createDescription')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('homework.dialog.title')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('homework.dialog.titlePlaceholder')} {...field} disabled={isSubmitting} />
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
                  <FormLabel>{t('homework.dialog.description')}</FormLabel>
                  <FormControl>
                    <Textarea placeholder={t('homework.dialog.descriptionPlaceholder')} {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>{t('homework.dialog.dueDate')}</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                          disabled={isSubmitting}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>{t('homework.dialog.pickDate')}</span>
                          )}
                          <CalendarIcon className="mr-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="attachment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('homework.dialog.attachment')}</FormLabel>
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
                {isSubmitting ? t('homework.dialog.creatingButton') : t('homework.dialog.createButton')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
