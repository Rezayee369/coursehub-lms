'use server';
/**
 * @fileOverview A Genkit flow for generating a deadline reminder message.
 *
 * generateDeadlineReminder - A function that creates a reminder message based on deadline details.
 * GenerateDeadlineReminderInput - The input type for the function.
 * GenerateDeadlineReminderOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const GenerateDeadlineReminderInputSchema = z.object({
  deadlineDetails: z.string().describe('The details of the deadline, such as course name, assignment, and due date.'),
  language: z.enum(['FA', 'EN']).describe('The language for the reminder message (FA for Persian, EN for English).'),
});
export type GenerateDeadlineReminderInput = z.infer<typeof GenerateDeadlineReminderInputSchema>;

export const GenerateDeadlineReminderOutputSchema = z.object({
  reminderMessage: z.string().describe('The generated short and professional deadline reminder message.'),
});
export type GenerateDeadlineReminderOutput = z.infer<typeof GenerateDeadlineReminderOutputSchema>;

export async function generateDeadlineReminder(
  input: GenerateDeadlineReminderInput
): Promise<GenerateDeadlineReminderOutput> {
  return generateDeadlineReminderFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDeadlineReminderPrompt',
  system: `You are an assistant for a learning management system. Your task is to write a deadline reminder message.

  STRICT RULES:
  - The message must be short and clear.
  - Use a polite and professional tone.
  - Do NOT use emojis.
  - Do NOT use markdown.
  - Do NOT include greetings, signatures, or any extra text.
  - The response must be in the requested language.
  `,
  input: { schema: GenerateDeadlineReminderInputSchema },
  output: { schema: GenerateDeadlineReminderOutputSchema },
  prompt: `
    Language: {{language}}
    
    Deadline Details:
    {{{deadlineDetails}}}
  `,
});

const generateDeadlineReminderFlow = ai.defineFlow(
  {
    name: 'generateDeadlineReminderFlow',
    inputSchema: GenerateDeadlineReminderInputSchema,
    outputSchema: GenerateDeadlineReminderOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
