export type Outcome = 'correct' | 'wrong' | 'revealed' | 'unused';

export interface Question {
  id: string; // Unique identifier for the question e.g, "r1-x2-q2"
  question: string; 
  value: number; // The point value of the question
  answer: string;
  dailyDouble: boolean;
  used: boolean; // Indicates whether the question has been used in the game not included in export
  editedAfterUse?: boolean; // Indicates whether the question has been edited after being used
}

export interface Category {
    id: string; 
    name: string;
    questions: Question[];
}

export interface Round {
    roundNumber: 1 | 2;
    categories: Category[];
}

export interface FinalJeopardy {
    id: string;
    category: string;
    question: string;
    answer: string;
    used: boolean;
}

export interface GameConfig {
    regularRounds: 1 | 2;
    categoriesPerRound: number; // 3-6
    questionsPerCategory: number; // 3-5
    includeFinal: boolean;
    includeDailyDouble: boolean;
    dailyDoublesPerRound: number; // 0-2
}

export interface Team {
    id: string;
    name: string;
    score: number;
}

export interface GameLogEntry {
    round: number;
    categoryName: string;
    value: number;
    questionOd: string;
    outcome: Outcome;
    teamId: string | null;
    wager: number | null;
    timestamp: number; // Unix timestamp in milliseconds
}

export interface QuestionBank {
    config: GameConfig;
    rounds: Round[];
    finalJeapardy: FinalJeopardy | null;
}

export interface GameState {
    bank: QuestionBank;
    teams: Team[];
    log: GameLogEntry[];
    currentRound: number;
    controllingTeamId: string | null;
    activeQuestionId: string | null;
    phase: 'setup' | 'board' | 'question' | 'dailyDouble' | 'final' | 'review';
}
