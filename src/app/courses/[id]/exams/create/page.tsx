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
import { PlusCircle, Trash2, ArrowLeft } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const questionSchema = z.object({
    id: z.string(),
    text: z.string().min(1, { message: 'متن سوال الزامی است.' }),
    options: z.array(z.string().min(1, { message: 'متن گزینه الزامی است.' })).min(2, { message: 'حداقل دو گزینه لازم است.' }),
    correctAnswerIndex: z.coerce.number().min(0, { message: 'پاسخ صحیح باید انتخاب شود.' }),
});

const formSchema = z.object({
  title: z.string().min(5, { message: 'عنوان آزمون باید حداقل ۵ کاراکتر باشد.' }),
  questions: z.array(questionSchema).min(1, { message: 'آزمون باید حداقل یک سوال داشته باشد.' }),
});

type FormData = z.infer<typeof formSchema>;

export default function CreateExamPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const courseId = params.id as string;
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      questions: [{ id: 'q1', text: '', options: ['', ''], correctAnswerIndex: -1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions"
  });

  async function onSubmit(values: FormData) {
    setIsLoading(true);
    try {
        await addDoc(collection(db, 'exams'), {
            courseId,
            title: values.title,
            questions: values.questions,
            createdAt: serverTimestamp(),
        });
      toast({
        title: 'آزمون ایجاد شد',
        description: 'آزمون جدید با موفقیت به دوره اضافه شد.',
      });
      router.push(`/courses/${courseId}`);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'ایجاد آزمون ناموفق',
        description: error.message || 'خطای ناشناخته‌ای رخ داد.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
                <h1 className="text-3xl font-bold tracking-tight">ایجاد آزمون جدید</h1>
                <p className="text-muted-foreground mt-1">
                    برای این دوره یک آزمون جدید با سوالات چندگزینه‌ای بسازید.
                </p>
            </div>
        </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-lg">عنوان آزمون</FormLabel>
                <FormControl>
                  <Input placeholder="مثلاً: آزمون میان‌ترم فصل اول" {...field} disabled={isLoading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Separator />

          <div>
            <h2 className="text-2xl font-semibold mb-6">سوالات</h2>
            {fields.map((field, index) => (
                <div key={field.id} className="p-6 border rounded-lg mb-6 relative">
                    <FormLabel className="mb-4 block text-base">سوال {index + 1}</FormLabel>
                    <FormField
                        control={form.control}
                        name={`questions.${index}.text`}
                        render={({ field }) => (
                        <FormItem className="mb-4">
                            <FormControl>
                                <Textarea placeholder="متن سوال را اینجا وارد کنید..." {...field} disabled={isLoading} />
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
                                <FormLabel>گزینه‌ها (پاسخ صحیح را انتخاب کنید)</FormLabel>
                                <FormControl>
                                <RadioGroup
                                    onValueChange={radioField.onChange}
                                    defaultValue={radioField.value.toString()}
                                    className="space-y-2"
                                    dir="ltr"
                                    disabled={isLoading}
                                >
                                    {form.getValues(`questions.${index}.options`).map((_, optionIndex) => (
                                        <FormField
                                            key={`${field.id}-option-${optionIndex}`}
                                            control={form.control}
                                            name={`questions.${index}.options.${optionIndex}`}
                                            render={({ field: optionField }) => (
                                                <FormItem className="flex items-center gap-3">
                                                    <FormControl>
                                                        <RadioGroupItem value={optionIndex.toString()} />
                                                    </FormControl>
                                                    <Input {...optionField} placeholder={`گزینه ${optionIndex + 1}`} disabled={isLoading} />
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
                افزودن سوال
            </Button>
          </div>

          <Separator />
          
          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={isLoading}>
                {isLoading ? "در حال ذخیره آزمون..." : "ایجاد و ذخیره آزمون"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
