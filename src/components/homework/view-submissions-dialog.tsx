'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Homework, HomeworkSubmission, UserProfile } from '@/lib/types';
import { Download, Sparkles, User } from 'lucide-react';
import { format } from 'date-fns-jalali';
import { useLanguage, useTranslation } from '@/providers/language-provider';
import { provideHomeworkFeedback } from '@/ai/flows/provide-homework-feedback';

interface ViewSubmissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  homework: Homework;
}

export default function ViewSubmissionsDialog({
  open,
  onOpenChange,
  homework,
}: ViewSubmissionsDialogProps) {
  const [submissions, setSubmissions] = useState<
    (HomeworkSubmission & { studentEmail?: string })[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [generatingFeedback, setGeneratingFeedback] = useState(false);
  const [feedbackTemplate, setFeedbackTemplate] = useState('');
  const { toast } = useToast();
  const { t, language } = useTranslation();

  useEffect(() => {
    if (!open) {
      setSubmissions([]);
      setFeedbackTemplate('');
      setLoading(true);
      return;
    }

    const fetchSubmissions = async () => {
      setLoading(true);
      try {
        const submissionsQuery = query(
          collection(db, 'homeworkSubmissions'),
          where('homeworkId', '==', homework.id),
          orderBy('submittedAt', 'desc')
        );
        const submissionsSnapshot = await getDocs(submissionsQuery);
        const submissionsList = submissionsSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() }) as HomeworkSubmission
        );

        if (submissionsList.length > 0) {
          const studentIds = [
            ...new Set(submissionsList.map((sub) => sub.studentId)),
          ];
          const usersQuery = query(
            collection(db, 'users'),
            where('uid', 'in', studentIds)
          );
          const usersSnapshot = await getDocs(usersQuery);
          const usersMap = new Map<string, string>();
          usersSnapshot.forEach((doc) => {
            const user = doc.data() as UserProfile;
            usersMap.set(user.uid, user.email);
          });

          const submissionsWithEmails = submissionsList.map((sub) => ({
            ...sub,
            studentEmail: usersMap.get(sub.studentId) || t('adminDashboard.unknownDate'),
          }));
          setSubmissions(submissionsWithEmails);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: t('toast.error'),
          description: t('viewSubmissionsDialog.toast.fetchError'),
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [homework.id, open, t, toast]);

  const handleGenerateFeedback = async () => {
    setGeneratingFeedback(true);
    setFeedbackTemplate('');
    try {
      const result = await provideHomeworkFeedback({
        homeworkTitle: homework.title,
        homeworkDescription: homework.description,
        language: language.toUpperCase() as 'EN' | 'FA',
      });
      setFeedbackTemplate(result.feedback);
      toast({
        title: t('toast.success'),
        description: t('viewSubmissionsDialog.toast.generateSuccess'),
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('viewSubmissionsDialog.toast.generateError'),
      });
    } finally {
      setGeneratingFeedback(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {t('viewSubmissionsDialog.title', { homeworkTitle: homework.title })}
          </DialogTitle>
          <DialogDescription>
            {t('viewSubmissionsDialog.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 rounded-lg border bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{t('viewSubmissionsDialog.aiHelperTitle')}</h3>
            <Button
              size="sm"
              onClick={handleGenerateFeedback}
              disabled={generatingFeedback}
            >
              <Sparkles className="ml-2 h-4 w-4" />
              {generatingFeedback
                ? t('viewSubmissionsDialog.generatingButton')
                : t('viewSubmissionsDialog.generateButton')}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('viewSubmissionsDialog.aiHelperDescription')}
          </p>
          {generatingFeedback && <Skeleton className="h-24 w-full" />}
          {feedbackTemplate && (
            <Textarea
              readOnly
              value={feedbackTemplate}
              className="min-h-[150px] bg-background"
              rows={8}
            />
          )}
        </div>

        <div className="mt-6">
          <h3 className="mb-4 text-lg font-medium">{t('viewSubmissionsDialog.submittedFilesTitle')}</h3>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : submissions.length > 0 ? (
            <div className="max-h-[300px] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('viewSubmissionsDialog.studentHeader')}</TableHead>
                    <TableHead>{t('viewSubmissionsDialog.submittedAtHeader')}</TableHead>
                    <TableHead className="text-right">{t('viewSubmissionsDialog.actionHeader')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{sub.studentEmail}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {format(sub.submittedAt.toDate(), 'PPP p')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={sub.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="ml-2 h-4 w-4" />
                            {t('viewSubmissionsDialog.downloadButton')}
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex h-24 items-center justify-center rounded-md border border-dashed">
              <p className="text-muted-foreground">
                {t('viewSubmissionsDialog.emptySubmissions')}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
