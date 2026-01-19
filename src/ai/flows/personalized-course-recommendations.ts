'use server';

/**
 * @fileOverview A personalized course recommendation AI agent.
 *
 * - recommendCourses - A function that recommends courses.
 * - RecommendCoursesInput - The input type for the recommendCourses function.
 * - RecommendCoursesOutput - The return type for the recommendCourses function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RecommendCoursesInputSchema = z.object({
  studentId: z.string().describe('The ID of the student.'),
  viewedCourseIds: z.array(z.string()).optional().describe('The IDs of the courses the student has viewed.'),
});
export type RecommendCoursesInput = z.infer<typeof RecommendCoursesInputSchema>;

const RecommendCoursesOutputSchema = z.object({
  courseRecommendations: z.array(
    z.object({
      courseId: z.string().describe('The ID of the recommended course.'),
      title: z.string().describe('The title of the recommended course.'),
      description: z.string().describe('A short description of the recommended course.'),
      reason: z.string().describe('The reason why this course is recommended.'),
    })
  ).describe('A list of recommended courses for the student.'),
});
export type RecommendCoursesOutput = z.infer<typeof RecommendCoursesOutputSchema>;

export async function recommendCourses(input: RecommendCoursesInput): Promise<RecommendCoursesOutput> {
  return recommendCoursesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'recommendCoursesPrompt',
  input: {schema: RecommendCoursesInputSchema},
  output: {schema: RecommendCoursesOutputSchema},
  prompt: `You are a course recommendation system. You will be provided with a student ID and a list of course IDs that the student has viewed.
  You will recommend courses to the student based on their viewing history and what other similar students are taking.

  Student ID: {{{studentId}}}
  Viewed Course IDs: {{#if viewedCourseIds}}{{{viewedCourseIds}}}{{else}}None{{/if}}

  Recommend courses that are relevant to the student's interests. Explain why each course is recommended.
  Ensure that the courseIds recommended are valid.
  Response should be in JSON format.
  `,
});

const recommendCoursesFlow = ai.defineFlow(
  {
    name: 'recommendCoursesFlow',
    inputSchema: RecommendCoursesInputSchema,
    outputSchema: RecommendCoursesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
