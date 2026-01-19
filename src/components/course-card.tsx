import Image from 'next/image';
import type { Course } from '@/lib/types';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { User, ImageOff } from 'lucide-react';
import Link from 'next/link';

interface CourseCardProps {
  course: Course;
}

export default function CourseCard({ course }: CourseCardProps) {
  return (
    <Link href={`/courses/${course.id}`} className="block h-full group">
      <Card className="flex flex-col overflow-hidden h-full transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
        <div className="relative w-full h-48 bg-muted overflow-hidden">
          {course.imageUrl ? (
            <Image
              src={course.imageUrl}
              alt={course.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              data-ai-hint={course.imageHint}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageOff className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
        </div>
        <CardHeader>
          <CardTitle className="line-clamp-2 text-xl">{course.title}</CardTitle>
          <CardDescription className="line-clamp-3 h-[60px] pt-2">{course.description}</CardDescription>
        </CardHeader>
        <CardFooter className="mt-auto">
          <div className="flex items-center text-sm text-muted-foreground">
            <User className="mr-2 h-4 w-4" />
            <span>{course.instructorName}</span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
