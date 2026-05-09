import { create } from 'zustand'
import type { Question } from '../types'

interface ExamState {
  sessionId: number | null
  questions: Question[]
  answers: Record<number, string>  // questionId -> selected option
  currentIndex: number
  mode: 'practice' | 'exam' | null
  timeRemainingSeconds: number | null
  startSession: (
    sessionId: number,
    questions: Question[],
    mode: 'practice' | 'exam',
    timeLimit?: number | null
  ) => void
  recordAnswer: (questionId: number, answer: string) => void
  advance: () => void
  reset: () => void
}

export const useExamStore = create<ExamState>()((set) => ({
  sessionId: null,
  questions: [],
  answers: {},
  currentIndex: 0,
  mode: null,
  timeRemainingSeconds: null,

  startSession: (sessionId, questions, mode, timeLimit) =>
    set({
      sessionId,
      questions,
      answers: {},
      currentIndex: 0,
      mode,
      timeRemainingSeconds: timeLimit ?? null,
    }),

  recordAnswer: (questionId, answer) =>
    set((s) => ({ answers: { ...s.answers, [questionId]: answer } })),

  advance: () => set((s) => ({ currentIndex: s.currentIndex + 1 })),

  reset: () =>
    set({
      sessionId: null,
      questions: [],
      answers: {},
      currentIndex: 0,
      mode: null,
      timeRemainingSeconds: null,
    }),
}))
