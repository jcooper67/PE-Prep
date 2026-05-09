import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getResults } from '../api/sessions'
import type { SessionResult, QuestionWithAnswer, AnswerOut } from '../types'
import ExplanationPanel from '../components/questions/ExplanationPanel'
import DiagramViewer from '../components/questions/DiagramViewer'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ReactMarkdown from 'react-markdown'

export default function Results() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const [result, setResult] = useState<SessionResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<number | null>(null)

  useEffect(() => {
    if (!sessionId) return
    getResults(Number(sessionId))
      .then(setResult)
      .finally(() => setLoading(false))
  }, [sessionId])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size={32} />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8 text-center">
        <p className="text-gray-500">Results not found.</p>
        <Link to="/">
          <Button className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    )
  }

  const { score, total, correct, session } = result
  const passed = score >= 70

  const answerMap: Record<number, AnswerOut> = {}
  result.answers.forEach((a) => { answerMap[a.question_id] = a })

  const questionMap: Record<number, QuestionWithAnswer> = {}
  result.questions.forEach((q) => { questionMap[q.id] = q })

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
        <p className={`text-5xl font-bold mb-2 ${passed ? 'text-green-600' : 'text-red-500'}`}>
          {score.toFixed(0)}%
        </p>
        <p className={`text-lg font-semibold mb-1 ${passed ? 'text-green-700' : 'text-red-600'}`}>
          {passed ? 'Passing Score' : 'Below Passing'}
        </p>
        <p className="text-sm text-gray-500">
          {correct} correct out of {total} questions
        </p>
        <Badge
          label={session.mode === 'exam' ? 'Timed Exam' : 'Practice'}
          variant={session.mode === 'exam' ? 'blue' : 'gray'}
        />
      </div>

      <h2 className="text-lg font-semibold text-gray-900">Question Review</h2>

      <div className="space-y-3">
        {JSON.parse(session.question_ids).map((qid: number, idx: number) => {
          const q = questionMap[qid]
          const ans = answerMap[qid]
          if (!q) return null
          const isCorrect = ans?.is_correct ?? false
          const isOpen = expanded === qid

          return (
            <div
              key={qid}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden"
            >
              <button
                className="w-full flex items-center justify-between px-4 py-3 text-left gap-3"
                onClick={() => setExpanded(isOpen ? null : qid)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isCorrect ? 'bg-green-500 text-white' : 'bg-red-400 text-white'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-sm text-gray-700 truncate">{q.stem.slice(0, 80)}...</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge label={q.topic} variant="gray" />
                  <span className="text-gray-400 text-xs">{isOpen ? '▲' : '▼'}</span>
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3">
                  <div className="prose prose-sm max-w-none text-gray-800">
                    <ReactMarkdown>{q.stem}</ReactMarkdown>
                  </div>

                  {q.image_path && <DiagramViewer imagePath={q.image_path} />}

                  <div className="grid grid-cols-1 gap-2 text-sm">
                    {(['A', 'B', 'C', 'D'] as const).map((label) => {
                      const key = `option_${label.toLowerCase()}` as keyof QuestionWithAnswer
                      const isUserAns = ans?.selected_ans === label
                      const isCorrectAns = q.correct_ans === label
                      return (
                        <div
                          key={label}
                          className={`flex gap-2 p-2 rounded ${
                            isCorrectAns
                              ? 'bg-green-50 border border-green-300'
                              : isUserAns
                              ? 'bg-red-50 border border-red-300'
                              : 'border border-transparent'
                          }`}
                        >
                          <span className="font-bold text-gray-500 w-4 shrink-0">{label}</span>
                          <span>{q[key] as string}</span>
                          {isCorrectAns && <span className="ml-auto text-green-600 text-xs font-semibold">Correct</span>}
                          {isUserAns && !isCorrectAns && <span className="ml-auto text-red-500 text-xs font-semibold">Your answer</span>}
                        </div>
                      )
                    })}
                  </div>

                  <ExplanationPanel
                    explanation={q.explanation}
                    reference={q.reference}
                    isCorrect={isCorrect}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex gap-3 pt-2">
        <Link to="/" className="flex-1">
          <Button variant="secondary" className="w-full">Dashboard</Button>
        </Link>
        <Link to={session.mode === 'exam' ? '/exam' : '/practice'} className="flex-1">
          <Button className="w-full">Try Again</Button>
        </Link>
      </div>
    </div>
  )
}
