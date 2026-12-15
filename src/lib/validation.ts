import type { GameConfig, QuestionBank } from "../assets/types/game";

export interface ValidationResult {
    ok: boolean;
    errors: string[];
    warnings: string[];
}

export function requiredQuestionCount(config: GameConfig): number {
    const regularQuestions = config.regularRounds * config.categoriesPerRound * config.questionsPerCategory;
    const finalQuestion = config.includeFinal ? 1 : 0;
    return regularQuestions + finalQuestion;
}

export function validateQuestionBank(bank: QuestionBank): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const config = bank.config;

    // Round count vs available rounds
    if (bank.rounds.length < config.regularRounds) {
        errors.push(`Not enough rounds. Required: ${config.regularRounds}, Provided: ${bank.rounds.length}.`);
    }

    // Per round category/question count
    bank.rounds.forEach((round) => {
        if (round.categories.length < config.categoriesPerRound) {
            errors.push(`Round ${round.roundNumber} has insufficient categories. Required: ${config.categoriesPerRound}, Provided: ${round.categories.length}.`);
        }

        const valuesSet = new Set<number>();
        round.categories.forEach((category) => {
            if (category.questions.length < config.questionsPerCategory) {
                errors.push(`Category "${category.name}" in Round ${round.roundNumber} has insufficient questions. Required: ${config.questionsPerCategory}, Provided: ${category.questions.length}.`);
            }
            category.questions.forEach((question) => {
                if (!question.question.trim()) {
                    errors.push(`Question with ID "${question.id}" in Category "${category.name}" of Round ${round.roundNumber} has no question text.`);
                }
                if (!question.answer.trim()) {
                    errors.push(`Question with ID "${question.id}" in Category "${category.name}" of Round ${round.roundNumber} has no answer text.`);
                }
                if (valuesSet.has(question.value)) {
                    errors.push(`Duplicate question value ${question.value} found in Category "${category.name}" of Round ${round.roundNumber}.`);
                }
                valuesSet.add(question.value);
            });
        });
    });

    // Daily double count validation
    if (config.includeDailyDouble) {
        bank.rounds.forEach((round) => {
            const dailyDoubleCount = round.categories.reduce((count, category) => {
                return count + category.questions.filter(q => q.dailyDouble).length;
            }, 0);
            if (dailyDoubleCount !== config.dailyDoublesPerRound) {
                errors.push(`Round ${round.roundNumber} has ${dailyDoubleCount} daily doubles, but expected ${config.dailyDoublesPerRound}.`);
            }
        });
    }

    // Final Jeopardy validation
    if (config.includeFinal) {
        if (!bank.finalJeapardy) {
            errors.push("Final Jeopardy is enabled but no final jeopardy question is provided.");
        } else if (!bank.finalJeapardy.question.trim() || !bank.finalJeapardy.answer.trim()) {
            errors.push("Final Jeopardy question or answer is empty.");
        }
    }

    return { ok: errors.length === 0, errors, warnings };
}