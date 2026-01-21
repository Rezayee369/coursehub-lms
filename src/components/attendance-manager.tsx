'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, Timestamp, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile, AttendanceRecord, AttendanceStatus } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from './ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns-jalali';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { cn } from '@/lib/utils';
import { useLanguage, useTranslation } from '@/providers/language-provider';

interface AttendanceManagerProps {
  courseId: string;
  profile: UserProfile;
}

export default function AttendanceManager({ courseId, profile }: AttendanceManagerProps) {
  if (!profile) {
    return <Skeleton className="h-64 w-full" />;
  }

  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { language } = useLanguage();
  const { t } = useTranslation();
  
  const [enrolledStudents, setEnrolledStudents] = useState<UserProfile[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [attendanceData, setAttendanceData] = useState<Record<string, AttendanceStatus>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [studentRecords, setStudentRecords] = useState<AttendanceRecord[]>([]);

  const isInstructor = profile.role === 'instructor';

  useEffect(() => {
    const fetchInitialData = async () => {
        setLoading(true);
        if (isInstructor) {
            try {
                const usersQuery = query(collection(db, 'users'), where('enrolledCourses', 'array-contains', courseId));
                const usersSnapshot = await getDocs(usersQuery);
                const studentsList = usersSnapshot.docs.map(doc => doc.data() as UserProfile);
                setEnrolledStudents(studentsList);
            } catch (error) {
                console.error("Error fetching students:", error);
                toast({ variant: 'destructive', title: t('toast.error'), description: t('attendance.instructor.toast.fetchError') });
            }
        } else {
            try {
                const attendanceQuery = query(
                  collection(db, 'courses', courseId, 'attendance'), 
                  where('studentId', '==', profile.uid)
                );
                const attendanceSnapshot = await getDocs(attendanceQuery);
                const recordsList = attendanceSnapshot.docs.map(doc => ({id: doc.id, ...doc.data()}) as AttendanceRecord);
                
                recordsList.sort((a, b) => b.sessionDate.toDate().getTime() - a.sessionDate.toDate().getTime());

                setStudentRecords(recordsList);
            } catch (error) {
                console.error("Error fetching attendance:", error);
                toast({ variant: 'destructive', title: t('toast.error'), description: t('attendance.student.toast.fetchError') });
            }
        }
        setLoading(false);
    };
    fetchInitialData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, profile.uid, isInstructor]);


  useEffect(() => {
    if (isInstructor && enrolledStudents.length > 0) {
      const fetchAttendanceForDate = async () => {
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);

        const q = query(collection(db, 'courses', courseId, 'attendance'), 
          where('sessionDate', '>=', Timestamp.fromDate(startOfDay)),
          where('sessionDate', '<=', Timestamp.fromDate(endOfDay))
        );
        const snapshot = await getDocs(q);
        const existingRecords: Record<string, AttendanceStatus> = {};
        snapshot.forEach(doc => {
            const record = doc.data() as AttendanceRecord;
            existingRecords[record.studentId] = record.status;
        });

        const newAttendanceData: Record<string, AttendanceStatus> = {};
        enrolledStudents.forEach(student => {
            newAttendanceData[student.uid] = existingRecords[student.uid] || 'present';
        });
        setAttendanceData(newAttendanceData);
      };
      fetchAttendanceForDate();
    }
  }, [selectedDate, isInstructor, enrolledStudents, courseId]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = async () => {
    setIsSaving(true);
    try {
        const sessionTimestamp = Timestamp.fromDate(selectedDate);
        const writePromises = Object.entries(attendanceData).map(([studentId, status]) => {
            const docId = `${courseId}_${studentId}_${selectedDate.toISOString().split('T')[0]}`;
            const docRef = doc(db, 'courses', courseId, 'attendance', docId);
            return setDoc(docRef, {
                studentId,
                sessionDate: sessionTimestamp,
                status
            });
        });
        await Promise.all(writePromises);
        toast({ title: t('toast.success'), description: t('attendance.instructor.toast.success') });
    } catch (error) {
        console.error("Error saving attendance:", error);
        toast({ variant: 'destructive', title: t('toast.error'), description: t('attendance.instructor.toast.error') });
    } finally {
        setIsSaving(false);
    }
  };
  
  const getStatusInPersian = (status: AttendanceStatus) => {
    return t(`attendance.instructor.${status}` as any);
  };
  
  const getStatusBadgeVariant = (status: AttendanceStatus) => {
    switch (status) {
        case 'present': return 'bg-green-100 text-green-800';
        case 'absent': return 'bg-red-100 text-red-800';
        case 'late': return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-gray-100 text-gray-800';
    }
  };
  
  const studentSummary = isInstructor ? null : studentRecords.reduce((acc, record) => {
    acc[record.status] = (acc[record.status] || 0) + 1;
    acc.total++;
    return acc;
  }, { present: 0, absent: 0, late: 0, total: 0 });

  if (loading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (isInstructor) {
    return (
        <div className="space-y-6">
            <div className='flex justify-between items-center'>
                <h3 className="text-xl font-semibold">{t('attendance.instructor.title')}</h3>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        variant={"outline"}
                        className={cn("w-[280px] justify-start text-right font-normal", !selectedDate && "text-muted-foreground")}
                    >
                        <CalendarIcon className="ml-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, 'PPP') : <span>{t('attendance.instructor.pickDate')}</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => date && setSelectedDate(date)}
                        initialFocus
                    />
                    </PopoverContent>
                </Popover>
            </div>
            {enrolledStudents.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">{t('attendance.instructor.noStudents')}</p>
            ) : (
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>{t('attendance.instructor.studentName')}</TableHead>
                            <TableHead className="w-[200px] text-left">{t('attendance.instructor.status')}</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {enrolledStudents.map(student => (
                            <TableRow key={student.uid}>
                                <TableCell className="font-medium">{student.email}</TableCell>
                                <TableCell className="text-left">
                                    <Select
                                        value={attendanceData[student.uid] || 'present'}
                                        onValueChange={(value: AttendanceStatus) => handleStatusChange(student.uid, value)}
                                        dir={language === 'fa' ? 'rtl' : 'ltr'}
                                    >
                                        <SelectTrigger className="w-[120px]">
                                            <SelectValue placeholder={t('attendance.instructor.selectStatus')} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="present">{t('attendance.instructor.present')}</SelectItem>
                                            <SelectItem value="absent">{t('attendance.instructor.absent')}</SelectItem>
                                            <SelectItem value="late">{t('attendance.instructor.late')}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            <div className="flex justify-end">
                <Button onClick={handleSaveAttendance} disabled={isSaving || enrolledStudents.length === 0}>
                    {isSaving ? t('attendance.instructor.saving') : t('attendance.instructor.save')}
                </Button>
            </div>
        </div>
    );
  }

  // Student View
  return (
    <div className="space-y-6">
        <h3 className="text-xl font-semibold">{t('attendance.student.title')}</h3>
        {studentRecords.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">{t('attendance.student.empty')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>{t('attendance.student.total')}</p>
                <p className='text-2xl font-bold'>{studentSummary?.total}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>{t('attendance.student.present')}</p>
                <p className='text-2xl font-bold text-green-600'>{studentSummary?.present}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>{t('attendance.student.absent')}</p>
                <p className='text-2xl font-bold text-red-600'>{studentSummary?.absent}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>{t('attendance.student.late')}</p>
                <p className='text-2xl font-bold text-yellow-600'>{studentSummary?.late}</p>
              </div>
            </div>
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>{t('attendance.student.sessionDate')}</TableHead>
                        <TableHead className="w-[150px] text-left">{t('attendance.student.status')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                    {studentRecords.map(record => (
                        <TableRow key={record.id}>
                        <TableCell className="font-medium">{format(record.sessionDate.toDate(), 'PPP')}</TableCell>
                        <TableCell className="text-left">
                            <span className={cn('px-2 py-1 text-xs font-medium rounded-full', getStatusBadgeVariant(record.status))}>
                                {getStatusInPersian(record.status)}
                            </span>
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            </div>
          </>
        )}
    </div>
  );
}
