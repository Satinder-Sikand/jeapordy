import type { Round, Team } from "../assets/types/game";

export const ROUND_1_VALUES = [100, 200, 300, 400, 500];
export const ROUND_2_VALUES = [200, 400, 600, 800, 1000];

export function valuesForRound(roundNumber: 1 | 2, questionsPerCategory: number): number[] {
    return roundNumber === 1 ? ROUND_1_VALUES.slice(0, questionsPerCategory) : ROUND_2_VALUES.slice(0, questionsPerCategory);
}

export function highestBoardValue(round: Round): number {
    let maxValue = 0;
    round.categories.forEach(category => {
        category.questions.forEach(question => {
            if (question.value > maxValue) {
                maxValue = question.value;
            }
        });
    });
    return maxValue;
}

// Daily double max wager is the greater of the team's score or the highest value on the board for that round
export function dailyDoubleMaxWager(teamScore: number, round: Round): number {
    return Math.max(teamScore, highestBoardValue(round));
}

// Can only participate in Final Jeopardy if the team has a score greater than 0
export function canParticipateInFinalJeapordy(team: Team): boolean {
    return team.score > 0;
}

export function applyCorrect(score: number, questionValue: number): number {
    return score + questionValue;
}

export function applyWrong(score: number, questionValue: number): number {
    return score - questionValue;
}

export function applyWager(score: number, wager: number, outcome: 'correct' | 'wrong'): number {
    return outcome === 'correct' ? score + wager : score - wager;
}
