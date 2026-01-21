'use server';

import { db } from '@/lib/firebase';
import { collection, deleteDoc, doc, getDocs, writeBatch } from 'firebase/firestore';
import { deleteResourcesByPrefix } from '@/app/actions/cloudinary';

/**
 * Deletes a course, its subcollection documents from Firestore, and all associated files from Cloudinary.
 * This function is designed to be called from a server action.
 *
 * @param courseId The ID of the course to delete.
 * @throws An error if the deletion process fails at any stage.
 */
export async function deleteCourse(courseId: string): Promise<void> {
  if (!courseId) {
    throw new Error('Course ID is required for deletion.');
  }

  const courseDocRef = doc(db, 'courses', courseId);

  try {
    // 1. Delete all associated files from Cloudinary by prefix
    const prefix = `courses/${courseId}`;
    await deleteResourcesByPrefix(prefix);

    // 2. Delete all documents in subcollections
    const subcollections = ['materials', 'exams', 'homework', 'attendance'];
    for (const subcollectionName of subcollections) {
      const subcollectionRef = collection(db, 'courses', courseId, subcollectionName);
      const snapshot = await getDocs(subcollectionRef);

      if (!snapshot.empty) {
        const batch = writeBatch(db);
        snapshot.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
      }
    }

    // 3. After all subcollections are cleared, delete the main course document.
    await deleteDoc(courseDocRef);

  } catch (error) {
    console.error(`Failed to delete course ${courseId}:`, error);
    // Re-throw a more user-friendly error to be caught by the calling UI.
    throw new Error('An unexpected error occurred while deleting the course. Please try again.');
  }
}
