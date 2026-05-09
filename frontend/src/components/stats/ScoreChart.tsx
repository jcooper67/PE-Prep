import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { HistoryPoint } from '../../types'

interface Props {
  data: HistoryPoint[]
}

export default function ScoreChart({ data }: Props) {
  if (data.length < 2) {
    return (
      <p className="text-sm text-gray-400 py-4">
        Complete at least 2 sessions to see your score trend.
      </p>
    )
  }

  const chartData = data.map((d, i) => ({
    name: `#${i + 1}`,
    score: Math.round(d.score),
    mode: d.mode,
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
        <Tooltip formatter={(v: number) => [`${v}%`, 'Score']} />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#2563eb"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
