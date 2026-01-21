'use server';

import { db } from '@/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import { z } from 'zod';

const BaseQuestionSchema = z.object({
  courseId: z.string(),
  examId: z.string(),
  question: z.string().min(1, 'Question text cannot be empty.'),
});

const EssaySchema = BaseQuestionSchema.extend({
  type: z.literal('essay'),
});

const McqSchema = BaseQuestionSchema.extend({
  type: z.literal('mcq'),
  options: z.array(z.string().min(1)).min(2, 'MCQ must have at least 2 options.'),
  correctAnswer: z.string().min(1, 'A correct answer must be provided for MCQ.'),
});

const TrueFalseSchema = BaseQuestionSchema.extend({
  type: z.literal('true_false'),
  correctAnswer: z.boolean(),
});

const QuestionInputSchema = z.union([EssaySchema, McqSchema, TrueFalseSchema]);
export type QuestionInput = z.infer<typeof QuestionInputSchema>;

export async function createQuestion(input: QuestionInput) {
  const validation = QuestionInputSchema.safeParse(input);
  if (!validation.success) {
    throw new Error(validation.error.errors.map(e => e.message).join(', '));
  }

  const { courseId, examId, ...questionData } = validation.data;

  try {
    const questionsCollectionRef = collection(db, 'courses', courseId, 'exams', examId, 'questions');
    await addDoc(questionsCollectionRef, questionData);
    return { success: true };
  } catch (error) {
    console.error("Error creating question: ", error);
    throw new Error('Failed to save the question to the database.');
  }
}
