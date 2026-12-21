import type { Round, Team } from '../types/game';

export const ROUND_1_VALUES = [100, 200, 300, 400, 500];
export const ROUND_2_VALUES = [200, 400, 600, 800, 1000];

export function valuesForRound(roundNumber: 1 | 2, questionsPerCategory: number): number[] {
  const source = roundNumber === 1 ? ROUND_1_VALUES : ROUND_2_VALUES;
  return source.slice(0, questionsPerCategory);
}

export function highestBoardValue(round: Round): number {
  let maxValue = 0;
  round.categories.forEach((category) => {
    category.questions.forEach((question) => {
      if (question.value > maxValue) {
        maxValue = question.value;
      }
    });
  });
  return maxValue;
}

/**
 * Daily Double max wager is the greater of the team's score
 * or the highest value on the board for that round.
 */
export function dailyDoubleMaxWager(teamScore: number, round: Round): number {
  return Math.max(teamScore, highestBoardValue(round));
}

/** Only teams with a score strictly greater than 0 may wager in Final Jeopardy. */
export function canParticipateInFinalJeopardy(team: Team): boolean {
  return team.score > 0;
}

export const canParticipateInFinalJeapordy = canParticipateInFinalJeopardy;

export function applyCorrect(score: number, questionValue: number): number {
  return score + questionValue;
}

export function applyWrong(score: number, questionValue: number): number {
  return score - questionValue;
}

export function applyWager(score: number, wager: number, outcome: 'correct' | 'wrong'): number {
  return outcome === 'correct' ? score + wager : score - wager;
}
