import type { GameConfig, QuestionBank } from '../types/game';

/**
 * Sanitized question shape exposed to the public PlayView (projector).
 * Deliberately omits `answer` and `dailyDouble`.
 */
export interface PlayQuestion {
  id: string;
  question: string;
  value: number;
  used: boolean;
}

export interface PlayCategory {
  id: string;
  name: string;
  questions: PlayQuestion[];
}

export interface PlayRound {
  roundNumber: 1 | 2;
  categories: PlayCategory[];
}

export interface PlayFinalJeopardy {
  id: string;
  category: string;
  question: string;
  used: boolean;
}

export interface PlayQuestionBank {
  config: GameConfig;
  rounds: PlayRound[];
  finalJeopardy: PlayFinalJeopardy | null;
}

/**
 * Data boundary helper for PlayPage.
 * Strips `answer` and `dailyDouble` from every question and strips `answer` from Final Jeopardy.
 */
export function toPlayBank(bank: QuestionBank): PlayQuestionBank {
  return {
    config: { ...bank.config },
    rounds: bank.rounds.map((r) => ({
      roundNumber: r.roundNumber,
      categories: r.categories.map((c) => ({
        id: c.id,
        name: c.name,
        questions: c.questions.map((q) => ({
          id: q.id,
          question: q.question,
          value: q.value,
          used: q.used,
        })),
      })),
    })),
    finalJeopardy: bank.finalJeopardy
      ? {
          id: bank.finalJeopardy.id,
          category: bank.finalJeopardy.category,
          question: bank.finalJeopardy.question,
          used: bank.finalJeopardy.used,
        }
      : null,
  };
}
