import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'instructor' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
  enrolledCourses?: string[];
  points?: number;
  badges?: string[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructorId: string;
  instructorName: string;
  createdAt: Timestamp;
  coverImageUrl: string;
  coverImagePublicId?: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
}

export interface LearningMaterial {
  id: string;
  name: string;
  fileType: string; // e.g. 'application/pdf', 'video/mp4'
  url: string;
  publicId: string;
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
  duration?: number; // Duration in minutes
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

export interface Homework {
    id: string;
    courseId: string;
    title: string;
    description: string;
    dueDate: Timestamp;
    attachmentUrl?: string;
    attachmentPublicId?: string;
    createdAt: Timestamp;
}

export interface HomeworkSubmission {
    id: string;
    homeworkId: string;
    studentId: string;
    courseId: string;
    fileUrl?: string;
    publicId?: string;
    answerText?: string;
    submittedAt: Timestamp;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
    id: string;
    courseId: string;
    studentId: string;
    sessionDate: Timestamp;
    status: AttendanceStatus;
}
