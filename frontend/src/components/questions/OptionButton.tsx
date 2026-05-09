import { clsx } from 'clsx'

type OptionState = 'idle' | 'selected' | 'correct' | 'incorrect'

interface Props {
  label: 'A' | 'B' | 'C' | 'D'
  text: string
  state: OptionState
  onClick: () => void
  disabled?: boolean
}

export default function OptionButton({ label, text, state, onClick, disabled }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'w-full text-left flex items-start gap-3 p-4 rounded-lg border-2 transition-colors font-normal text-sm',
        {
          'border-gray-200 bg-white hover:bg-gray-50': state === 'idle',
          'border-blue-500 bg-blue-50': state === 'selected',
          'border-green-500 bg-green-50': state === 'correct',
          'border-red-400 bg-red-50': state === 'incorrect',
          'cursor-not-allowed opacity-70': disabled,
        }
      )}
    >
      <span
        className={clsx(
          'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
          {
            'bg-gray-200 text-gray-700': state === 'idle',
            'bg-blue-500 text-white': state === 'selected',
            'bg-green-500 text-white': state === 'correct',
            'bg-red-400 text-white': state === 'incorrect',
          }
        )}
      >
        {label}
      </span>
      <span className="leading-relaxed">{text}</span>
    </button>
  )
}
