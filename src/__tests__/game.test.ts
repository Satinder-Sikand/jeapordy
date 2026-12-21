import { describe, expect, it, beforeEach } from 'vitest';
import { createEmptyBank, createSampleBank } from '../data/sampleBank';
import { validateBank } from '../lib/validation';
import { dailyDoubleMaxWager, valuesForRound } from '../lib/scoring';
import {
  chunkForQr,
  decodeBank,
  encodeBank,
  parseQrChunk,
  reassembleChunks,
  toShareableBank,
} from '../lib/qr';
import { toPlayBank } from '../lib/playBank';
import { useGameStore } from '../store/gameStore';

describe('valuesForRound', () => {
  it('returns correct values for 3, 4, and 5 questions per category', () => {
    expect(valuesForRound(1, 3)).toEqual([100, 200, 300]);
    expect(valuesForRound(1, 4)).toEqual([100, 200, 300, 400]);
    expect(valuesForRound(1, 5)).toEqual([100, 200, 300, 400, 500]);
    expect(valuesForRound(2, 3)).toEqual([200, 400, 600]);
    expect(valuesForRound(2, 5)).toEqual([200, 400, 600, 800, 1000]);
  });
});

describe('dailyDoubleMaxWager', () => {
  it('uses highest board value when team score is lower', () => {
    const bank = createSampleBank();
    expect(dailyDoubleMaxWager(200, bank.rounds[0])).toBe(500);
    expect(dailyDoubleMaxWager(-400, bank.rounds[1])).toBe(1000);
  });

  it('uses team score when team score exceeds highest board value', () => {
    const bank = createSampleBank();
    expect(dailyDoubleMaxWager(1800, bank.rounds[0])).toBe(1800);
    expect(dailyDoubleMaxWager(2400, bank.rounds[1])).toBe(2400);
  });
});

describe('validateBank', () => {
  it('accepts the built-in sample bank', () => {
    const result = validateBank(createSampleBank());
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('reports empty questions/answers and missing final jeopardy', () => {
    const bank = createEmptyBank({
      regularRounds: 1,
      categoriesPerRound: 3,
      questionsPerCategory: 3,
      includeFinal: true,
      includeDailyDouble: true,
      dailyDoublesPerRound: 2,
    });
    bank.finalJeopardy = null;
    const result = validateBank(bank);
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('Final Jeopardy'))).toBe(true);
  });
});

describe('QR encode / decode / chunking', () => {
  it('round-trips a bank and strips used flags', () => {
    const bank = createSampleBank();
    bank.rounds[0].categories[0].questions[0].used = true;
    bank.rounds[0].categories[0].questions[0].editedAfterUse = true;

    const encoded = encodeBank(bank);
    const decoded = decodeBank(encoded);

    expect(decoded).toEqual(toShareableBank(bank));
    expect(decoded.rounds[0].categories[0].questions[0].used).toBe(false);
    expect(decoded.rounds[0].categories[0].questions[0].editedAfterUse).toBeUndefined();
  });

  it('splits payloads larger than limit and reassembles out of order', () => {
    const bank = createSampleBank();
    const encoded = encodeBank(bank);
    const chunks = chunkForQr(encoded, 500);
    expect(chunks.length).toBeGreaterThan(1);

    const parsedMap = new Map<number, string>();
    let total = 0;
    [...chunks].reverse().forEach((raw) => {
      const parsed = parseQrChunk(raw);
      total = parsed.total;
      parsedMap.set(parsed.index, parsed.payload);
    });

    const reassembled = reassembleChunks(parsedMap, total);
    expect(reassembled).toBe(encoded);
    expect(decodeBank(reassembled)).toEqual(toShareableBank(bank));
  });
});

describe('toPlayBank (answer isolation)', () => {
  it('strips answer and dailyDouble from every question and answer from final', () => {
    const playBank = toPlayBank(createSampleBank());
    playBank.rounds.forEach((r) => {
      r.categories.forEach((c) => {
        c.questions.forEach((q) => {
          expect('answer' in q).toBe(false);
          expect('dailyDouble' in q).toBe(false);
          expect(typeof q.question).toBe('string');
        });
      });
    });
    expect(playBank.finalJeopardy).not.toBeNull();
    expect('answer' in playBank.finalJeopardy!).toBe(false);
  });
});

describe('useGameStore actions', () => {
  beforeEach(() => {
    useGameStore.getState().loadSampleBank();
    useGameStore.getState().startNewGame();
  });

  it('marks used, clears used flags, adjusts score, and appends log', () => {
    const store = useGameStore.getState();
    const firstQId = store.bank.rounds[0].categories[0].questions[0].id;
    const teamId = store.teams[0].id;

    store.markUsed(firstQId, true);
    expect(useGameStore.getState().bank.rounds[0].categories[0].questions[0].used).toBe(true);

    store.clearUsedFlags();
    expect(useGameStore.getState().bank.rounds[0].categories[0].questions[0].used).toBe(false);

    store.adjustTeamScore(teamId, 300);
    expect(useGameStore.getState().teams[0].score).toBe(300);

    store.appendLog({
      round: 1,
      categoryName: 'World Capitals',
      value: 100,
      questionId: firstQId,
      outcome: 'correct',
      teamId,
      wager: null,
      timestamp: new Date().toISOString(),
    });
    expect(useGameStore.getState().log.length).toBe(1);
  });
});
