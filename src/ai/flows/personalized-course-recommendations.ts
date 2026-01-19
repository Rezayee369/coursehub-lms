'use server';

/**
 * Personalized course recommendation AI flow
 * Fully compatible with Firebase Studio + Genkit
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const RecommendCoursesInputSchema = z.object({
  studentId: z.string().describe('The ID of the student.'),
  viewedCourseIds: z
    .array(z.string())
    .optional()
    .describe('The IDs of courses the student has viewed.'),
});

export type RecommendCoursesInput = z.infer<
  typeof RecommendCoursesInputSchema
>;

const RecommendCoursesOutputSchema = z.object({
  courseRecommendations: z.array(
    z.object({
      courseId: z.string(),
      title: z.string(),
      description: z.string(),
      reason: z.string(),
    })
  ),
});

export type RecommendCoursesOutput = z.infer<
  typeof RecommendCoursesOutputSchema
>;

export async function recommendCourses(
  input: RecommendCoursesInput
): Promise<RecommendCoursesOutput> {
  return recommendCoursesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'recommendCoursesPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: { schema: RecommendCoursesInputSchema },
  output: { schema: RecommendCoursesOutputSchema },
  prompt: `
You are a personalized course recommendation system.

Input:
- Student ID
- List of viewed course IDs (optional)

Task:
Recommend relevant courses based on viewing behavior and similar learners.

Rules:
- Return valid JSON only
- Each course must include:
  courseId, title, description, reason

Student ID: {{{studentId}}}
Viewed Course IDs: {{#if viewedCourseIds}}{{{viewedCourseIds}}}{{else}}None{{/if}}
`,
});

const recommendCoursesFlow = ai.defineFlow(
  {
    name: 'recommendCoursesFlow',
    inputSchema: RecommendCoursesInputSchema,
    outputSchema: RecommendCoursesOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
