import type { TopicStat } from '../../types'

interface Props {
  stats: TopicStat[]
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export default function TopicBreakdown({ stats }: Props) {
  if (stats.length === 0) {
    return <p className="text-sm text-gray-400">No data yet. Complete a session to see topic stats.</p>
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {stats.map((s) => (
        <div key={s.topic} className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-gray-800">{capitalize(s.topic)}</span>
            <span className="text-sm font-bold text-blue-600">{s.accuracy.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 mb-1">
            <div
              className="bg-blue-500 h-2 rounded-full"
              style={{ width: `${s.accuracy}%` }}
            />
          </div>
          <p className="text-xs text-gray-400">
            {s.total_correct} / {s.total_answered} correct
          </p>
        </div>
      ))}
    </div>
  )
}
