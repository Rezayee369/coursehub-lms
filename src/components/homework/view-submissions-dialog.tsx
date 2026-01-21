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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Homework, HomeworkSubmission, UserProfile } from '@/lib/types';
import { Download, Sparkles, User } from 'lucide-react';
import { format } from 'date-fns-jalali';
import { useLanguage, useTranslation } from '@/providers/language-provider';
import { provideHomeworkFeedback } from '@/ai/flows/provide-homework-feedback';
import { suggestHomeworkScore, SuggestHomeworkScoreOutput } from '@/ai/flows/suggest-homework-score';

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
  const [suggestedScore, setSuggestedScore] = useState<(SuggestHomeworkScoreOutput & { studentId: string }) | null>(null);
  const [scoringStudentId, setScoringStudentId] = useState<string | null>(null);
  const { toast } = useToast();
  const { t, language } = useTranslation();

  useEffect(() => {
    if (!open) {
      setSubmissions([]);
      setFeedbackTemplate('');
      setSuggestedScore(null);
      setScoringStudentId(null);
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

  const handleSuggestScore = async (submission: HomeworkSubmission) => {
    if (!submission.answerText) return;
    setScoringStudentId(submission.studentId);
    setSuggestedScore(null);
    try {
      const result = await suggestHomeworkScore({
        rubric: homework.description || homework.title,
        studentAnswer: submission.answerText,
        language: language.toUpperCase() as 'EN' | 'FA',
      });
      setSuggestedScore({ ...result, studentId: submission.studentId });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('toast.error'),
        description: t('viewSubmissionsDialog.toast.scoreError'),
      });
    } finally {
      setScoringStudentId(null);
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
            <Accordion type="single" collapsible className="w-full rounded-md border">
              {submissions.map((sub) => (
                <AccordionItem value={sub.id} key={sub.id} className="border-b last:border-b-0">
                  <AccordionTrigger className="px-4 py-3 hover:no-underline">
                    <div className="flex items-center gap-2 font-medium">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{sub.studentEmail}</span>
                      <span className="text-xs text-muted-foreground">({format(sub.submittedAt.toDate(), 'PPP p')})</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="p-4 space-y-4 bg-muted/50 border-t">
                    {sub.answerText && (
                      <div className="space-y-2">
                        <h4 className="font-semibold">{t('viewSubmissionsDialog.textSubmission')}</h4>
                        <p className="text-sm whitespace-pre-wrap p-3 border rounded-md bg-background">{sub.answerText}</p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSuggestScore(sub)}
                          disabled={scoringStudentId === sub.studentId}
                        >
                          <Sparkles className="mr-2 h-4 w-4" />
                          {scoringStudentId === sub.studentId ? t('viewSubmissionsDialog.scoringButton') : t('viewSubmissionsDialog.scoreButton')}
                        </Button>
                        {suggestedScore && suggestedScore.studentId === sub.studentId && (
                          <Alert className="mt-4 border-primary/50">
                            <Sparkles className="h-4 w-4" />
                            <AlertTitle>{t('viewSubmissionsDialog.suggestedScoreTitle')}</AlertTitle>
                            <AlertDescription>
                              <p className="font-bold text-lg">Score: {suggestedScore.score} / 100</p>
                              <p className="text-sm mt-1">{suggestedScore.justification}</p>
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    )}
                    {sub.fileUrl && (
                       <div className="space-y-2">
                        <h4 className="font-semibold">{t('viewSubmissionsDialog.fileSubmission')}</h4>
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={sub.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            {t('viewSubmissionsDialog.downloadButton')}
                          </a>
                        </Button>
                       </div>
                    )}
                    {!sub.answerText && !sub.fileUrl && (
                        <p className="text-sm text-muted-foreground">{t('viewSubmissionsDialog.noContent')}</p>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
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
