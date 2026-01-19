"use client";

import { useState } from "react";
import type { Course } from "@/lib/types";
import CourseCard from "./course-card";
import CreateCourseDialog from "./create-course-dialog";
import { Button } from "./ui/button";
import { PlusCircle } from "lucide-react";
import { Skeleton } from "./ui/skeleton";

interface InstructorDashboardProps {
  courses?: Course[]; // ⬅️ مهم
  onCreateCourse: (data: {
    title: string;
    description: string;
  }) => Promise<void>;
}

export default function InstructorDashboard({
  courses = [], // ⬅️ FIX اصلی اینجاست
  onCreateCourse,
}: InstructorDashboardProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">My Courses</h2>
        <Button onClick={() => setOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Course
        </Button>
      </div>

      {/* Courses List */}
      {courses.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}

      {/* Create Course Dialog */}
      <CreateCourseDialog
        open={open}
        onOpenChange={setOpen}
        onCreate={onCreateCourse}
      />
    </div>
  );
}
