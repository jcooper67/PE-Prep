import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listSessions } from '../api/sessions'
import type { SessionOut } from '../types'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'

export default function History() {
  const [sessions, setSessions] = useState<SessionOut[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 20

  useEffect(() => {
    listSessions(page * PAGE_SIZE, PAGE_SIZE)
      .then(setSessions)
      .finally(() => setLoading(false))
  }, [page])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size={32} />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Session History</h1>

      {sessions.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="mb-4">No sessions yet.</p>
          <Link to="/practice">
            <Button>Start Practicing</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Mode</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Score</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">
                    {new Date(s.started_at).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={s.mode} variant={s.mode === 'exam' ? 'blue' : 'gray'} />
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      label={s.status}
                      variant={
                        s.status === 'completed' ? 'green' : s.status === 'in_progress' ? 'yellow' : 'gray'
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {s.score != null ? (
                      <span className={s.score >= 70 ? 'text-green-600' : 'text-red-500'}>
                        {s.score.toFixed(0)}%
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.status === 'completed' && (
                      <Link
                        to={`/results/${s.id}`}
                        className="text-blue-600 hover:underline text-xs"
                      >
                        Review
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-between items-center px-4 py-3 border-t border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-gray-400">Page {page + 1}</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={sessions.length < PAGE_SIZE}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
