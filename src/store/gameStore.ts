import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  FinalWagerState,
  GameConfig,
  GameLogEntry,
  GamePhase,
  GameState,
  QuestionBank,
  Team,
} from '../types/game';
import { createEmptyBank, createSampleBank, resizeBankToConfig } from '../data/sampleBank';

const INITIAL_FINAL_STATE: FinalWagerState = {
  wagers: {},
  outcomes: {},
  questionVisible: false,
  timerStartedAt: null,
  timerSeconds: 30,
  answerRevealed: false,
};

const DEFAULT_TEAMS: Team[] = [
  { id: 'team-1', name: 'Team 1', score: 0 },
  { id: 'team-2', name: 'Team 2', score: 0 },
];

export interface GameStore extends GameState {
  // Setup / Bank actions
  setBank: (bank: QuestionBank) => void;
  loadSampleBank: () => void;
  updateConfig: (config: Partial<GameConfig>) => void;
  setHasBankLoaded: (loaded: boolean) => void;
  setEditingFocusQuestion: (questionId: string | null) => void;

  // Team actions
  addTeam: (name: string) => void;
  removeTeam: (teamId: string) => void;
  renameTeam: (teamId: string, name: string) => void;
  setTeamScore: (teamId: string, score: number) => void;
  adjustTeamScore: (teamId: string, adjustment: number) => void;

  // Gameplay actions
  setCurrentRound: (round: 1 | 2) => void;
  setActiveQuestion: (questionId: string | null) => void;
  openQuestion: (questionId: string) => { isDailyDouble: boolean; value: number };
  setPhase: (phase: GamePhase) => void;
  setControllingTeam: (teamId: string | null) => void;
  setAnswerRevealed: (revealed: boolean, answerText?: string | null) => void;
  revealActiveAnswer: () => string | null;
  triggerFlash: (type: 'correct' | 'wrong') => void;
  setRoundSplash: (round: number | null) => void;

  // Question tracking
  markUsed: (questionId: string, used: boolean) => void;
  markUsedQuestion: (questionId: string, used: boolean) => void;
  appendLog: (entry: GameLogEntry) => void;
  appendLogEntry: (entry: GameLogEntry) => void;
  clearUsedFlags: () => void;

  // Final Jeopardy
  setFinalWager: (teamId: string, wager: number) => void;
  setFinalOutcome: (teamId: string, outcome: 'correct' | 'wrong' | null) => void;
  setFinalQuestionVisible: (visible: boolean) => void;
  startFinalTimer: (seconds?: number) => void;
  setFinalAnswerRevealed: (revealed: boolean) => void;
  resetFinalState: () => void;

  // Game lifecycle
  startNewGame: () => void;
  resetAll: () => void;
}

const initialBank = createSampleBank();

