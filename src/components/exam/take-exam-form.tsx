'use client';

import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, getDocs, query } from 'firebase/firestore';
import { submitExam } from '@/services/exam/submit-exam';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from '@/providers/language-provider';

interface Question {
  id: string;
  type: 'essay' | 'mcq' | 'true_false';
  question: string;
  options?: string[];
}

interface TakeExamFormProps {
  courseId: string;
  examId: string;
  studentId: string;
}

const generateSchema = (questions: Question[], t: (key: any) => string) => {
  const schemaObject: { [key: string]: z.ZodType<any, any> } = {};
  questions.forEach(q => {
    schemaObject[q.id] = z.union([z.string(), z.boolean()]).refine(val => val !== undefined && val !== null && val !== '', {
      message: t('takeExamForm.validation.required'),
    });
  });
  return z.object(schemaObject);
};

export default function TakeExamForm({ courseId, examId, studentId }: TakeExamFormProps) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const formSchema = useMemo(() => generateSchema(questions, t), [questions, t]);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });
  
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const submissionRef = doc(db, 'courses', courseId, 'exams', examId, 'submissions', studentId);
        const submissionSnap = await getDoc(submissionRef);
        if (submissionSnap.exists()) {
          setAlreadySubmitted(true);
          return;
        }

        const questionsQuery = query(collection(db, 'courses', courseId, 'exams', examId, 'questions'));
        const questionsSnap = await getDocs(questionsQuery);
        const fetchedQuestions = questionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Question));
        setQuestions(fetchedQuestions);
      } catch (error) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('takeExamForm.toast.loadError') });
      } finally {
        setLoading(false);
      }
    };
    if (courseId && examId && studentId) {
      fetchData();
    }
  }, [courseId, examId, studentId, toast, t]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
      const answers = Object.entries(values).map(([questionId, rawAnswer]) => {
        let answer = rawAnswer;
        if (typeof rawAnswer === 'string' && (rawAnswer === 'true' || rawAnswer === 'false')) {
            answer = rawAnswer === 'true';
        }
        return { questionId, answer };
      });

      await submitExam({ courseId, examId, studentId, answers });
      toast({ title: t('toast.success'), description: t('takeExamForm.toast.submitSuccess') });
      setAlreadySubmitted(true);
    } catch (error) {
       toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: error instanceof Error ? error.message : t('takeExamForm.toast.submitError'),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-8">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
      </div>
    );
  }

  if (alreadySubmitted) {
    return (
      <div className="flex items-center justify-center p-8 border rounded-lg bg-card text-card-foreground">
        <h3 className="text-xl font-semibold">{t('takeExamForm.alreadySubmitted')}</h3>
      </div>
    );
  }
  
  if (questions.length === 0) {
      return <p className="text-center text-muted-foreground">{t('takeExamForm.noQuestions')}</p>;
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {questions.map((q, index) => (
          <FormField
            key={q.id}
            control={form.control}
            name={q.id}
            render={({ field }) => (
              <FormItem className="p-6 border rounded-lg bg-card">
                <FormLabel className="text-lg font-semibold">{t('takeExamForm.questionLabel', { number: index + 1 })} {q.question}</FormLabel>
                <FormControl className="pt-4">
                  {q.type === 'essay' ? (
                    <Textarea {...field} value={field.value ?? ''} disabled={isSubmitting}/>
                  ) : q.type === 'mcq' ? (
                    <RadioGroup onValueChange={field.onChange} value={field.value} disabled={isSubmitting} className="space-y-2">
                      {q.options?.map((opt, i) => (
                        <FormItem key={i} className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value={opt} /></FormControl>
                          <FormLabel className="font-normal">{opt}</FormLabel>
                        </FormItem>
                      ))}
                    </RadioGroup>
                  ) : q.type === 'true_false' ? (
                    <RadioGroup onValueChange={field.onChange} value={field.value?.toString()} disabled={isSubmitting} className="flex gap-4">
                       <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value="true" /></FormControl>
                          <FormLabel className="font-normal">{t('createQuestionForm.true')}</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value="false" /></FormControl>
                          <FormLabel className="font-normal">{t('createQuestionForm.false')}</FormLabel>
                        </FormItem>
                    </RadioGroup>
                  ) : null}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <Button type="submit" size="lg" disabled={isSubmitting || loading}>
          {isSubmitting ? t('takeExamForm.submitting') : t('takeExamForm.submit')}
        </Button>
      </form>
    </Form>
  );
}
