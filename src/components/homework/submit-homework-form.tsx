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

const formSchema = z.object({
  file: z.instanceof(File).refine((file) => file.size > 0, 'A file is required.'),
});

interface SubmitHomeworkFormProps {
  courseId: string;
  homeworkId: string;
  studentId: string;
  onHomeworkSubmitted: () => void;
}

export default function SubmitHomeworkForm({ courseId, homeworkId, studentId, onHomeworkSubmitted }: SubmitHomeworkFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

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
      toast({ title: 'Success', description: 'Homework submitted successfully.' });
      onHomeworkSubmitted();
      form.reset();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Could not submit homework.',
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
              <FormLabel>Submission File</FormLabel>
              <FormControl>
                <Input type="file" onChange={(e) => handleFileChange(e, field)} disabled={isLoading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Submitting...' : 'Submit Homework'}
        </Button>
      </form>
    </Form>
  );
}
