import client from './client'
import type { Question, TopicCount } from '../types'

export const getTopics = () =>
  client.get<TopicCount[]>('/api/questions/topics').then((r) => r.data)

export const getQuestion = (id: number) =>
  client.get<Question>(`/api/questions/${id}`).then((r) => r.data)

export const listQuestions = (params?: {
  topic?: string
  difficulty?: string
  limit?: number
  random?: boolean
}) => client.get<Question[]>('/api/questions', { params }).then((r) => r.data)
