'use server';
/**
 * @fileOverview A Genkit flow for suggesting a score for a homework submission.
 *
 * suggestHomeworkScore - A function that suggests a score based on a rubric and a student's answer.
 * SuggestHomeworkScoreInput - The input type for the function.
 * SuggestHomeworkScoreOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const SuggestHomeworkScoreInputSchema = z.object({
  rubric: z.string().describe("The evaluation criteria or homework description."),
  studentAnswer: z.string().describe("The student's submitted text answer."),
  language: z.enum(['FA', 'EN']).describe("The language for the justification (FA for Persian, EN for English)."),
});
export type SuggestHomeworkScoreInput = z.infer<typeof SuggestHomeworkScoreInputSchema>;

export const SuggestHomeworkScoreOutputSchema = z.object({
  score: z.number().describe("A suggested score between 0 and 100."),
  justification: z.string().describe("A short, objective justification for the suggested score."),
});
export type SuggestHomeworkScoreOutput = z.infer<typeof SuggestHomeworkScoreOutputSchema>;

export async function suggestHomeworkScore(
  input: SuggestHomeworkScoreInput
): Promise<SuggestHomeworkScoreOutput> {
  return suggestHomeworkScoreFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestHomeworkScorePrompt',
  system: `You are an assistant to a university instructor. Your task is to suggest a score for a student's homework submission based on the provided rubric. The teacher makes the final decision. Your feedback must be objective.

  STRICT RULES:
  - Output ONLY a score and a justification.
  - The score must be a number between 0 and 100.
  - The justification must be short and objective.
  - Do NOT claim authority.
  - Do NOT add extra commentary, greetings, or conclusions.
  - The response must be in the requested language.
  `,
  input: { schema: SuggestHomeworkScoreInputSchema },
  output: { schema: SuggestHomeworkScoreOutputSchema },
  prompt: `
    Language: {{language}}

    Rubric:
    {{rubric}}

    Student Answer:
    {{studentAnswer}}
  `,
});

const suggestHomeworkScoreFlow = ai.defineFlow(
  {
    name: 'suggestHomeworkScoreFlow',
    inputSchema: SuggestHomeworkScoreInputSchema,
    outputSchema: SuggestHomeworkScoreOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
