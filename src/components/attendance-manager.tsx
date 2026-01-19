'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserProfile, AttendanceRecord, AttendanceStatus } from '@/lib/types';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from './ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns-jalali';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/providers/language-provider';

interface AttendanceManagerProps {
  courseId: string;
  profile: UserProfile;
}

export default function AttendanceManager({ courseId, profile }: AttendanceManagerProps) {
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { language } = useLanguage();
  
  // Instructor state
  const [enrolledStudents, setEnrolledStudents] = useState<UserProfile[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [attendanceData, setAttendanceData] = useState<Record<string, AttendanceStatus>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Student state
  const [studentRecords, setStudentRecords] = useState<AttendanceRecord[]>([]);

  const isInstructor = profile.role === 'instructor';

  useEffect(() => {
    const fetchInitialData = async () => {
        setLoading(true);
        if (isInstructor) {
            // Fetch enrolled students
            try {
                const usersQuery = query(collection(db, 'users'), where('enrolledCourses', 'array-contains', courseId));
                const usersSnapshot = await getDocs(usersQuery);
                const studentsList = usersSnapshot.docs.map(doc => doc.data() as UserProfile);
                setEnrolledStudents(studentsList);
            } catch (error) {
                console.error("Error fetching students:", error);
                toast({ variant: 'destructive', title: 'خطا', description: 'امکان بارگیری لیست دانشجویان وجود ندارد.' });
            }
        } else {
            // Fetch student's own attendance
            try {
                const attendanceQuery = query(collection(db, 'attendance'), where('courseId', '==', courseId), where('studentId', '==', profile.uid));
                const attendanceSnapshot = await getDocs(attendanceQuery);
                const recordsList = attendanceSnapshot.docs.map(doc => doc.data() as AttendanceRecord);
                setStudentRecords(recordsList.sort((a, b) => b.sessionDate.toMillis() - a.sessionDate.toMillis()));
            } catch (error) {
                console.error("Error fetching attendance:", error);
                toast({ variant: 'destructive', title: 'خطا', description: 'امکان بارگیری تاریخچه حضور و غیاب وجود ندارد.' });
            }
        }
        setLoading(false);
    };
    fetchInitialData();
  }, [courseId, profile.uid, isInstructor, toast]);


  useEffect(() => {
    if (isInstructor && enrolledStudents.length > 0) {
      // Fetch attendance for selected date
      const fetchAttendanceForDate = async () => {
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);

        const q = query(collection(db, 'attendance'), 
          where('courseId', '==', courseId),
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
            const docRef = doc(db, 'attendance', docId);
            return setDoc(docRef, {
                courseId,
                studentId,
                sessionDate: sessionTimestamp,
                status
            });
        });
        await Promise.all(writePromises);
        toast({ title: 'موفقیت', description: 'لیست حضور و غیاب با موفقیت ذخیره شد.' });
    } catch (error) {
        console.error("Error saving attendance:", error);
        toast({ variant: 'destructive', title: 'خطا', description: 'خطایی در زمان ذخیره رخ داد.' });
    } finally {
        setIsSaving(false);
    }
  };
  
  const getStatusInPersian = (status: AttendanceStatus) => {
    switch (status) {
        case 'present': return 'حاضر';
        case 'absent': return 'غایب';
        case 'late': return 'تاخیر';
        default: return '';
    }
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
                <h3 className="text-xl font-semibold">ثبت حضور و غیاب</h3>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        variant={"outline"}
                        className={cn("w-[280px] justify-start text-right font-normal", !selectedDate && "text-muted-foreground")}
                    >
                        <CalendarIcon className="ml-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, 'PPP') : <span>یک تاریخ انتخاب کنید</span>}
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
                <p className="text-muted-foreground text-center py-8">هنوز دانشجویی در این دوره ثبت‌نام نکرده است.</p>
            ) : (
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>نام دانشجو</TableHead>
                            <TableHead className="w-[200px] text-left">وضعیت</TableHead>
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
                                            <SelectValue placeholder="انتخاب وضعیت" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="present">حاضر</SelectItem>
                                            <SelectItem value="absent">غایب</SelectItem>
                                            <SelectItem value="late">تاخیر</SelectItem>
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
                    {isSaving ? 'در حال ذخیره...' : 'ذخیره حضور و غیاب'}
                </Button>
            </div>
        </div>
    );
  }

  // Student View
  return (
    <div className="space-y-6">
        <h3 className="text-xl font-semibold">تاریخچه حضور و غیاب من</h3>
        {studentRecords.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">هنوز رکوردی برای حضور و غیاب شما ثبت نشده است.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>تعداد کل جلسات</p>
                <p className='text-2xl font-bold'>{studentSummary?.total}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>حاضر</p>
                <p className='text-2xl font-bold text-green-600'>{studentSummary?.present}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>غایب</p>
                <p className='text-2xl font-bold text-red-600'>{studentSummary?.absent}</p>
              </div>
              <div className='p-4 border rounded-lg'>
                <p className='text-sm text-muted-foreground'>تاخیر</p>
                <p className='text-2xl font-bold text-yellow-600'>{studentSummary?.late}</p>
              </div>
            </div>
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>تاریخ جلسه</TableHead>
                        <TableHead className="w-[150px] text-left">وضعیت</TableHead>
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
