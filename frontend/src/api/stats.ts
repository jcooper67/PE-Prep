import client from './client'
import type { HistoryPoint, OverviewStats, TopicStat } from '../types'

export const getOverview = () =>
  client.get<OverviewStats>('/api/stats/overview').then((r) => r.data)

export const getTopicStats = () =>
  client.get<TopicStat[]>('/api/stats/topics').then((r) => r.data)

export const getHistory = () =>
  client.get<HistoryPoint[]>('/api/stats/history').then((r) => r.data)
