'use server';

import { db } from '@/lib/firebase';
import { doc, setDoc, serverTimestamp, getDoc, collection, addDoc } from 'firebase/firestore';
import { getCloudinarySignature } from '@/app/actions/cloudinary';

export async function submitHomework(formData: FormData) {
  const file = formData.get('file') as File;
  const courseId = formData.get('courseId') as string;
  const homeworkId = formData.get('homeworkId') as string;
  const studentId = formData.get('studentId') as string;

  if (!file || !courseId || !homeworkId || !studentId) {
    throw new Error('Invalid submission data provided.');
  }

  const homeworkDocRef = doc(db, 'courses', courseId, 'homework', homeworkId);
  const homeworkDoc = await getDoc(homeworkDocRef);
  if (!homeworkDoc.exists() || !homeworkDoc.data()?.dueDate) {
    throw new Error('Homework assignment not found.');
  }

  if (homeworkDoc.data().dueDate.toDate() < new Date()) {
    throw new Error('The deadline for this homework has passed.');
  }

  let fileUrl = '';
  let publicId = '';
  try {
    const folder = `courses/${courseId}/homeworkSubmissions/${studentId}`;
    const { timestamp, signature } = await getCloudinarySignature(folder);
    
    if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY) {
        throw new Error('Cloudinary public configuration is missing.');
    }
    
    const cloudFormData = new FormData();
    cloudFormData.append('file', file);
    cloudFormData.append('folder', folder);
    cloudFormData.append('timestamp', timestamp.toString());
    cloudFormData.append('signature', signature);
    cloudFormData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY);

    const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/auto/upload`;

    const response = await fetch(endpoint, {
        method: 'POST',
        body: cloudFormData,
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `Cloudinary upload failed with status: ${response.status}`);
    }
    const uploadResult = await response.json();
    fileUrl = uploadResult.secure_url;
    publicId = uploadResult.public_id;
  } catch (error) {
      console.error("Cloudinary upload error in submitHomework:", error);
      throw new Error(error instanceof Error ? error.message : 'File upload failed.');
  }
  
  try {
    const submissionsCollectionRef = collection(db, 'homeworkSubmissions');
    await addDoc(submissionsCollectionRef, {
      courseId,
      homeworkId,
      studentId,
      fileUrl,
      publicId,
      submittedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error creating homework submission:', error);
    throw new Error('Failed to save your submission.');
  }
}
