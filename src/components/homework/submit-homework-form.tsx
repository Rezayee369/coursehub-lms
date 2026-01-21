'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { submitHomework } from '@/services/homework/submit-homework';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/providers/language-provider';

const formSchemaFactory = (t: (key: any) => string) => z.object({
  file: z.instanceof(File).refine((file) => file.size > 0, t('submitHomeworkForm.validation.file')),
});

interface SubmitHomeworkFormProps {
  courseId: string;
  homeworkId: string;
  studentId: string;
  onHomeworkSubmitted: () => void;
}

export default function SubmitHomeworkForm({ courseId, homeworkId, studentId, onHomeworkSubmitted }: SubmitHomeworkFormProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const formSchema = formSchemaFactory(t);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: any) => {
    if (e.target.files && e.target.files.length > 0) {
      field.onChange(e.target.files[0]);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const formData = new FormData();
    formData.append('file', values.file);
    formData.append('courseId', courseId);
    formData.append('homeworkId', homeworkId);
    formData.append('studentId', studentId);

    try {
      await submitHomework(formData);
      toast({ title: t('toast.success'), description: t('submitHomeworkForm.toast.success') });
      onHomeworkSubmitted();
      form.reset();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: error instanceof Error ? error.message : t('submitHomeworkForm.toast.error'),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="file"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('submitHomeworkForm.title')}</FormLabel>
              <FormControl>
                <Input type="file" onChange={(e) => handleFileChange(e, field)} disabled={isLoading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading}>
          {isLoading ? t('submitHomeworkForm.submitting') : t('submitHomeworkForm.submit')}
        </Button>
      </form>
    </Form>
  );
}
