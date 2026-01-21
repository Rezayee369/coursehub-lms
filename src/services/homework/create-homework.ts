'use server';

import { db } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { z } from 'zod';

const CreateHomeworkInputSchema = z.object({
  courseId: z.string(),
  instructorId: z.string(),
  title: z.string().min(1, 'Title is required.'),
  description: z.string(),
  dueDate: z.date(),
});

export type CreateHomeworkInput = z.infer<typeof CreateHomeworkInputSchema>;

export async function createHomework(input: CreateHomeworkInput) {
  const validation = CreateHomeworkInputSchema.safeParse(input);
  if (!validation.success) {
    throw new Error(validation.error.errors.map((e) => e.message).join(', '));
  }

  const { courseId, instructorId, title, description, dueDate } = validation.data;

  try {
    const homeworkCollectionRef = collection(db, 'courses', courseId, 'homework');
    await addDoc(homeworkCollectionRef, {
      title,
      description,
      dueDate: Timestamp.fromDate(dueDate),
      createdBy: instructorId,
      createdAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error creating homework:', error);
    throw new Error('Failed to create the homework assignment.');
  }
}
