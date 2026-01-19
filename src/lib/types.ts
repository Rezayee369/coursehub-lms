import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'instructor' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
  enrolledCourses?: string[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructorId: string;
  instructorName: string;
  createdAt: Timestamp;
  coverImageUrl: string;
  learningFileUrl: string;
  imageHint?: string; // This can be removed if no longer used
}
