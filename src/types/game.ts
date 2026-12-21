export type Outcome = 'correct' | 'wrong' | 'revealed' | 'unused';

export type GamePhase =
  | 'setup'
  | 'editor'
  | 'board'
  | 'question'
  | 'dailyDouble'
  | 'final'
  | 'review';

export interface Question {
  id: string; // e.g., "r1-c0-q2"
  question: string;
  value: number;
  answer: string;
  dailyDouble: boolean;
  used: boolean;
  editedAfterUse?: boolean;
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
  questionId: string;
  outcome: Outcome;
  teamId: string | null;
  wager: number | null;
  timestamp: string; // ISO string
}

export interface QuestionBank {
  config: GameConfig;
  rounds: Round[];
  finalJeopardy: FinalJeopardy | null;
}

export interface FinalWagerState {
  wagers: Record<string, number>;
  outcomes: Record<string, 'correct' | 'wrong' | null>;
  questionVisible: boolean;
  timerStartedAt: number | null;
  timerSeconds: number;
  answerRevealed: boolean;
}

export interface GameState {
  bank: QuestionBank;
  teams: Team[];
  log: GameLogEntry[];
  currentRound: 1 | 2;
  controllingTeamId: string | null;
  activeQuestionId: string | null;
  answerRevealed: boolean;
  revealedAnswer: string | null;
  lastFlash: { type: 'correct' | 'wrong'; nonce: number } | null;
  roundSplash: number | null;
  finalState: FinalWagerState;
  phase: GamePhase;
  hasBankLoaded: boolean;
  editingFocusQuestionId: string | null;
}
