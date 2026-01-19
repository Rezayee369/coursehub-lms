'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, doc } from 'firebase/firestore';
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

interface ExamsManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function ExamsManager({ courseId, profile, isEnrolled }: ExamsManagerProps) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<Record<string, ExamResult>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const isInstructor = profile.role === 'instructor';

  useEffect(() => {
    const fetchExamsAndResults = async () => {
      setLoading(true);
      try {
        // Fetch exams
        const examsQuery = query(
          collection(db, 'exams'),
          where('courseId', '==', courseId),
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
        toast({ variant: 'destructive', title: 'خطا', description: 'امکان بارگیری آزمون‌ها وجود ندارد.' });
      } finally {
        setLoading(false);
      }
    };
    fetchExamsAndResults();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, profile.uid, profile.role]);

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!isInstructor && !isEnrolled) {
    return (
      <Alert>
        <AlertTitle>دسترسی محدود</AlertTitle>
        <AlertDescription>
          برای مشاهده آزمون‌ها، ابتدا باید در این دوره ثبت‌نام کنید.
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
              ایجاد آزمون جدید
            </Link>
          </Button>
        </div>
      )}

      {exams.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">هنوز هیچ آزمونی برای این دوره ایجاد نشده است.</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>عنوان آزمون</TableHead>
                <TableHead className="w-[200px] text-left">وضعیت / عملیات</TableHead>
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
                        <span className="text-sm text-muted-foreground">ایجاد شده</span>
                      ) : (
                        hasTaken ? (
                          <Badge variant="secondary">
                            نمره: {result.score} از {result.totalQuestions}
                          </Badge>
                        ) : (
                          <Button asChild variant="default" size="sm">
                            <Link href={`/courses/${courseId}/exams/${exam.id}/take`}>
                              شروع آزمون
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
