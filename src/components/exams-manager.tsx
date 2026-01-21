'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Exam, ExamResult, UserProfile } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Badge } from './ui/badge';
import { useTranslation } from '@/providers/language-provider';

interface ExamsManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function ExamsManager({ courseId, profile, isEnrolled }: ExamsManagerProps) {
  if (!profile) {
    return <Skeleton className="h-48 w-full" />;
  }

  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<Record<string, ExamResult>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { t } = useTranslation();

  const isInstructor = profile.role === 'instructor';

  useEffect(() => {
    const fetchExamsAndResults = async () => {
      setLoading(true);
      try {
        // Fetch exams
        const examsQuery = query(
          collection(db, 'courses', courseId, 'exams'),
          orderBy('createdAt', 'desc')
        );
        const examsSnapshot = await getDocs(examsQuery);
        const examsList = examsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Exam[];
        setExams(examsList);

        // Fetch student results for these exams
        if (profile.role === 'student' && examsList.length > 0) {
          const examIds = examsList.map(e => e.id);
          const resultsQuery = query(
            collection(db, 'examResults'),
            where('studentId', '==', profile.uid),
            where('examId', 'in', examIds)
          );
          const resultsSnapshot = await getDocs(resultsQuery);
          const resultsMap: Record<string, ExamResult> = {};
          resultsSnapshot.forEach(doc => {
            const result = doc.data() as ExamResult;
            resultsMap[result.examId] = result;
          });
          setResults(resultsMap);
        }
      } catch (error) {
        console.error("Error fetching exams data:", error);
        toast({ variant: 'destructive', title: t('toast.error'), description: t('exams.fetchError') });
      } finally {
        setLoading(false);
      }
    };

    if (courseId && (isInstructor || isEnrolled)) {
        fetchExamsAndResults();
    } else {
        setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, profile.uid, profile.role, isInstructor, isEnrolled]);

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!isInstructor && !isEnrolled) {
    return (
      <Alert>
        <AlertTitle>{t('toast.accessDenied')}</AlertTitle>
        <AlertDescription>
          {t('exams.accessDenied')}
        </AlertDescription>
      </Alert>
    );
 }

  return (
    <div className="space-y-6">
      {isInstructor && (
        <div className="flex justify-end">
          <Button asChild>
            <Link href={`/courses/${courseId}/exams/create`}>
              <PlusCircle className="ml-2 h-4 w-4" />
              {t('exams.create')}
            </Link>
          </Button>
        </div>
      )}

      {exams.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">{t('exams.empty')}</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('exams.title')}</TableHead>
                <TableHead className="w-[200px] text-left">{t('exams.status')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.map(exam => {
                const result = results[exam.id];
                const hasTaken = !!result;

                return (
                  <TableRow key={exam.id}>
                    <TableCell className="font-medium">{exam.title}</TableCell>
                    <TableCell className="text-left">
                      {isInstructor ? (
                        <span className="text-sm text-muted-foreground">{t('exams.created')}</span>
                      ) : (
                        hasTaken ? (
                          <Badge variant="secondary">
                            {t('exams.grade')}: {result.score} {t('exams.from')} {result.totalQuestions}
                          </Badge>
                        ) : (
                          <Button asChild variant="default" size="sm">
                            <Link href={`/courses/${courseId}/exams/${exam.id}/take`}>
                              {t('exams.start')}
                            </Link>
                          </Button>
                        )
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
