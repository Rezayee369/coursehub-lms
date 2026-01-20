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
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import { faIR } from 'date-fns/locale';

const formSchema = z.object({
  title: z.string().min(3, 'عنوان تکلیف باید حداقل 3 کاراکتر باشد.'),
  description: z.string().optional(),
  dueDate: z.date({
    required_error: "انتخاب مهلت ارسال الزامی است.",
  }),
  attachment: z
    .instanceof(File)
    .optional(),
});

type FormData = z.infer<typeof formSchema>;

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

    try {
        if (attachmentFile) {
            const filePath = `courses/${courseId}/homeworkAttachments/${Date.now()}-${attachmentFile.name}`;
            const storageRef = ref(storage, filePath);
            const uploadTask = uploadBytesResumable(storageRef, attachmentFile);
            
            attachmentUrl = await new Promise((resolve, reject) => {
                uploadTask.on('state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    setUploadProgress(progress);
                },
                (error) => {
                    console.error("Upload error:", error);
                    toast({ variant: 'destructive', title: 'خطا در بارگذاری', description: 'امکان بارگذاری فایل پیوست وجود ندارد.' });
                    reject(error);
                },
                async () => {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                });
            });
        }

        await addDoc(collection(db, 'homework'), {
            courseId: courseId,
            title: values.title,
            description: values.description,
            dueDate: values.dueDate,
            attachmentUrl: attachmentUrl,
            createdAt: serverTimestamp(),
        });

        toast({ title: 'موفقیت', description: 'تکلیف جدید با موفقیت ایجاد شد.' });
        form.reset();
        onUploadSuccess();
        onOpenChange(false);
    } catch (error) {
        toast({ variant: 'destructive', title: 'خطا', description: 'امکان ایجاد تکلیف وجود ندارد.' });
    } finally {
        setUploadProgress(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSubmitting && onOpenChange(isOpen)}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">ایجاد تکلیف جدید</DialogTitle>
          <DialogDescription>
            برای دانشجویان این دوره یک تکلیف جدید تعریف کنید.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>عنوان تکلیف</FormLabel>
                  <FormControl>
                    <Input placeholder="مثلاً: تمرین فصل سوم" {...field} disabled={isSubmitting} />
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
                  <FormLabel>توضیحات (اختیاری)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="جزئیات و نیازمندی‌های تکلیف را اینجا بنویسید..." {...field} disabled={isSubmitting} />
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
                  <FormLabel>مهلت ارسال</FormLabel>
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
                            format(field.value, "PPP", { locale: faIR })
                          ) : (
                            <span>یک تاریخ انتخاب کنید</span>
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
                    <FormLabel>فایل پیوست (اختیاری)</FormLabel>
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
                {isSubmitting ? "در حال ایجاد..." : "ایجاد تکلیف"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
