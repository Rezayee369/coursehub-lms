'use server';

import { db } from '@/lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { z } from 'zod';

const AnswerSchema = z.object({
  questionId: z.string(),
  answer: z.union([z.string(), z.boolean()]),
});

const ExamSubmissionInputSchema = z.object({
  courseId: z.string(),
  examId: z.string(),
  studentId: z.string(),
  answers: z.array(AnswerSchema),
});

export type ExamSubmissionInput = z.infer<typeof ExamSubmissionInputSchema>;

export async function submitExam(input: ExamSubmissionInput) {
  const validation = ExamSubmissionInputSchema.safeParse(input);
  if (!validation.success) {
    throw new Error('Invalid submission data provided.');
  }

  const { courseId, examId, studentId, answers } = validation.data;

  try {
    const submissionRef = doc(db, 'courses', courseId, 'exams', examId, 'submissions', studentId);
    await setDoc(submissionRef, {
      answers,
      submittedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error submitting exam: ", error);
    throw new Error('Failed to submit exam answers.');
  }
}
