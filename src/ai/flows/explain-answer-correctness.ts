'use server';
/**
 * @fileOverview A Genkit flow for explaining the correctness of an answer to a question.
 *
 * explainAnswerCorrectness - A function that provides an explanation for a correct answer.
 * ExplainAnswerCorrectnessInput - The input type for the function.
 * ExplainAnswerCorrectnessOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const ExplainAnswerCorrectnessInputSchema = z.object({
  question: z.string().describe('The question that was asked.'),
  correctAnswer: z.string().describe('The correct answer to the question.'),
  language: z.enum(['FA', 'EN']).describe('The language for the explanation (FA for Persian, EN for English).'),
});
export type ExplainAnswerCorrectnessInput = z.infer<typeof ExplainAnswerCorrectnessInputSchema>;

export const ExplainAnswerCorrectnessOutputSchema = z.object({
  explanation: z.string().describe('A concise and clear explanation of why the answer is correct.'),
});
export type ExplainAnswerCorrectnessOutput = z.infer<typeof ExplainAnswerCorrectnessOutputSchema>;

export async function explainAnswerCorrectness(
  input: ExplainAnswerCorrectnessInput
): Promise<ExplainAnswerCorrectnessOutput> {
  return explainAnswerCorrectnessFlow(input);
}

const prompt = ai.definePrompt({
  name: 'explainAnswerCorrectnessPrompt',
  system: `You are a helpful teaching assistant. Your task is to explain the correctness of an answer.

  STRICT RULES:
  - Explain only what is asked.
  - Keep explanations concise and clear.
  - Do NOT include introductions or conclusions.
  - Do NOT mention AI.
  - Do NOT use markdown or emojis.
  - The response must be in the requested language.
  `,
  input: { schema: ExplainAnswerCorrectnessInputSchema },
  output: { schema: ExplainAnswerCorrectnessOutputSchema },
  prompt: `
    Language: {{language}}
    
    Question:
    {{{question}}}

    Correct Answer:
    {{{correctAnswer}}}
  `,
});

const explainAnswerCorrectnessFlow = ai.defineFlow(
  {
    name: 'explainAnswerCorrectnessFlow',
    inputSchema: ExplainAnswerCorrectnessInputSchema,
    outputSchema: ExplainAnswerCorrectnessOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
