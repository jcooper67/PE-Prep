import { useEffect, useRef } from 'react'

interface Props {
  totalSeconds: number
  onExpire: () => void
  onTick?: (remaining: number) => void
}

export default function Timer({ totalSeconds, onExpire, onTick }: Props) {
  const remaining = useRef(totalSeconds)
  const displayMinutes = Math.floor(remaining.current / 60)
  const displaySeconds = remaining.current % 60
  const isLow = remaining.current < 300 // < 5 minutes

  useEffect(() => {
    remaining.current = totalSeconds
    const id = setInterval(() => {
      remaining.current -= 1
      onTick?.(remaining.current)
      if (remaining.current <= 0) {
        clearInterval(id)
        onExpire()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [totalSeconds, onExpire, onTick])

  return (
    <div className={`font-mono text-lg font-bold tabular-nums ${isLow ? 'text-red-600' : 'text-gray-700'}`}>
      {String(displayMinutes).padStart(2, '0')}:{String(displaySeconds).padStart(2, '0')}
    </div>
  )
}
