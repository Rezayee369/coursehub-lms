'use server';
/**
 * @fileOverview A Genkit flow for generating exam questions based on a topic.
 *
 * generateExamQuestions - A function that takes a topic and language and returns a set of questions.
 * GenerateExamQuestionsInput - The input type for the function.
 * GenerateExamQuestionsOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const GenerateExamQuestionsInputSchema = z.object({
  topic: z.string().describe('The academic topic for the questions.'),
  language: z
    .enum(['FA', 'EN'])
    .describe('The language for the generated questions (FA for Persian, EN for English).'),
});
export type GenerateExamQuestionsInput = z.infer<typeof GenerateExamQuestionsInputSchema>;

const MCQSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().min(0).max(3),
});

const TrueFalseSchema = z.object({
  question: z.string(),
  answer: z.boolean(),
});

const EssaySchema = z.object({
  question: z.string(),
});

export const GenerateExamQuestionsOutputSchema = z.object({
  mcq: z.array(MCQSchema).length(5).describe('An array of 5 multiple-choice questions.'),
  trueFalse: z.array(TrueFalseSchema).length(3).describe('An array of 3 true/false questions.'),
  essay: z.array(EssaySchema).length(2).describe('An array of 2 essay questions.'),
});
export type GenerateExamQuestionsOutput = z.infer<typeof GenerateExamQuestionsOutputSchema>;

export async function generateExamQuestions(
  input: GenerateExamQuestionsInput
): Promise<GenerateExamQuestionsOutput> {
  return generateExamQuestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateExamQuestionsPrompt',
  input: { schema: GenerateExamQuestionsInputSchema },
  output: { schema: GenerateExamQuestionsOutputSchema },
  prompt: `
You are an experienced university instructor.

Generate questions based ONLY on the following topic.
Do NOT include explanations.
Do NOT include markdown.
Return clean JSON only.

Topic:
{{topic}}

Requirements:
- MCQ: 5 questions (4 options, one correct)
- True/False: 3 questions
- Essay: 2 questions
- Language: {{language}}
`,
});

const generateExamQuestionsFlow = ai.defineFlow(
  {
    name: 'generateExamQuestionsFlow',
    inputSchema: GenerateExamQuestionsInputSchema,
    outputSchema: GenerateExamQuestionsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
