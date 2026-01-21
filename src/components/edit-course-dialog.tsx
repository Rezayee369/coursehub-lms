'use client';

import { useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/providers/language-provider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { generateCourseDescription } from '@/ai/flows/generate-course-description';
import { useToast } from '@/hooks/use-toast';
import { Sparkles } from 'lucide-react';
import { Separator } from './ui/separator';
import { rewriteText } from '@/ai/flows/rewrite-text';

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
    .optional()
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      t('instructorDashboard.createCourseDialog.validation.imageType')
    ),
});

type FormData = z.infer<ReturnType<typeof formSchemaFactory>>;

interface EditCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (data: Partial<FormData>) => Promise<void>;
  course: Course;
  isSubmitting: boolean;
}

export default function EditCourseDialog({
  open,
  onOpenChange,
  onUpdate,
  course,
  isSubmitting,
}: EditCourseDialogProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const formSchema = formSchemaFactory(t);

  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [rewriteStyle, setRewriteStyle] = useState<'Simple' | 'Academic' | 'Professional'>('Simple');
  const [rewriteAudience, setRewriteAudience] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [isRewriting, setIsRewriting] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: course?.title || '',
      description: course?.description || '',
      category: course?.category || '',
      level: course?.level || 'Beginner',
      coverImage: undefined,
    },
  });
  
  useEffect(() => {
    if (course && open) {
      form.reset({
        title: course.title || '',
        description: course.description || '',
        category: course.category || '',
        level: course.level || 'Beginner',
        coverImage: undefined,
      });
    }
  }, [course, form, open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      field.onChange(files[0]);
    } else {
      field.onChange(undefined);
    }
  };

  const handleGenerateDescription = async () => {
    if (!aiPrompt.trim()) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('instructorDashboard.createCourseDialog.validation.aiPrompt'),
      });
      return;
    }
    setIsGenerating(true);
    try {
      const result = await generateCourseDescription({
        courseContent: aiPrompt,
        language: language.toUpperCase() as 'FA' | 'EN',
      });
      form.setValue('description', result.description, { shouldValidate: true });
      toast({
        title: t('toast.success'),
        description: t('instructorDashboard.createCourseDialog.toast.descriptionGenerated'),
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('instructorDashboard.createCourseDialog.toast.descriptionGenerationFailed'),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRewriteDescription = async () => {
    const currentDescription = form.getValues('description');
    if (!currentDescription.trim()) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('instructorDashboard.createCourseDialog.toast.descriptionEmpty'),
      });
      return;
    }
    setIsRewriting(true);
    try {
      const result = await rewriteText({
        lessonText: currentDescription,
        style: rewriteStyle,
        targetAudience: rewriteAudience,
        language: language.toUpperCase() as 'FA' | 'EN',
      });
      form.setValue('description', result.rewrittenText, { shouldValidate: true });
      toast({
        title: t('toast.success'),
        description: t('instructorDashboard.createCourseDialog.toast.descriptionRewritten'),
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('instructorDashboard.createCourseDialog.toast.descriptionRewriteFailed'),
      });
    } finally {
      setIsRewriting(false);
    }
  };

  async function onSubmit(values: FormData) {
    const changedValues: Partial<FormData> = {};
    if (values.title !== course.title) changedValues.title = values.title;
    if (values.description !== course.description) changedValues.description = values.description;
    if (values.category !== course.category) changedValues.category = values.category;
    if (values.level !== course.level) changedValues.level = values.level;
    if (values.coverImage) changedValues.coverImage = values.coverImage;

    if (Object.keys(changedValues).length > 0) {
      await onUpdate(changedValues);
    } else {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isSubmitting) onOpenChange(isOpen); }}>
      <DialogContent className="sm:max-w-[480px] flex flex-col max-h-[90dvh]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('editCourseDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('editCourseDialog.description')}
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto pr-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pr-5">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('instructorDashboard.createCourseDialog.courseTitle')}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={t('instructorDashboard.createCourseDialog.courseTitlePlaceholder')} 
                        {...field} 
                        value={field.value || ''} 
                        disabled={isSubmitting} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4 rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center justify-between">
                  <FormLabel className="flex items-center gap-2 font-semibold">
                    <Sparkles className="h-5 w-5 text-primary" />
                    {t('instructorDashboard.createCourseDialog.generateDescriptionTitle')}
                  </FormLabel>
                </div>
                <p className="text-sm text-muted-foreground">
                  {t('instructorDashboard.createCourseDialog.generateDescriptionSubtitle')}
                </p>
                <Textarea
                  placeholder={t('instructorDashboard.createCourseDialog.generateDescriptionPlaceholder')}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={isGenerating || isSubmitting}
                  rows={3}
                />
                <Button
                  type="button"
                  onClick={handleGenerateDescription}
                  disabled={isGenerating || isSubmitting}
                  size="sm"
                >
                  {isGenerating ? t('instructorDashboard.createCourseDialog.generating') : t('instructorDashboard.createCourseDialog.generate')}
                </Button>

                <Separator className="my-4" />

                <FormLabel className="flex items-center gap-2 font-semibold">
                    <Sparkles className="h-5 w-5 text-primary" />
                    {t('instructorDashboard.createCourseDialog.rewriteDescriptionTitle')}
                </FormLabel>
                <p className="text-sm text-muted-foreground">
                    {t('instructorDashboard.createCourseDialog.rewriteDescriptionSubtitle')}
                </p>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-rewrite-style">{t('instructorDashboard.createCourseDialog.styleLabel')}</Label>
                        <Select onValueChange={(v) => setRewriteStyle(v as any)} defaultValue={rewriteStyle} disabled={isRewriting || isSubmitting || isGenerating}>
                            <SelectTrigger id="edit-rewrite-style">
                                <SelectValue placeholder={t('instructorDashboard.createCourseDialog.selectStyle')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Simple">{t('instructorDashboard.createCourseDialog.styles.Simple')}</SelectItem>
                                <SelectItem value="Academic">{t('instructorDashboard.createCourseDialog.styles.Academic')}</SelectItem>
                                <SelectItem value="Professional">{t('instructorDashboard.createCourseDialog.styles.Professional')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-rewrite-audience">{t('instructorDashboard.createCourseDialog.audienceLabel')}</Label>
                        <Select onValueChange={(v) => setRewriteAudience(v as any)} defaultValue={rewriteAudience} disabled={isRewriting || isSubmitting || isGenerating}>
                            <SelectTrigger id="edit-rewrite-audience">
                                <SelectValue placeholder={t('instructorDashboard.createCourseDialog.selectAudience')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Beginner">{t('levels.Beginner')}</SelectItem>
                                <SelectItem value="Intermediate">{t('levels.Intermediate')}</SelectItem>
                                <SelectItem value="Advanced">{t('levels.Advanced')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <Button
                    type="button"
                    onClick={handleRewriteDescription}
                    disabled={isRewriting || isSubmitting || isGenerating}
                    size="sm"
                >
                    {isRewriting ? t('instructorDashboard.createCourseDialog.rewriting') : t('instructorDashboard.createCourseDialog.rewrite')}
                </Button>
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('instructorDashboard.createCourseDialog.courseDescription')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('instructorDashboard.createCourseDialog.courseDescriptionPlaceholder')}
                        className="min-h-[120px]"
                        {...field}
                        value={field.value || ''}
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
                        <Input 
                          placeholder={t('instructorDashboard.createCourseDialog.courseCategoryPlaceholder')} 
                          {...field} 
                          value={field.value || ''}
                          disabled={isSubmitting} 
                        />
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
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value || 'Beginner'} 
                        disabled={isSubmitting} 
                        dir={language === 'fa' ? 'rtl' : 'ltr'}
                      >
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
                render={({ field: { value, onChange, ...field } }) => (
                  <FormItem>
                    <FormLabel>{t('editCourseDialog.newCoverImage')}</FormLabel>
                    <FormControl>
                      <Input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handleFileChange(e, { onChange })} 
                        disabled={isSubmitting}
                        {...field}
                      />
                    </FormControl>
                    {value && (
                      <p className="text-sm text-muted-foreground">
                        {value.name}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                  {t('instructorDashboard.createCourseDialog.cancel')}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t('editCourseDialog.saving') : t('editCourseDialog.save')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
