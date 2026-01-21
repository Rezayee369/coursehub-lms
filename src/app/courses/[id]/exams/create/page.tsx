'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter, useParams } from 'next/navigation';
import { useState } from 'react';
import { PlusCircle, Trash2, ArrowLeft, Sparkles } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/providers/language-provider';
import { generateExamQuestions } from '@/ai/flows/generate-exam-questions';

const questionSchemaFactory = (t: any) => z.object({
    id: z.string(),
    text: z.string().min(1, { message: t('createExamPage.validation.questionText') }),
    options: z.array(z.string().min(1, { message: t('createExamPage.validation.optionText') })).min(2, { message: t('createExamPage.validation.optionsMin') }),
    correctAnswerIndex: z.coerce.number().min(0, { message: t('createExamPage.validation.correctAnswer') }),
});

const formSchemaFactory = (t: any) => z.object({
  title: z.string().min(5, { message: t('createExamPage.validation.titleMin') }),
  duration: z.coerce.number().positive({ message: t('createExamPage.validation.duration') }),
  questions: z.array(questionSchemaFactory(t)).min(1, { message: t('createExamPage.validation.questionMin') }),
});


export default function CreateExamPage() {
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const courseId = params.id as string;
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiTopic, setAiTopic] = useState('');

  const formSchema = formSchemaFactory(t);
  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      duration: 30,
      questions: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions"
  });

  async function onSubmit(values: FormData) {
    setIsLoading(true);
    try {
        await addDoc(collection(db, 'courses', courseId, 'exams'), {
            title: values.title,
            duration: values.duration,
            questions: values.questions,
            createdAt: serverTimestamp(),
        });
      toast({
        title: t('createExamPage.toast.success'),
        description: t('createExamPage.toast.successDescription'),
      });
      router.push(`/courses/${courseId}`);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('createExamPage.toast.error'),
        description: error.message || 'خطای ناشناخته‌ای رخ داد.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleGenerateQuestions = async () => {
      if (!aiTopic.trim()) {
          toast({ variant: 'destructive', title: t('toast.error'), description: 'Please enter a topic for the AI.' });
          return;
      }
      setIsGenerating(true);
      try {
          const result = await generateExamQuestions({
              topic: aiTopic,
              language: language.toUpperCase() as 'EN' | 'FA',
          });

          if (result.mcq && result.mcq.length > 0) {
              const newQuestions = result.mcq.map((q, i) => ({
                  id: `ai-q${Date.now()}-${i}`,
                  text: q.question,
                  options: q.options,
                  correctAnswerIndex: q.correctIndex,
              }));
              append(newQuestions);
              toast({ title: t('toast.success'), description: `${result.mcq.length} multiple-choice questions have been added.` });
          } else {
              toast({ title: t('toast.error'), description: 'The AI could not generate questions for this topic.' });
          }

      } catch (error) {
          toast({ variant: 'destructive', title: t('toast.error'), description: 'Failed to generate questions. Please try again.' });
          console.error("AI Generation Error:", error);
      } finally {
          setIsGenerating(false);
      }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('createExamPage.title')}</h1>
                <p className="text-muted-foreground mt-1">
                    {t('createExamPage.subtitle')}
                </p>
            </div>
        </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-lg">{t('createExamPage.examTitle')}</FormLabel>
                    <FormControl>
                    <Input placeholder={t('createExamPage.examTitlePlaceholder')} {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                <FormItem>
                    <FormLabel className="text-lg">{t('createExamPage.duration')}</FormLabel>
                    <FormControl>
                    <Input type="number" placeholder={t('createExamPage.durationPlaceholder')} {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />
          </div>

          <Separator />
          
          <div className="space-y-4 p-6 border rounded-lg bg-muted/50">
            <h3 className="text-xl font-semibold flex items-center gap-2"><Sparkles className="text-primary"/> Generate Questions with AI</h3>
            <p className="text-sm text-muted-foreground">Enter a topic and let AI generate multiple-choice questions for your exam.</p>
            <Textarea 
                placeholder="e.g., 'The basics of React Hooks' or 'The history of the Renaissance'" 
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                disabled={isGenerating}
            />
            <Button type="button" onClick={handleGenerateQuestions} disabled={isGenerating}>
                {isGenerating ? 'Generating...' : 'Generate Questions'}
            </Button>
          </div>

          <Separator />

          <div>
            <h2 className="text-2xl font-semibold mb-6">{t('createExamPage.questions')}</h2>
            
            {fields.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                    <p>No questions added yet.</p>
                    <p className="text-sm">Add questions manually below or use the AI generator above.</p>
                </div>
            )}

            {fields.map((field, index) => (
                <div key={field.id} className="p-6 border rounded-lg mb-6 relative">
                    <FormLabel className="mb-4 block text-base">{t('createExamPage.question')} {index + 1}</FormLabel>
                    <FormField
                        control={form.control}
                        name={`questions.${index}.text`}
                        render={({ field }) => (
                        <FormItem className="mb-4">
                            <FormControl>
                                <Textarea placeholder={t('createExamPage.questionTextPlaceholder')} {...field} disabled={isLoading} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    
                    <FormField
                        control={form.control}
                        name={`questions.${index}.correctAnswerIndex`}
                        render={({ field: radioField }) => (
                            <FormItem className="space-y-3">
                                <FormLabel>{t('createExamPage.optionsLabel')}</FormLabel>
                                <FormControl>
                                <RadioGroup
                                    onValueChange={radioField.onChange}
                                    defaultValue={radioField.value?.toString()}
                                    className="space-y-2"
                                    dir="ltr"
                                    disabled={isLoading}
                                >
                                    {form.getValues(`questions.${index}.options`)?.map((_, optionIndex) => (
                                        <FormField
                                            key={`${field.id}-option-${optionIndex}`}
                                            control={form.control}
                                            name={`questions.${index}.options.${optionIndex}`}
                                            render={({ field: optionField }) => (
                                                <FormItem className="flex items-center gap-3">
                                                    <FormControl>
                                                        <RadioGroupItem value={optionIndex.toString()} />
                                                    </FormControl>
                                                    <Input {...optionField} placeholder={`${t('createExamPage.optionPlaceholder')} ${optionIndex + 1}`} disabled={isLoading} />
                                                </FormItem>
                                            )}
                                        />
                                    ))}
                                </RadioGroup>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-4 left-4"
                        onClick={() => remove(index)}
                        disabled={isLoading}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ))}
             <Button
                type="button"
                variant="outline"
                onClick={() => append({ id: `q${fields.length+1}`, text: '', options: ['', ''], correctAnswerIndex: -1 })}
                disabled={isLoading}
            >
                <PlusCircle className="ml-2 h-4 w-4" />
                {t('createExamPage.addQuestion')}
            </Button>
          </div>

          <Separator />
          
          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={isLoading || fields.length === 0}>
                {isLoading ? t('createExamPage.saving') : t('createExamPage.save')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
