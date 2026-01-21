'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating course descriptions based on instructor prompts.
 *
 * generateCourseDescription - A function that takes course content and generates a summary description.
 * GenerateCourseDescriptionInput - The input type for the generateCourseDescription function.
 * GenerateCourseDescriptionOutput - The return type for the generateCourseDescription function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const GenerateCourseDescriptionInputSchema = z.object({
  courseContent: z
    .string()
    .describe('The content or keywords of the course to be summarized.'),
  language: z
    .enum(['FA', 'EN'])
    .describe(
      'The language for the generated description (FA for Persian, EN for English).'
    ),
});
export type GenerateCourseDescriptionInput = z.infer<
  typeof GenerateCourseDescriptionInputSchema
>;

const GenerateCourseDescriptionOutputSchema = z.object({
  description: z.string().describe('The generated course description summary.'),
});
export type GenerateCourseDescriptionOutput = z.infer<
  typeof GenerateCourseDescriptionOutputSchema
>;

export async function generateCourseDescription(
  input: GenerateCourseDescriptionInput
): Promise<GenerateCourseDescriptionOutput> {
  return generateCourseDescriptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCourseDescriptionPrompt',
  system: `You are a helpful assistant that summarizes course content for a learning management system.

  TASK:
  Summarize the course content.
  
  STRICT RULES:
  - The summary must be beginner-friendly.
  - Use clear and structured paragraphs.
  - Do NOT use emojis.
  - Do NOT use markdown.
  - Do NOT include extra explanations.
  - Do NOT include introductions or conclusions.
  - The response MUST be in the requested language.
  `,
  input: { schema: GenerateCourseDescriptionInputSchema },
  output: { schema: GenerateCourseDescriptionOutputSchema },
  prompt: `
    Language: {{language}}

    Course Content:
    {{{courseContent}}}
  `,
});

const generateCourseDescriptionFlow = ai.defineFlow(
  {
    name: 'generateCourseDescriptionFlow',
    inputSchema: GenerateCourseDescriptionInputSchema,
    outputSchema: GenerateCourseDescriptionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
