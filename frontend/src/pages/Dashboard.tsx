import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOverview, getTopicStats, getHistory } from '../api/stats'
import { listSessions } from '../api/sessions'
import { useAuthStore } from '../store/authStore'
import type { OverviewStats, TopicStat, HistoryPoint, SessionOut } from '../types'
import TopicBreakdown from '../components/stats/TopicBreakdown'
import ScoreChart from '../components/stats/ScoreChart'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const [overview, setOverview] = useState<OverviewStats | null>(null)
  const [topics, setTopics] = useState<TopicStat[]>([])
  const [history, setHistory] = useState<HistoryPoint[]>([])
  const [recentSessions, setRecentSessions] = useState<SessionOut[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getOverview(), getTopicStats(), getHistory(), listSessions(0, 5)])
      .then(([o, t, h, s]) => {
        setOverview(o)
        setTopics(t)
        setHistory(h)
        setRecentSessions(s)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size={32} />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.username}</h1>
          <p className="text-sm text-gray-500 mt-1">Track your Structural PE exam readiness</p>
        </div>
        <div className="flex gap-3">
          <Link to="/practice">
            <Button>Practice Mode</Button>
          </Link>
          <Link to="/exam">
            <Button variant="secondary">Start Exam</Button>
          </Link>
        </div>
      </div>

      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Sessions', value: overview.total_sessions },
            { label: 'Avg Score', value: `${overview.avg_score.toFixed(0)}%` },
            { label: 'Answered', value: overview.total_answered },
            { label: 'Correct', value: overview.total_correct },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-gray-200 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Score Trend</h2>
        <ScoreChart data={history} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Topic Performance</h2>
        <TopicBreakdown stats={topics} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-gray-800">Recent Sessions</h2>
          <Link to="/history" className="text-sm text-blue-600 hover:underline">View all</Link>
        </div>
        {recentSessions.length === 0 ? (
          <p className="text-sm text-gray-400">No sessions yet. Start practicing!</p>
        ) : (
          <div className="space-y-2">
            {recentSessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div className="flex items-center gap-3">
                  <Badge
                    label={s.mode}
                    variant={s.mode === 'exam' ? 'blue' : 'gray'}
                  />
                  <span className="text-sm text-gray-600">
                    {new Date(s.started_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {s.score != null && (
                    <span className={`text-sm font-semibold ${s.score >= 70 ? 'text-green-600' : 'text-red-500'}`}>
                      {s.score.toFixed(0)}%
                    </span>
                  )}
                  {s.status === 'completed' && (
                    <Link to={`/results/${s.id}`} className="text-xs text-blue-600 hover:underline">
                      Review
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
