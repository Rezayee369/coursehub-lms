'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { createQuestion, QuestionInput } from '@/services/exam/create-question';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const formSchema = z.object({
  type: z.enum(['essay', 'mcq', 'true_false']),
  question: z.string().min(1, 'Question text cannot be empty.'),
  option1: z.string().optional(),
  option2: z.string().optional(),
  option3: z.string().optional(),
  option4: z.string().optional(),
  mcqCorrectAnswer: z.string().optional(),
  tfCorrectAnswer: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.type === 'mcq') {
    if (!data.option1?.trim() || !data.option2?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'At least two options are required.', path: ['option1'] });
    }
    if (!data.mcqCorrectAnswer) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'You must select a correct answer.', path: ['mcqCorrectAnswer'] });
    }
  }
  if (data.type === 'true_false' && data.tfCorrectAnswer === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'You must select True or False as the correct answer.', path: ['tfCorrectAnswer'] });
  }
});

interface CreateQuestionFormProps {
  courseId: string;
  examId: string;
  onQuestionCreated: () => void;
}

export default function CreateQuestionForm({ courseId, examId, onQuestionCreated }: CreateQuestionFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: 'essay',
      question: '',
      option1: '',
      option2: '',
      option3: '',
      option4: '',
    },
  });

  const questionType = form.watch('type');

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      let payload: QuestionInput;

      if (values.type === 'mcq') {
        const options = [values.option1, values.option2, values.option3, values.option4].filter((opt): opt is string => !!opt?.trim());
        payload = {
          courseId, examId, type: 'mcq', question: values.question,
          options: options,
          correctAnswer: values.mcqCorrectAnswer!,
        };
      } else if (values.type === 'true_false') {
        payload = {
          courseId, examId, type: 'true_false', question: values.question,
          correctAnswer: values.tfCorrectAnswer === 'true',
        };
      } else {
        payload = {
          courseId, examId, type: 'essay', question: values.question,
        };
      }

      await createQuestion(payload as QuestionInput);
      toast({ title: 'Success', description: 'Question added successfully.' });
      form.reset({ type: 'essay', question: '', option1: '', option2: '', option3: '', option4: '' });
      onQuestionCreated();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Could not save the question.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  const watchedOptions = [
    form.watch('option1'), form.watch('option2'), form.watch('option3'), form.watch('option4')
  ].filter(o => o && o.trim());

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-4 border rounded-lg bg-card">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Question Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                <FormControl>
                  <SelectTrigger><SelectValue placeholder="Select a question type" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="essay">Essay (تشریحی)</SelectItem>
                  <SelectItem value="mcq">Multiple Choice (چهار گزینه‌ای)</SelectItem>
                  <SelectItem value="true_false">True / False (صحیح / غلط)</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="question"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Question Text</FormLabel>
              <FormControl><Textarea placeholder="Enter the question..." {...field} disabled={isLoading} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {questionType === 'mcq' && (
          <div className="space-y-4">
            <FormLabel>Options</FormLabel>
            <FormField control={form.control} name="option1" render={({ field }) => (<FormItem><FormControl><Input placeholder="Option 1" {...field} disabled={isLoading} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="option2" render={({ field }) => (<FormItem><FormControl><Input placeholder="Option 2" {...field} disabled={isLoading} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="option3" render={({ field }) => (<FormItem><FormControl><Input placeholder="Option 3 (optional)" {...field} disabled={isLoading} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="option4" render={({ field }) => (<FormItem><FormControl><Input placeholder="Option 4 (optional)" {...field} disabled={isLoading} /></FormControl><FormMessage /></FormItem>)} />
            <FormField
              control={form.control}
              name="mcqCorrectAnswer"
              render={({ field }) => (
                <FormItem className="pt-2">
                  <FormLabel>Correct Answer</FormLabel>
                  <FormControl>
                    <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-1">
                      {watchedOptions.map((opt, i) => (
                        <FormItem key={i} className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value={opt} /></FormControl>
                          <FormLabel className="font-normal">{opt}</FormLabel>
                        </FormItem>
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
          </div>
        )}
        {questionType === 'true_false' && (
          <FormField
            control={form.control}
            name="tfCorrectAnswer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Correct Answer</FormLabel>
                <FormControl>
                  <RadioGroup onValueChange={field.onChange} value={field.value} className="flex items-center gap-4">
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl><RadioGroupItem value="true" /></FormControl>
                      <FormLabel className="font-normal">True</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl><RadioGroupItem value="false" /></FormControl>
                      <FormLabel className="font-normal">False</FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
        )}
        <Button type="submit" disabled={isLoading}>{isLoading ? 'Saving...' : 'Add Question'}</Button>
      </form>
    </Form>
  );
}
