'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc, addDoc, collection, serverTimestamp, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';
import type { Exam, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Clock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTranslation } from '@/providers/language-provider';
import { Card, CardContent } from '@/components/ui/card';

export default function TakeExamPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  const courseId = params.id as string;
  const examId = params.examId as string;

  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showResultDialog, setShowResultDialog] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const form = useForm();
  const formRef = useRef<HTMLFormElement>(null);
  
  useEffect(() => {
    const fetchExam = async () => {
      setLoading(true);

      if (!user) {
        router.push('/login');
        return;
      }
      
      if (!examId) {
        setLoading(false);
        toast({ variant: 'destructive', title: t('toast.error'), description: 'Exam ID is missing.' });
        router.push(`/courses/${courseId}`);
        return;
      }

      const resultsQuery = query(collection(db, 'examResults'), where('studentId', '==', user.uid), where('examId', '==', examId));
      const resultsSnapshot = await getDocs(resultsQuery);
      if(!resultsSnapshot.empty) {
        toast({ variant: 'destructive', title: t('toast.error'), description: 'شما قبلا در این آزمون شرکت کرده‌اید.' });
        router.push(`/courses/${courseId}`);
        return;
      }

      const examDocRef = doc(db, 'courses', courseId, 'exams', examId);
      const examDoc = await getDoc(examDocRef);

      if (examDoc.exists()) {
        const examData = { id: examDoc.id, ...examDoc.data() } as Exam;
        setExam(examData);
        if (examData.duration) {
          setTimeLeft(examData.duration * 60);
        }
      } else {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('takeExamPage.toast.fetchError') });
        router.push(`/courses/${courseId}`);
      }
      setLoading(false);
    };

    if (courseId && user) {
      fetchExam();
    }
  }, [examId, courseId, user, router, toast, t]);
  
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime !== null && prevTime <= 1) {
          clearInterval(timer);
          if (formRef.current && !isLoading) {
            toast({ title: t('exams.timeUp'), description: "آزمون شما به صورت خودکار ثبت می‌شود."});
            formRef.current.requestSubmit();
          }
          return 0;
        }
        return prevTime !== null ? prevTime - 1 : null;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, toast, t, formRef, isLoading]);

  const formatTime = (seconds: number | null): string => {
    if (seconds === null) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  async function onSubmit(data: any) {
    if (!exam || !user) return;
    setIsLoading(true);

    let score = 0;
    const totalQuestions = exam.questions?.length || 0;

    if (totalQuestions > 0) {
        exam.questions?.forEach((q, index) => {
            const selectedAnswer = parseInt(data[`question_${index}`], 10);
            if (selectedAnswer === q.correctAnswerIndex) {
                score++;
            }
        });
    }

    try {
        await addDoc(collection(db, 'examResults'), {
            studentId: user.uid,
            examId: exam.id,
            courseId: courseId,
            score: score,
            totalQuestions: totalQuestions,
            submittedAt: serverTimestamp(),
        });

        // Gamification check
        if (totalQuestions > 0) {
            const scorePercentage = (score / totalQuestions) * 100;
            if (scorePercentage >= 90) {
              const userDocRef = doc(db, 'users', user.uid);
              const userDoc = await getDoc(userDocRef);
              if (userDoc.exists()) {
                const profile = userDoc.data() as UserProfile;
                const newPoints = (profile.points || 0) + 10;
                const newBadges = profile.badges || [];
                if (!newBadges.includes('top_scorer')) {
                  newBadges.push('top_scorer');
                }
                await updateDoc(userDocRef, {
                  points: newPoints,
                  badges: newBadges,
                });
                toast({
                  title: t('exams.gamificationToast.title'),
                  description: t('exams.gamificationToast.description'),
                });
              }
            }
        }

        setFinalScore(score);
        setShowResultDialog(true);
    } catch (error) {
        toast({ variant: 'destructive', title: t('toast.error'), description: t('takeExamPage.toast.submitError') });
    } finally {
        setIsLoading(false);
    }
  }
  
  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-8 max-w-3xl mx-auto">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!exam) return null;

  const totalQuestions = exam.questions?.length || 0;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className='flex-1'>
                <h1 className="text-3xl font-bold tracking-tight">{exam.title}</h1>
                <p className="text-muted-foreground mt-1">
                    {t('takeExamPage.subtitle')}
                </p>
            </div>
            {timeLeft !== null && (
                 <Card className="flex-shrink-0">
                    <CardContent className="p-3">
                         <div className="flex items-center gap-2 text-lg font-semibold">
                            <Clock className="h-5 w-5 text-muted-foreground" />
                            <span className="tabular-nums">{formatTime(timeLeft)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground text-center">{t('exams.timeLeft')}</p>
                    </CardContent>
                 </Card>
            )}
        </div>

        <Form {...form}>
            <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
                {totalQuestions > 0 ? (
                    exam.questions?.map((q, index) => (
                        <FormField
                            key={q.id || index}
                            control={form.control}
                            name={`question_${index}`}
                            rules={{ required: t('takeExamPage.validation.required') }}
                            render={({ field }) => (
                                <FormItem className="space-y-4 p-6 border rounded-lg">
                                    <FormLabel className="text-base font-semibold">{t('createExamPage.question')} {index + 1}: {q.text}</FormLabel>
                                    <FormControl>
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        className="space-y-2"
                                    >
                                        {q.options.map((option, optionIndex) => (
                                            <FormItem key={optionIndex} className="flex items-center space-x-reverse space-x-3 space-y-0 p-3 rounded-md hover:bg-muted transition-colors">
                                                <FormControl>
                                                    <RadioGroupItem value={optionIndex.toString()} />
                                                </FormControl>
                                                <FormLabel className="font-normal w-full cursor-pointer">
                                                    {option}
                                                </FormLabel>
                                            </FormItem>
                                        ))}
                                    </RadioGroup>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    ))
                ) : (
                    <p className="text-muted-foreground text-center py-8">{t('exams.empty')}</p>
                )}
                {totalQuestions > 0 && (
                  <div className="flex justify-end">
                      <Button type="submit" size="lg" disabled={isLoading}>
                          {isLoading ? t('takeExamPage.submitting') : t('takeExamPage.submit')}
                      </Button>
                  </div>
                )}
            </form>
        </Form>
        
        <AlertDialog open={showResultDialog} onOpenChange={setShowResultDialog}>
            <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{t('takeExamPage.resultDialog.title')}</AlertDialogTitle>
                <AlertDialogDescription>
                {t('takeExamPage.resultDialog.description', { score: finalScore, total: totalQuestions })}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogAction onClick={() => router.push(`/courses/${courseId}`)}>
                    {t('takeExamPage.resultDialog.backToCourse')}
                </AlertDialogAction>
            </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
