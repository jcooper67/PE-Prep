import ReactMarkdown from 'react-markdown'

interface Props {
  explanation: string
  reference?: string | null
  isCorrect: boolean
}

export default function ExplanationPanel({ explanation, reference, isCorrect }: Props) {
  return (
    <div
      className={`mt-4 p-4 rounded-lg border-l-4 ${
        isCorrect ? 'border-green-500 bg-green-50' : 'border-red-400 bg-red-50'
      }`}
    >
      <p className={`font-semibold text-sm mb-2 ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
        {isCorrect ? 'Correct!' : 'Incorrect'}
      </p>
      <div className="prose prose-sm max-w-none text-gray-800">
        <ReactMarkdown>{explanation}</ReactMarkdown>
      </div>
      {reference && (
        <p className="mt-2 text-xs text-gray-500 font-mono">{reference}</p>
      )}
    </div>
  )
}
