import client from './client'
import type { AnswerOut, SessionOut, SessionResult, SessionStart } from '../types'

export const createSession = (body: {
  mode: 'practice' | 'exam'
  topic_filter?: string[]
  time_limit?: number
  question_count?: number
}) => client.post<SessionStart>('/api/sessions', body).then((r) => r.data)

export const listSessions = (skip = 0, limit = 20) =>
  client.get<SessionOut[]>('/api/sessions', { params: { skip, limit } }).then((r) => r.data)

export const getSession = (id: number) =>
  client.get<SessionOut>(`/api/sessions/${id}`).then((r) => r.data)

export const submitAnswer = (
  sessionId: number,
  body: { question_id: number; selected_ans?: string; time_spent_sec?: number }
) => client.post<AnswerOut>(`/api/sessions/${sessionId}/answers`, body).then((r) => r.data)

export const completeSession = (id: number) =>
  client.post<SessionResult>(`/api/sessions/${id}/complete`).then((r) => r.data)

export const getResults = (id: number) =>
  client.get<SessionResult>(`/api/sessions/${id}/results`).then((r) => r.data)
