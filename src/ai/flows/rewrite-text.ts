'use server';
/**
 * @fileOverview A Genkit flow for rewriting text based on specified style, audience, and language.
 *
 * rewriteText - A function that takes text and rewriting parameters and returns the modified text.
 * RewriteTextInput - The input type for the function.
 * RewriteTextOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const RewriteTextInputSchema = z.object({
  lessonText: z.string().describe('The original text to be rewritten.'),
  style: z
    .enum(['Simple', 'Academic', 'Professional'])
    .describe('The desired writing style.'),
  targetAudience: z
    .enum(['Beginner', 'Intermediate', 'Advanced'])
    .describe('The target audience for the text.'),
  language: z
    .enum(['FA', 'EN'])
    .describe('The language of the text (FA for Persian, EN for English).'),
});
export type RewriteTextInput = z.infer<typeof RewriteTextInputSchema>;

export const RewriteTextOutputSchema = z.object({
  rewrittenText: z.string().describe('The rewritten text.'),
});
export type RewriteTextOutput = z.infer<typeof RewriteTextOutputSchema>;

export async function rewriteText(
  input: RewriteTextInput
): Promise<RewriteTextOutput> {
  return rewriteTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'rewriteTextPrompt',
  system: `You are an expert editor. Your task is to rewrite the provided text according to the specified style and target audience, while preserving the original meaning.

  STRICT RULES:
  - Preserve original meaning.
  - Adjust only style and complexity.
  - Do NOT use markdown or emojis.
  - Do NOT include introductions or conclusions.
  - Do NOT add any extra commentary.
  - The response must be in the requested language.
  `,
  input: { schema: RewriteTextInputSchema },
  output: { schema: RewriteTextOutputSchema },
  prompt: `
    Rewrite the following text.

    Style: {{style}}
    Target Audience: {{targetAudience}}
    Language: {{language}}

    Original Text:
    {{{lessonText}}}
  `,
});

const rewriteTextFlow = ai.defineFlow(
  {
    name: 'rewriteTextFlow',
    inputSchema: RewriteTextInputSchema,
    outputSchema: RewriteTextOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return { rewrittenText: output!.rewrittenText };
  }
);