export const STORAGE_KEY = 'jeopardy-game-store-v1';

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      bank: initialBank,
      teams: DEFAULT_TEAMS,
      log: [],
      currentRound: 1,
      controllingTeamId: DEFAULT_TEAMS[0].id,
      activeQuestionId: null,
      answerRevealed: false,
      revealedAnswer: null,
      lastFlash: null,
      roundSplash: null,
      finalState: INITIAL_FINAL_STATE,
      phase: 'setup',
      hasBankLoaded: true,
      editingFocusQuestionId: null,

      setBank: (bank) =>
        set({
          bank,
          hasBankLoaded: true,
          currentRound: 1,
          activeQuestionId: null,
          answerRevealed: false,
          revealedAnswer: null,
          finalState: INITIAL_FINAL_STATE,
        }),

      loadSampleBank: () =>
        set({
          bank: createSampleBank(),
          hasBankLoaded: true,
          currentRound: 1,
          activeQuestionId: null,
          answerRevealed: false,
          revealedAnswer: null,
          finalState: INITIAL_FINAL_STATE,
        }),

      updateConfig: (partial) => {
        const current = get().bank;
        const nextConfig: GameConfig = { ...current.config, ...partial };
        set({ bank: resizeBankToConfig(current, nextConfig) });
      },

      setHasBankLoaded: (loaded) => set({ hasBankLoaded: loaded }),
      setEditingFocusQuestion: (questionId) => set({ editingFocusQuestionId: questionId }),

      addTeam: (name) =>
        set((state) => {
          const trimmed = name.trim();
          if (!trimmed) return state;
          const id = `team-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const nextTeams = [...state.teams, { id, name: trimmed, score: 0 }];
          return {
            teams: nextTeams,
            controllingTeamId: state.controllingTeamId ?? id,
          };
        }),

      removeTeam: (teamId) =>
        set((state) => {
          const nextTeams = state.teams.filter((t) => t.id !== teamId);
          return {
            teams: nextTeams,
            controllingTeamId:
              state.controllingTeamId === teamId ? (nextTeams[0]?.id ?? null) : state.controllingTeamId,
          };
        }),

      renameTeam: (teamId, name) =>
        set((state) => ({
          teams: state.teams.map((t) => (t.id === teamId ? { ...t, name } : t)),
        })),

      setTeamScore: (teamId, score) =>
        set((state) => ({
          teams: state.teams.map((t) => (t.id === teamId ? { ...t, score } : t)),
        })),

      adjustTeamScore: (teamId, adjustment) =>
        set((state) => ({
          teams: state.teams.map((t) => (t.id === teamId ? { ...t, score: t.score + adjustment } : t)),
        })),

      setCurrentRound: (round) => set({ currentRound: round }),

      setActiveQuestion: (questionId) =>
        set({
          activeQuestionId: questionId,
          answerRevealed: false,
          revealedAnswer: null,
        }),

      openQuestion: (questionId) => {
        const state = get();
        let isDailyDouble = false;
        let value = 0;
        for (const r of state.bank.rounds) {
          for (const c of r.categories) {
            const found = c.questions.find((q) => q.id === questionId);
            if (found) {
              isDailyDouble = found.dailyDouble;
              value = found.value;
            }
          }
        }
        set({
          activeQuestionId: questionId,
          answerRevealed: false,
          revealedAnswer: null,
          phase: isDailyDouble ? 'dailyDouble' : 'question',
        });
        return { isDailyDouble, value };
      },

      setPhase: (phase) => set({ phase }),

      setControllingTeam: (teamId) => set({ controllingTeamId: teamId }),

      setAnswerRevealed: (revealed, answerText = null) =>
        set({
          answerRevealed: revealed,
          revealedAnswer: revealed ? answerText : null,
        }),

      revealActiveAnswer: () => {
        const state = get();
        if (!state.activeQuestionId) return null;
        for (const r of state.bank.rounds) {
          for (const c of r.categories) {
            const found = c.questions.find((q) => q.id === state.activeQuestionId);
            if (found) {
              set({ answerRevealed: true, revealedAnswer: found.answer });
              return found.answer;
            }
          }
        }
        return null;
      },

      triggerFlash: (type) => set({ lastFlash: { type, nonce: Date.now() } }),

      setRoundSplash: (round) => set({ roundSplash: round }),

      markUsed: (questionId, used) =>
        set((state) => {
          const bank = state.bank;
          if (bank.finalJeopardy && bank.finalJeopardy.id === questionId) {
            return {
              bank: {
                ...bank,
                finalJeopardy: { ...bank.finalJeopardy, used },
              },
            };
          }
          return {
            bank: {
              ...bank,
              rounds: bank.rounds.map((r) => ({
                ...r,
                categories: r.categories.map((c) => ({
                  ...c,
                  questions: c.questions.map((q) => (q.id === questionId ? { ...q, used } : q)),
                })),
              })),
            },
          };
        }),

      markUsedQuestion: (questionId, used) => get().markUsed(questionId, used),

      appendLog: (entry) => set((state) => ({ log: [...state.log, entry] })),
      appendLogEntry: (entry) => get().appendLog(entry),

      clearUsedFlags: () =>
        set((state) => ({
          bank: {
            ...state.bank,
            rounds: state.bank.rounds.map((r) => ({
              ...r,
              categories: r.categories.map((c) => ({
                ...c,
                questions: c.questions.map((q) => ({ ...q, used: false, editedAfterUse: false })),
              })),
            })),
            finalJeopardy: state.bank.finalJeopardy
              ? { ...state.bank.finalJeopardy, used: false }
              : null,
          },
        })),

      setFinalWager: (teamId, wager) =>
        set((state) => ({
          finalState: {
            ...state.finalState,
            wagers: { ...state.finalState.wagers, [teamId]: Math.max(0, Math.floor(wager || 0)) },
          },
        })),

      setFinalOutcome: (teamId, outcome) =>
        set((state) => ({
          finalState: {
            ...state.finalState,
            outcomes: { ...state.finalState.outcomes, [teamId]: outcome },
          },
        })),

      setFinalQuestionVisible: (visible) =>
        set((state) => ({
          finalState: { ...state.finalState, questionVisible: visible },
        })),

      startFinalTimer: (seconds = 30) =>
        set((state) => ({
          finalState: {
            ...state.finalState,
            timerStartedAt: Date.now(),
            timerSeconds: seconds,
          },
        })),

      setFinalAnswerRevealed: (revealed) =>
        set((state) => ({
          finalState: { ...state.finalState, answerRevealed: revealed },
          revealedAnswer:
            revealed && state.bank.finalJeopardy ? state.bank.finalJeopardy.answer : null,
        })),

      resetFinalState: () => set({ finalState: INITIAL_FINAL_STATE }),

      startNewGame: () =>
        set((state) => ({
          bank: {
            ...state.bank,
            rounds: state.bank.rounds.map((r) => ({
              ...r,
              categories: r.categories.map((c) => ({
                ...c,
                questions: c.questions.map((q) => ({ ...q, used: false })),
              })),
            })),
            finalJeopardy: state.bank.finalJeopardy
              ? { ...state.bank.finalJeopardy, used: false }
              : null,
          },
          teams: state.teams.map((t) => ({ ...t, score: 0 })),
          log: [],
          currentRound: 1,
          controllingTeamId: state.teams[0]?.id ?? null,
          activeQuestionId: null,
          answerRevealed: false,
          revealedAnswer: null,
          roundSplash: null,
          finalState: INITIAL_FINAL_STATE,
          phase: 'board',
        })),

      resetAll: () =>
        set({
          bank: createEmptyBank(),
          teams: DEFAULT_TEAMS,
          log: [],
          currentRound: 1,
          controllingTeamId: DEFAULT_TEAMS[0].id,
          activeQuestionId: null,
          answerRevealed: false,
          revealedAnswer: null,
          roundSplash: null,
          finalState: INITIAL_FINAL_STATE,
          phase: 'setup',
          hasBankLoaded: false,
        }),
    }),
    {
      name: STORAGE_KEY,
    },
  ),
);

/**
 * Enables automatic cross-tab sync when PlayPage and HostPage are opened in separate
 * tabs of the same browser on the projector laptop.
 */
export function subscribeToCrossTabSync(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      useGameStore.persist.rehydrate();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
