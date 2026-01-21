'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Homework, HomeworkSubmission, UserProfile } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Download, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import CreateHomeworkDialog from './create-homework-dialog';
import { format } from 'date-fns-jalali';
import SubmitHomeworkDialog from './submit-homework-dialog';
import { Badge } from './ui/badge';
import { useTranslation } from '@/providers/language-provider';
import ViewSubmissionsDialog from './homework/view-submissions-dialog';

interface HomeworkManagerProps {
  courseId: string;
  profile: UserProfile;
  isEnrolled: boolean;
}

export default function HomeworkManager({ courseId, profile, isEnrolled }: HomeworkManagerProps) {
  if (!profile) {
    return <Skeleton className="h-48 w-full" />;
  }
  
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, HomeworkSubmission>>({});
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [isViewSubmissionsDialogOpen, setIsViewSubmissionsDialogOpen] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState<Homework | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();

  const isInstructor = profile.role === 'instructor';

  const fetchHomeworkData = async () => {
    setLoading(true);
    try {
      // Fetch homework assignments
      const homeworkQuery = query(
        collection(db, 'courses', courseId, 'homework'),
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
      toast({ variant: 'destructive', title: t('toast.error'), description: t('homework.fetchError') });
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

  const handleOpenViewSubmissionsDialog = (homework: Homework) => {
    setSelectedHomework(homework);
    setIsViewSubmissionsDialogOpen(true);
  };

  const getStatus = (homework: Homework) => {
    const submission = submissions[homework.id];
    const isPastDue = homework.dueDate.toDate() < new Date();

    if (submission) {
      const isLate = submission.submittedAt.toDate() > homework.dueDate.toDate();
      return isLate 
        ? { text: t('homework.statusSubmittedLate'), icon: Clock, color: 'text-yellow-600' }
        : { text: t('homework.statusSubmitted'), icon: CheckCircle2, color: 'text-green-600' };
    }
    
    return isPastDue
      ? { text: t('homework.statusMissed'), icon: AlertCircle, color: 'text-red-600' }
      : { text: t('homework.statusNotSubmitted'), icon: null, color: 'text-muted-foreground' };
  };

  if (loading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!isInstructor && !isEnrolled) {
    return (
      <Alert>
        <AlertTitle>{t('toast.accessDenied')}</AlertTitle>
        <AlertDescription>
          {t('homework.accessDenied')}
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
              {t('homework.create')}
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

      {selectedHomework && isInstructor && (
        <ViewSubmissionsDialog
            open={isViewSubmissionsDialogOpen}
            onOpenChange={setIsViewSubmissionsDialogOpen}
            homework={selectedHomework}
        />
      )}
      
      {selectedHomework && !isInstructor && (
        <SubmitHomeworkDialog
            open={isSubmitDialogOpen}
            onOpenChange={setIsSubmitDialogOpen}
            courseId={courseId}
            homework={selectedHomework}
            onUploadSuccess={fetchHomeworkData}
        />
      )}

      {homeworks.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">{t('homework.empty')}</p>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('homework.dialog.title')}</TableHead>
                <TableHead>{t('homework.dueDate')}</TableHead>
                <TableHead>{t('homework.attachment')}</TableHead>
                <TableHead className="text-left">{t('homework.status')}</TableHead>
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
                                {t('homework.download')}
                            </a>
                        </Button>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-left">
                      {isInstructor ? (
                        <Button variant="secondary" size="sm" onClick={() => handleOpenViewSubmissionsDialog(hw)}>
                            {t('homework.viewSubmissions')}
                        </Button>
                      ) : (
                        submission ? (
                            <div className='flex items-center gap-2'>
                                {status && status.icon && <status.icon className={`h-4 w-4 ${status.color}`} />}
                                <span className={`text-sm font-medium ${status?.color}`}>{status?.text}</span>
                            </div>
                        ) : (
                            new Date() < hw.dueDate.toDate() ? (
                                <Button size="sm" onClick={() => handleOpenSubmitDialog(hw)}>
                                    {t('homework.submit')}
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
