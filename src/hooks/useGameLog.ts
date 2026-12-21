import type { Outcome } from '../types/game';
import type { GameStore } from '../store/gameStore';

export function recordOutcome(
  store: Pick<GameStore, 'appendLog' | 'markUsed'>,
  params: {
    round: number;
    categoryName: string;
    value: number;
    questionId: string;
    outcome: Outcome;
    teamId: string | null;
    wager: number | null;
  },
  markQuestionUsed = true,
) {
  store.appendLog({ ...params, timestamp: new Date().toISOString() });
  if (markQuestionUsed) {
    store.markUsed(params.questionId, true);
  }
}
