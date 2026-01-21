'use server';

import type { RewriteTextInput, RewriteTextOutput } from '@/ai/prompts/rewrite-text';
import { rewriteTextPrompt } from '@/ai/prompts/rewrite-text';

export async function rewriteText(
  input: RewriteTextInput
): Promise<RewriteTextOutput> {
  const { output } = await rewriteTextPrompt(input);
  return output!;
}
