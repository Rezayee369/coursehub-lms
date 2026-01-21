'use server';
/**
 * @fileOverview A Genkit flow for translating text.
 *
 * translateText - A function that translates text to a target language.
 * TranslateTextInput - The input type for the function.
 * TranslateTextOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const TranslateTextInputSchema = z.object({
  text: z.string().describe('The text to be translated.'),
  targetLanguage: z.enum(['FA', 'EN']).describe('The target language for the translation (FA for Persian, EN for English).'),
});
export type TranslateTextInput = z.infer<typeof TranslateTextInputSchema>;

export const TranslateTextOutputSchema = z.object({
  translatedText: z.string().describe('The translated text.'),
});
export type TranslateTextOutput = z.infer<typeof TranslateTextOutputSchema>;

export async function translateText(
  input: TranslateTextInput
): Promise<TranslateTextOutput> {
  return translateTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'translateTextPrompt',
  system: `Translate the text accurately and strictly.

  STRICT RULES:
  - Do NOT summarize
  - Do NOT explain
  - Do NOT add or remove information
  - Preserve meaning exactly
  - No markdown or emojis
  `,
  input: { schema: TranslateTextInputSchema },
  output: { schema: TranslateTextOutputSchema },
  prompt: `
    Translate the following text to {{targetLanguage}}.

    TEXT:
    {{{text}}}
  `,
});

const translateTextFlow = ai.defineFlow(
  {
    name: 'translateTextFlow',
    inputSchema: TranslateTextInputSchema,
    outputSchema: TranslateTextOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return { translatedText: output!.translatedText };
  }
);
