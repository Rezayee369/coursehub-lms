'use client';

import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, orderBy, query, doc, getDoc, where, documentId } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Course, UserProfile } from '@/lib/types';
import CourseCard from './course-card';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { BookMarked, Library, Search, Award, Star, BookOpen } from 'lucide-react';
import { Separator } from './ui/separator';
import { useTranslation } from '@/providers/language-provider';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [loadingEnrolled, setLoadingEnrolled] = useState(true);
  const [loadingAll, setLoadingAll] = useState(true);
  const { t } = useTranslation();

  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');

  useEffect(() => {
    const fetchCourses = async () => {
      if (!user) return;

      setLoadingEnrolled(true);
      setLoadingAll(true);

      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userProfile = userDoc.data() as UserProfile;
          const enrolledCourseIds = userProfile.enrolledCourses || [];

          if (enrolledCourseIds.length > 0) {
            const enrolledQuery = query(collection(db, 'courses'), where(documentId(), 'in', enrolledCourseIds));
            const enrolledSnapshot = await getDocs(enrolledQuery);
            const enrolledList = enrolledSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Course[];
            setEnrolledCourses(enrolledList);
          } else {
            setEnrolledCourses([]);
          }
        }
      } catch (error) {
        console.error('Error fetching enrolled courses:', error);
      } finally {
        setLoadingEnrolled(false);
      }

      try {
        const allCoursesQuery = query(collection(db, 'courses'));
        const allCoursesSnapshot = await getDocs(allCoursesQuery);
        let allCoursesList = allCoursesSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Course[];
        allCoursesList.sort((a,b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        setAllCourses(allCoursesList);
      } catch (error) {
        console.error('Error fetching all courses:', error);
      } finally {
        setLoadingAll(false);
      }
    };

    fetchCourses();
  }, [user]);

  const filteredCourses = useMemo(() => {
    return allCourses.filter(course => {
      const matchesSearch = searchTerm === '' ||
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.category.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesLevel = levelFilter === 'All' || course.level === levelFilter;

      return matchesSearch && matchesLevel;
    });
  }, [allCourses, searchTerm, levelFilter]);


  return (
    <div className="space-y-12">
      
      {profile && (profile.points || profile.badges) && (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('studentDashboard.gamification.points')}</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile.points || 0}</div>
              </CardContent>
            </Card>
             <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('studentDashboard.gamification.badges')}</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                 {profile.badges && profile.badges.length > 0 ? (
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
          <Separator />
        </>
      )}

      <div>
        <h2 className="text-3xl font-bold tracking-tight mb-6">{t('studentDashboard.myCourses')}</h2>
        {loadingEnrolled ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
          </div>
        ) : enrolledCourses.length > 0 ? (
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

      <Separator />

      <div>
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
          <h2 className="text-3xl font-bold tracking-tight">{t('studentDashboard.allCourses')}</h2>
          <div className="flex gap-2">
             <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder={t('studentDashboard.search.placeholder')} 
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={levelFilter} onValueChange={setLevelFilter} dir='rtl'>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t('studentDashboard.search.filterLevel')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">{t('studentDashboard.search.allLevels')}</SelectItem>
                <SelectItem value="Beginner">{t('levels.Beginner')}</SelectItem>
                <SelectItem value="Intermediate">{t('levels.Intermediate')}</SelectItem>
                <SelectItem value="Advanced">{t('levels.Advanced')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loadingAll ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-card rounded-lg border-2 border-dashed">
            <BookMarked className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-2xl font-semibold tracking-tight">{t('studentDashboard.emptyAllTitle')}</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              {t('studentDashboard.emptyAllDescription')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
