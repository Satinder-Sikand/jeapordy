import LZString from 'lz-string';
import type { QuestionBank } from '../types/game';

export const QR_CHUNK_LIMIT = 1200;
export const QR_CHUNK_PREFIX = 'JQR|';

export interface ParsedQrChunk {
  index: number; // 1-based
  total: number;
  payload: string;
}

/**
 * Converts a QuestionBank to a shareable format by resetting 'used' flags
 * and removing 'editedAfterUse' flags so the host starts fresh.
 */
export function toShareableBank(bank: QuestionBank): QuestionBank {
  return {
    config: { ...bank.config },
    rounds: bank.rounds.map((round) => ({
      ...round,
      categories: round.categories.map((category) => ({
        ...category,
        questions: category.questions.map((q) => ({
          id: q.id,
          question: q.question,
          value: q.value,
          answer: q.answer,
          dailyDouble: q.dailyDouble,
          used: false,
        })),
      })),
    })),
    finalJeopardy: bank.finalJeopardy
      ? {
          ...bank.finalJeopardy,
          used: false,
        }
      : null,
  };
}

/** Compresses a QuestionBank into a URI-safe LZString payload. */
export function encodeBank(bank: QuestionBank): string {
  const shareableBank = toShareableBank(bank);
  return LZString.compressToEncodedURIComponent(JSON.stringify(shareableBank));
}

/** Decompresses an encoded QuestionBank payload string. */
export function decodeBank(encoded: string): QuestionBank {
  const trimmed = encoded.trim();
  // Allow pasting raw JSON directly as a convenience fallback.
  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as QuestionBank;
    if (!parsed.config || !Array.isArray(parsed.rounds)) {
      throw new Error('Invalid JSON question bank.');
    }
    return toShareableBank(parsed);
  }
  const jsonString = LZString.decompressFromEncodedURIComponent(trimmed);
  if (!jsonString) {
    throw new Error('Failed to decompress the question bank payload.');
  }
  const parsed = JSON.parse(jsonString) as QuestionBank;
  if (!parsed.config || !Array.isArray(parsed.rounds)) {
    throw new Error('Decoded payload is not a valid question bank.');
  }
  return parsed;
}

export const compressBank = encodeBank;
export const decompressBank = decodeBank;

/**
 * Splits an encoded string into envelope-wrapped QR chunks: `JQR|<index>/<total>|<slice>`.
 */
export function chunkForQr(encoded: string, limit = QR_CHUNK_LIMIT): string[] {
  if (!encoded) return [];
  const rawChunks: string[] = [];
  for (let i = 0; i < encoded.length; i += limit) {
    rawChunks.push(encoded.slice(i, i + limit));
  }
  const total = rawChunks.length;
  return rawChunks.map((slice, idx) => `${QR_CHUNK_PREFIX}${idx + 1}/${total}|${slice}`);
}

/** Parses a scanned QR string as either a chunked envelope or a single raw payload. */
export function parseQrChunk(raw: string): ParsedQrChunk {
  const trimmed = raw.trim();
  if (trimmed.startsWith(QR_CHUNK_PREFIX)) {
    const rest = trimmed.slice(QR_CHUNK_PREFIX.length);
    const sep = rest.indexOf('|');
    if (sep > 0) {
      const header = rest.slice(0, sep);
      const payload = rest.slice(sep + 1);
      const [idxStr, totalStr] = header.split('/');
      const index = Number(idxStr);
      const total = Number(totalStr);
      if (Number.isInteger(index) && Number.isInteger(total) && index >= 1 && index <= total) {
        return { index, total, payload };
      }
    }
  }
  return { index: 1, total: 1, payload: trimmed };
}

export function reassembleChunks(chunks: Map<number, string>, total: number): string {
  const parts: string[] = [];
  for (let i = 1; i <= total; i++) {
    const part = chunks.get(i);
    if (part === undefined) {
      throw new Error(`Missing chunk ${i} of ${total}.`);
    }
    parts.push(part);
  }
  return parts.join('');
}
