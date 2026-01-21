'use server';
/**
 * @fileOverview A Genkit flow for generating homework feedback templates.
 *
 * provideHomeworkFeedback - A function that generates feedback based on homework details.
 * ProvideHomeworkFeedbackInput - The input type for the function.
 * ProvideHomeworkFeedbackOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const ProvideHomeworkFeedbackInputSchema = z.object({
  homeworkTitle: z.string().describe('The title of the homework assignment.'),
  homeworkDescription: z
    .string()
    .describe('The description or requirements of the homework.'),
  language: z
    .enum(['FA', 'EN'])
    .describe(
      'The language for the generated feedback (FA for Persian, EN for English).'
    ),
});
export type ProvideHomeworkFeedbackInput = z.infer<
  typeof ProvideHomeworkFeedbackInputSchema
>;

export const ProvideHomeworkFeedbackOutputSchema = z.object({
  feedback: z
    .string()
    .describe('The generated constructive feedback as plain text.'),
});
export type ProvideHomeworkFeedbackOutput = z.infer<
  typeof ProvideHomeworkFeedbackOutputSchema
>;

export async function provideHomeworkFeedback(
  input: ProvideHomeworkFeedbackInput
): Promise<ProvideHomeworkFeedbackOutput> {
  return provideHomeworkFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'provideHomeworkFeedbackPrompt',
  input: { schema: ProvideHomeworkFeedbackInputSchema },
  output: { schema: ProvideHomeworkFeedbackOutputSchema },
  prompt: `You are a professional and constructive university instructor. Your task is to provide a generic feedback template for a homework assignment.

Strict Rules:
- Do NOT mention AI or yourself.
- Do NOT exaggerate.
- Do NOT include greetings or conclusions.
- Do NOT use markdown or emojis.
- The output MUST be plain text.
- The feedback must be in {{language}}.

The feedback must contain three distinct sections:
1.  Strengths: Mention potential positive aspects a good submission might have.
2.  Weaknesses: Mention common pitfalls or areas where students might fall short.
3.  Improvement Suggestions: Provide clear, actionable advice on how to improve.

Use the following homework details to generate the feedback template.

Homework Title: {{{homeworkTitle}}}
Homework Description: {{{homeworkDescription}}}
`,
});

const provideHomeworkFeedbackFlow = ai.defineFlow(
  {
    name: 'provideHomeworkFeedbackFlow',
    inputSchema: ProvideHomeworkFeedbackInputSchema,
    outputSchema: ProvideHomeworkFeedbackOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
