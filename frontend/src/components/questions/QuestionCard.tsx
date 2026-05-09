import ReactMarkdown from 'react-markdown'
import type { Question } from '../../types'
import DiagramViewer from './DiagramViewer'
import OptionButton from './OptionButton'

type OptionState = 'idle' | 'selected' | 'correct' | 'incorrect'

interface Props {
  question: Question
  selectedAnswer: string | null
  correctAnswer?: string | null
  onSelect: (ans: string) => void
  showResult?: boolean
  disabled?: boolean
}

const OPTIONS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D']
const OPTION_KEYS = { A: 'option_a', B: 'option_b', C: 'option_c', D: 'option_d' } as const

export default function QuestionCard({
  question,
  selectedAnswer,
  correctAnswer,
  onSelect,
  showResult = false,
  disabled = false,
}: Props) {
  const getState = (label: 'A' | 'B' | 'C' | 'D'): OptionState => {
    if (!showResult) {
      return selectedAnswer === label ? 'selected' : 'idle'
    }
    if (label === correctAnswer) return 'correct'
    if (label === selectedAnswer && selectedAnswer !== correctAnswer) return 'incorrect'
    return 'idle'
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="prose prose-sm max-w-none text-gray-800 mb-4">
        <ReactMarkdown>{question.stem}</ReactMarkdown>
      </div>

      {question.image_path && <DiagramViewer imagePath={question.image_path} />}

      <div className="space-y-3">
        {OPTIONS.map((label) => (
          <OptionButton
            key={label}
            label={label}
            text={question[OPTION_KEYS[label]]}
            state={getState(label)}
            onClick={() => onSelect(label)}
            disabled={disabled || (showResult && selectedAnswer !== null)}
          />
        ))}
      </div>
    </div>
  )
}
