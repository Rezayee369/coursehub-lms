'use client';

import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course, UserProfile, Homework, Exam } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { BookMarked, Library, Search, Award, Star, BookOpen, Clock, FileText, Type } from 'lucide-react';
import { Separator } from './ui/separator';
import { useTranslation } from '@/providers/language-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { format } from 'date-fns-jalali';
import Link from 'next/link';

type DeadlineItem = {
    id: string;
    title: string;
    courseId: string;
    courseTitle: string;
    dueDate: Timestamp;
    type: 'homework' | 'exam';
}

export default function StudentDashboard() {
  const { profile } = useAuth();
  const { t } = useTranslation();

  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!profile?.enrolledCourses || profile.enrolledCourses.length === 0) {
        setLoading(false);
        return;
      }
      
      setLoading(true);
      
      try {
        const enrolledCourseIds = profile.enrolledCourses;
        
        // Fetch courses
        const coursesQuery = query(collection(db, 'courses'), where('__name__', 'in', enrolledCourseIds));
        const coursesSnapshot = await getDocs(coursesQuery);
        const coursesList = coursesSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Course[];
        const courseMap = new Map(coursesList.map(c => [c.id, c.title]));
        setEnrolledCourses(coursesList);
        
        // Fetch homework
        const homeworkQuery = query(collection(db, 'homework'), where('courseId', 'in', enrolledCourseIds), where('dueDate', '>=', new Date()));
        const homeworkSnapshot = await getDocs(homeworkQuery);
        const homeworkDeadlines: DeadlineItem[] = homeworkSnapshot.docs.map(doc => {
            const hw = doc.data() as Homework;
            return {
                id: doc.id,
                title: hw.title,
                courseId: hw.courseId,
                courseTitle: courseMap.get(hw.courseId) || '',
                dueDate: hw.dueDate,
                type: 'homework'
            }
        });
        
        // Fetch exams
        const examsQuery = query(collection(db, 'exams'), where('courseId', 'in', enrolledCourseIds));
        const examsSnapshot = await getDocs(examsQuery);
        // Assuming exams don't have a due date field yet, this part is for demonstration.
        // If exams had a dueDate, we would add them to the deadlines array.
        const examDeadlines: DeadlineItem[] = []; // Placeholder

        const allDeadlines = [...homeworkDeadlines, ...examDeadlines].sort((a,b) => a.dueDate.toMillis() - b.dueDate.toMillis());
        setDeadlines(allDeadlines);

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [profile]);


  if (loading) {
     return (
      <div className="space-y-12">
        <div className="grid gap-6 md:grid-cols-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      
      {/* --- Stats Overview --- */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.overview')}</h2>
        <div className="grid gap-6 md:grid-cols-3">
             <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('studentDashboard.enrolledCourses')}</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{enrolledCourses.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('studentDashboard.gamification.points')}</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile?.points || 0}</div>
              </CardContent>
            </Card>
             <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('studentDashboard.gamification.badges')}</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                 {profile?.badges && profile.badges.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.badges.map(badgeKey => (
                      <Badge key={badgeKey} variant="secondary">
                        {t(`studentDashboard.gamification.badge.${badgeKey}` as any) || badgeKey}
                      </Badge>
                    ))}
                  </div>
                 ) : (
                  <p className="text-sm text-muted-foreground">{t('studentDashboard.gamification.noBadges')}</p>
                 )}
              </CardContent>
            </Card>
          </div>
      </div>

      <Separator />

      {/* --- Upcoming Deadlines --- */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.upcomingDeadlines')}</h2>
        <Card>
            <CardContent className="pt-6">
                {deadlines.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('studentDashboard.type')}</TableHead>
                                <TableHead>{t('homework.title')}</TableHead>
                                <TableHead>{t('studentDashboard.course')}</TableHead>
                                <TableHead className="text-left">{t('studentDashboard.deadline')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {deadlines.map(item => (
                                <TableRow key={item.type + item.id}>
                                    <TableCell>
                                        <Badge variant="outline" className='flex items-center gap-2'>
                                            {item.type === 'homework' ? <FileText className='h-3 w-3'/> : <Clock className='h-3 w-3'/>}
                                            {t(`studentDashboard.${item.type}` as any)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-medium">{item.title}</TableCell>
                                    <TableCell>
                                        <Link href={`/courses/${item.courseId}`} className="hover:underline">{item.courseTitle}</Link>
                                    </TableCell>
                                    <TableCell className="text-left">{format(item.dueDate.toDate(), 'PPP')}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center py-12">
                        <BookMarked className="w-16 h-16 text-muted-foreground mb-4" />
                        <h3 className="text-xl font-semibold tracking-tight">{t('studentDashboard.noDeadlines')}</h3>
                    </div>
                )}
            </CardContent>
        </Card>
      </div>

      <Separator />

      {/* --- Enrolled Courses --- */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.myCourses')}</h2>
        {enrolledCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed">
            <BookOpen className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">{t('studentDashboard.emptyEnrolledTitle')}</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              {t('studentDashboard.emptyEnrolledDescription')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
