import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const GenerateAttendanceNoteInputSchema = z.object({
  language: z.enum(['FA', 'EN']).describe('The language for the confirmation note (FA for Persian, EN for English).'),
});
export type GenerateAttendanceNoteInput = z.infer<typeof GenerateAttendanceNoteInputSchema>;

export const GenerateAttendanceNoteOutputSchema = z.object({
  note: z.string().describe('The short and professional attendance confirmation text.'),
});
export type GenerateAttendanceNoteOutput = z.infer<typeof GenerateAttendanceNoteOutputSchema>;

export const generateAttendanceNotePrompt = ai.definePrompt({
  name: 'generateAttendanceNotePrompt',
  system: `You are an assistant for an educational LMS system. Your task is to generate a short attendance confirmation text.

  A student has just marked themselves as present for today's class. The text you generate will be stored as an attendance note.

  STRICT RULES:
  - The text must be short and professional.
  - Do NOT use markdown.
  - Do NOT include explanations.
  - Do NOT mention AI.
  - Do NOT include emojis.
  - Do NOT include greetings or signatures.
  - The response must be in the requested language.
  `,
  input: { schema: GenerateAttendanceNoteInputSchema },
  output: { schema: GenerateAttendanceNoteOutputSchema },
  prompt: `
    Language: {{language}}
  `,
});
