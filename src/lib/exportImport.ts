import type { QuestionBank } from '../types/game';
import { toShareableBank } from './qr';

export function exportBank(bank: QuestionBank, includeUsed = false): void {
  const payload = includeUsed ? bank : toShareableBank(bank);
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jeopardy-question-bank-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importBank(file: File): Promise<QuestionBank> {
  const text = await file.text();
  const parsed = JSON.parse(text) as QuestionBank & { finalJeapardy?: QuestionBank['finalJeopardy'] };
  if (!parsed.config || !Array.isArray(parsed.rounds)) {
    throw new Error('Invalid question bank format.');
  }
  // Support legacy typo key `finalJeapardy` if present in older exports
  const normalized: QuestionBank = {
    config: parsed.config,
    rounds: parsed.rounds,
    finalJeopardy: parsed.finalJeopardy ?? parsed.finalJeapardy ?? null,
  };
  return normalized;
}
