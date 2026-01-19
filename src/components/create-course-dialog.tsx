'use client';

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
import { Label } from './ui/label';
import { useTranslation } from '@/providers/language-provider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const formSchemaFactory = (t: (key: any) => string) => z.object({
  title: z.string().min(5, t('instructorDashboard.createCourseDialog.validation.title')),
  description: z.string().min(20, t('instructorDashboard.createCourseDialog.validation.description')),
  category: z.string().min(1, t('instructorDashboard.createCourseDialog.validation.category')),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced'], {
    required_error: t('instructorDashboard.createCourseDialog.validation.level'),
  }),
  coverImage: z
    .instanceof(File)
    .refine((file) => file?.size > 0, t('instructorDashboard.createCourseDialog.validation.coverImage'))
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type),
      t('instructorDashboard.createCourseDialog.validation.imageType')
    ),
});

type FormData = z.infer<ReturnType<typeof formSchemaFactory>>;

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
  const { t } = useTranslation();
  const formSchema = formSchemaFactory(t);
  const isSubmitting = uploadProgress !== null;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      coverImage: undefined,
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
          <DialogTitle className="text-2xl">{t('instructorDashboard.createCourseDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('instructorDashboard.createCourseDialog.description')}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('instructorDashboard.createCourseDialog.courseTitle')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('instructorDashboard.createCourseDialog.courseTitlePlaceholder')} {...field} disabled={isSubmitting} />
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
                    <FormLabel>{t('instructorDashboard.createCourseDialog.courseDescription')}</FormLabel>
                    <FormControl>
                      <Textarea
                        id="description"
                        placeholder={t('instructorDashboard.createCourseDialog.courseDescriptionPlaceholder')}
                        className="min-h-[120px]"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('instructorDashboard.createCourseDialog.courseCategory')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('instructorDashboard.createCourseDialog.courseCategoryPlaceholder')} {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('instructorDashboard.createCourseDialog.courseLevel')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting} dir={document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('instructorDashboard.createCourseDialog.selectLevel')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Beginner">{t('levels.Beginner')}</SelectItem>
                        <SelectItem value="Intermediate">{t('levels.Intermediate')}</SelectItem>
                        <SelectItem value="Advanced">{t('levels.Advanced')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
              <FormField
                control={form.control}
                name="coverImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('instructorDashboard.createCourseDialog.coverImage')}</FormLabel>
                    <FormControl>
                      <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, field)} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isSubmitting && (
                <div className="space-y-2">
                    <Label>{t('instructorDashboard.createCourseDialog.uploading')}</Label>
                    <Progress value={uploadProgress} />
                    <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress ?? 0)}%</p>
                </div>
              )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                {t('instructorDashboard.createCourseDialog.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('instructorDashboard.createCourseDialog.creating') : t('instructorDashboard.createCourseDialog.create')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
