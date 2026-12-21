import type { GameConfig, QuestionBank } from '../types/game';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export function requiredQuestionCount(config: GameConfig): number {
  const regularQuestions =
    config.regularRounds * config.categoriesPerRound * config.questionsPerCategory;
  const finalQuestion = config.includeFinal ? 1 : 0;
  return regularQuestions + finalQuestion;
}

export function validateBank(bank: QuestionBank): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const config = bank.config;

  if (bank.rounds.length < config.regularRounds) {
    errors.push(
      `Not enough rounds. Required: ${config.regularRounds}, Provided: ${bank.rounds.length}.`,
    );
  }

  bank.rounds.slice(0, config.regularRounds).forEach((round) => {
    if (round.categories.length < config.categoriesPerRound) {
      errors.push(
        `Round ${round.roundNumber} has insufficient categories. Required: ${config.categoriesPerRound}, Provided: ${round.categories.length}.`,
      );
    }

    round.categories.forEach((category, cIdx) => {
      const label = category.name.trim() || `Category ${cIdx + 1}`;
      if (!category.name.trim()) {
        warnings.push(`Round ${round.roundNumber}, ${label} has no name.`);
      }
      if (category.questions.length < config.questionsPerCategory) {
        errors.push(
          `Category "${label}" in Round ${round.roundNumber} has insufficient questions. Required: ${config.questionsPerCategory}, Provided: ${category.questions.length}.`,
        );
      }

      const valuesSet = new Set<number>();
      category.questions.forEach((question) => {
        if (!question.question.trim()) {
          errors.push(
            `Question "${question.id}" in "${label}" (Round ${round.roundNumber}) has no question text.`,
          );
        }
        if (!question.answer.trim()) {
          errors.push(
            `Question "${question.id}" in "${label}" (Round ${round.roundNumber}) has no answer text.`,
          );
        }
        if (valuesSet.has(question.value)) {
          errors.push(
            `Duplicate value $${question.value} in "${label}" (Round ${round.roundNumber}).`,
          );
        }
        valuesSet.add(question.value);
      });
    });

    if (config.includeDailyDouble) {
      const dailyDoubleCount = round.categories.reduce(
        (count, category) => count + category.questions.filter((q) => q.dailyDouble).length,
        0,
      );
      if (dailyDoubleCount !== config.dailyDoublesPerRound) {
        errors.push(
          `Round ${round.roundNumber} has ${dailyDoubleCount} Daily Double(s), expected ${config.dailyDoublesPerRound}.`,
        );
      }
    }
  });

  if (config.includeFinal) {
    if (!bank.finalJeopardy) {
      errors.push('Final Jeopardy is enabled but no Final Jeopardy question is provided.');
    } else {
      if (!bank.finalJeopardy.category.trim()) {
        warnings.push('Final Jeopardy category is empty.');
      }
      if (!bank.finalJeopardy.question.trim() || !bank.finalJeopardy.answer.trim()) {
        errors.push('Final Jeopardy question or answer is empty.');
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/** Alias kept for compatibility with existing callers. */
export const validateQuestionBank = validateBank;
