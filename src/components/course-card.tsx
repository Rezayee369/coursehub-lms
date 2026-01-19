import Image from 'next/image';
import type { Course } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { User, ImageOff } from 'lucide-react';
import { Badge } from './ui/badge';

interface CourseCardProps {
  course: Course;
}

export default function CourseCard({ course }: CourseCardProps) {
  return (
    <Card className="flex flex-col overflow-hidden h-full transform-gpu transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20">
      <div className="relative w-full h-48 bg-muted/50">
        {course.imageUrl ? (
          <Image
            src={course.imageUrl}
            alt={course.title}
            fill
            className="object-cover"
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
        <CardDescription className="line-clamp-3 h-[60px]">{course.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
         <Badge variant="secondary">{course.imageHint || "General"}</Badge>
      </CardContent>
      <CardFooter>
        <div className="flex items-center text-sm text-muted-foreground">
          <User className="mr-2 h-4 w-4" />
          <span>{course.instructorName}</span>
        </div>
      </CardFooter>
    </Card>
  );
}
