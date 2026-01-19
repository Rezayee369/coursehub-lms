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
}

export interface LearningMaterial {
  id: string;
  courseId: string;
  name: string;
  fileType: string; // e.g. 'application/pdf', 'video/mp4'
  url: string;
  createdAt: Timestamp;
}

export interface ExamQuestion {
  id: string;
  text: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  questions: ExamQuestion[];
  createdAt: Timestamp;
}

export interface ExamResult {
  id: string;
  studentId: string;
  examId: string;
  courseId: string;
  score: number;
  totalQuestions: number;
  submittedAt: Timestamp;
}
