'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, getMetadata } from 'firebase/storage';
import type { Homework, HomeworkSubmission, UserProfile } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Download, CheckCircle2, Clock, AlertCircle, Paperclip } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import CreateHomeworkDialog from './create-homework-dialog';
import { format } from 'date-fns-jalali';
import SubmitHomeworkDialog from './submit-homework-dialog';
import { Badge } from './ui/badge';

interface HomeworkManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function HomeworkManager({ courseId, profile, isEnrolled }: HomeworkManagerProps) {
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, HomeworkSubmission>>({});
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState<Homework | null>(null);
  const { toast } = useToast();

  const isInstructor = profile.role === 'instructor';

  const fetchHomeworkData = async () => {
    setLoading(true);
    try {
      // Fetch homework assignments
      const homeworkQuery = query(
        collection(db, 'homework'),
        where('courseId', '==', courseId),
        orderBy('createdAt', 'desc')
      );
      const homeworkSnapshot = await getDocs(homeworkQuery);
      const homeworksList = homeworkSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Homework[];
      setHomeworks(homeworksList);

      // Fetch student's submissions for these assignments
      if (profile.role === 'student' && homeworksList.length > 0) {
        const homeworkIds = homeworksList.map(h => h.id);
        const submissionsQuery = query(
          collection(db, 'homeworkSubmissions'),
          where('studentId', '==', profile.uid),
          where('homeworkId', 'in', homeworkIds)
        );
        const submissionsSnapshot = await getDocs(submissionsQuery);
        const submissionsMap: Record<string, HomeworkSubmission> = {};
        submissionsSnapshot.forEach(doc => {
          const submission = doc.data() as HomeworkSubmission;
          submissionsMap[submission.homeworkId] = submission;
        });
        setSubmissions(submissionsMap);
      }
    } catch (error) {
      console.error("Error fetching homework data:", error);
      toast({ variant: 'destructive', title: 'خطا', description: 'امکان بارگیری تکالیف وجود ندارد.' });
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (isEnrolled || isInstructor) {
      fetchHomeworkData();
    } else {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, profile.uid, isInstructor, isEnrolled]);

  const handleOpenSubmitDialog = (homework: Homework) => {
    setSelectedHomework(homework);
    setIsSubmitDialogOpen(true);
  };

  const getStatus = (homework: Homework) => {
    const submission = submissions[homework.id];
    const isPastDue = homework.dueDate.toDate() < new Date();

    if (submission) {
      const isLate = submission.submittedAt.toDate() > homework.dueDate.toDate();
      return isLate 
        ? { text: 'ارسال با تاخیر', icon: Clock, color: 'text-yellow-600' }
        : { text: 'ارسال شده', icon: CheckCircle2, color: 'text-green-600' };
    }
    
    return isPastDue
      ? { text: 'مهلت تمام شده', icon: AlertCircle, color: 'text-red-600' }
      : { text: 'در انتظار ارسال', icon: null, color: 'text-muted-foreground' };
  };

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!isInstructor && !isEnrolled) {
    return (
      <Alert>
        <AlertTitle>دسترسی محدود</AlertTitle>
        <AlertDescription>
          برای مشاهده تکالیف، ابتدا باید در این دوره ثبت‌نام کنید.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {isInstructor && (
        <>
          <div className="flex justify-end">
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <PlusCircle className="ml-2 h-4 w-4" />
              ایجاد تکلیف جدید
            </Button>
          </div>
          <CreateHomeworkDialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
            courseId={courseId}
            onUploadSuccess={fetchHomeworkData}
          />
        </>
      )}

      {selectedHomework && (
        <SubmitHomeworkDialog
            open={isSubmitDialogOpen}
            onOpenChange={setIsSubmitDialogOpen}
            courseId={courseId}
            homework={selectedHomework}
            onUploadSuccess={fetchHomeworkData}
        />
      )}

      {homeworks.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">هنوز هیچ تکلیفی برای این دوره ایجاد نشده است.</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>عنوان تکلیف</TableHead>
                <TableHead>مهلت ارسال</TableHead>
                <TableHead>پیوست</TableHead>
                <TableHead className="text-left">وضعیت / عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {homeworks.map(hw => {
                const status = isInstructor ? null : getStatus(hw);
                const submission = submissions[hw.id];

                return (
                  <TableRow key={hw.id}>
                    <TableCell className="font-medium">{hw.title}</TableCell>
                    <TableCell>{format(hw.dueDate.toDate(), 'PPP')}</TableCell>
                    <TableCell>
                      {hw.attachmentUrl ? (
                         <Button variant="ghost" size="sm" asChild>
                            <a href={hw.attachmentUrl} target="_blank" rel="noopener noreferrer">
                                <Download className="ml-2 h-4 w-4" />
                                دانلود
                            </a>
                        </Button>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-left">
                      {isInstructor ? (
                        <Badge variant="secondary">ایجاد شده</Badge>
                      ) : (
                        submission ? (
                            <div className='flex items-center gap-2'>
                                {status && status.icon && <status.icon className={`h-4 w-4 ${status.color}`} />}
                                <span className={`text-sm font-medium ${status?.color}`}>{status?.text}</span>
                            </div>
                        ) : (
                            new Date() < hw.dueDate.toDate() ? (
                                <Button size="sm" onClick={() => handleOpenSubmitDialog(hw)}>
                                    ارسال تکلیف
                                </Button>
                            ) : (
                                <div className='flex items-center gap-2'>
                                    {status && status.icon && <status.icon className={`h-4 w-4 ${status.color}`} />}
                                    <span className={`text-sm font-medium ${status?.color}`}>{status?.text}</span>
                                </div>
                            )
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
