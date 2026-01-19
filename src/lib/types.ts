import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'instructor';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructorId: string;
  instructorName: string;
  createdAt: Timestamp;
  imageUrl: string;
  imageHint: string;
}
