'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createHomework } from '@/services/homework/create-homework';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useTranslation } from '@/providers/language-provider';

const formSchemaFactory = (t: (key: any) => string) => z.object({
  title: z.string().min(1, { message: t('createHomeworkForm.validation.title') }),
  description: z.string().optional(),
  dueDate: z.date({ required_error: t('createHomeworkForm.validation.dueDate') }),
});

interface CreateHomeworkFormProps {
  courseId: string;
  instructorId: string;
  onHomeworkCreated: () => void;
}

export default function CreateHomeworkForm({ courseId, instructorId, onHomeworkCreated }: CreateHomeworkFormProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const formSchema = formSchemaFactory(t);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: '', description: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      await createHomework({
        courseId,
        instructorId,
        title: values.title,
        description: values.description || '',
        dueDate: values.dueDate,
      });
      toast({ title: t('toast.success'), description: t('createHomeworkForm.toast.success') });
      form.reset();
      onHomeworkCreated();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: error instanceof Error ? error.message : t('createHomeworkForm.toast.error'),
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
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('createHomeworkForm.title')}</FormLabel>
              <FormControl>
                <Input placeholder={t('createHomeworkForm.titlePlaceholder')} {...field} disabled={isLoading} />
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
              <FormLabel>{t('createHomeworkForm.description')}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('createHomeworkForm.descriptionPlaceholder')} {...field} disabled={isLoading} />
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
              <FormLabel>{t('createHomeworkForm.dueDate')}</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
                      className={cn('w-full pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
                      disabled={isLoading}
                    >
                      {field.value ? format(field.value, 'PPP') : <span>{t('createHomeworkForm.pickDate')}</span>}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading}>{isLoading ? t('createHomeworkForm.creating') : t('createHomeworkForm.create')}</Button>
      </form>
    </Form>
  );
}
