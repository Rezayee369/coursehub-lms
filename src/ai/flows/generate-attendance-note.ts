'use server';

import type { GenerateAttendanceNoteInput, GenerateAttendanceNoteOutput } from '@/ai/prompts/generate-attendance-note';
import { generateAttendanceNotePrompt } from '@/ai/prompts/generate-attendance-note';

export async function generateAttendanceNote(
  input: GenerateAttendanceNoteInput
): Promise<GenerateAttendanceNoteOutput> {
  const { output } = await generateAttendanceNotePrompt(input);
  return output!;
}
