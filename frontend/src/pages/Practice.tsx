import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTopics, getQuestion } from '../api/questions'
import { createSession, submitAnswer, completeSession } from '../api/sessions'
import { useExamStore } from '../store/examStore'
import type { TopicCount, Question, AnswerOut } from '../types'
import QuestionCard from '../components/questions/QuestionCard'
import ProgressBar from '../components/exam/ProgressBar'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'

type Phase = 'setup' | 'question'

export default function Practice() {
  const navigate = useNavigate()
  const { startSession, recordAnswer, advance, reset, sessionId, questions, currentIndex } =
    useExamStore()

  const [phase, setPhase] = useState<Phase>('setup')
  const [topics, setTopics] = useState<TopicCount[]>([])
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [answerResult, setAnswerResult] = useState<AnswerOut | null>(null)
  const [questionStart, setQuestionStart] = useState<number>(Date.now())

  useEffect(() => {
    reset()
    getTopics().then(setTopics)
  }, [reset])

  const loadQuestion = useCallback(
    async (index: number) => {
      if (index >= questions.length) return
      setCurrentQuestion(questions[index])
      setAnswerResult(null)
      setQuestionStart(Date.now())
    },
    [questions]
  )

  useEffect(() => {
    if (phase === 'question') loadQuestion(currentIndex)
  }, [currentIndex, phase, loadQuestion])

  const handleStart = async () => {
    setLoading(true)
    try {
      const sess = await createSession({
        mode: 'practice',
        topic_filter: selectedTopics.length ? selectedTopics : undefined,
        question_count: 10,
      })
      const qs: Question[] = await Promise.all(sess.question_ids.map((id) => getQuestion(id)))
      startSession(sess.session_id, qs, 'practice')
      setPhase('question')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswer = async (ans: string) => {
    if (answerResult || !sessionId || !currentQuestion) return
    const timeSpent = Math.round((Date.now() - questionStart) / 1000)
    const result = await submitAnswer(sessionId, {
      question_id: currentQuestion.id,
      selected_ans: ans,
      time_spent_sec: timeSpent,
    })
    setAnswerResult(result)
    recordAnswer(currentQuestion.id, ans)
  }

  const handleNext = async () => {
    const isLast = currentIndex + 1 >= questions.length
    if (isLast) {
      if (!sessionId) return
      try {
        await completeSession(sessionId)
      } catch {
        // already completed
      }
      navigate(`/results/${sessionId}`)
      return
    }
    advance()
  }

  const handleEndEarly = async () => {
    if (!sessionId) return
    try {
      await completeSession(sessionId)
    } catch {
      // may already be completed
    }
    navigate(`/results/${sessionId}`)
  }

  const toggleTopic = (t: string) =>
    setSelectedTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  if (phase === 'setup') {
    return (
      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Practice Mode</h1>
        <p className="text-sm text-gray-500 mb-6">
          Answer one question at a time. Results and explanations appear after completing the session.
        </p>

        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="font-medium text-gray-800 mb-3">Filter by topic <span className="text-gray-400 font-normal">(optional)</span></h2>
          <div className="flex flex-wrap gap-2">
            {topics.map((t) => (
              <button
                key={t.topic}
                onClick={() => toggleTopic(t.topic)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                  selectedTopics.includes(t.topic)
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {t.topic} <span className="opacity-60">({t.count})</span>
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleStart} disabled={loading} size="lg" className="w-full">
          {loading ? 'Loading questions...' : 'Start Practice Session'}
        </Button>
      </div>
    )
  }

  if (!currentQuestion) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size={32} />
      </div>
    )
  }

  const isLast = currentIndex + 1 >= questions.length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <ProgressBar current={currentIndex + 1} total={questions.length} />
        <Button variant="ghost" size="sm" onClick={handleEndEarly} className="shrink-0">
          End Early
        </Button>
      </div>

      <QuestionCard
        question={currentQuestion}
        selectedAnswer={answerResult ? (answerResult.selected_ans ?? null) : null}
        onSelect={handleAnswer}
        disabled={answerResult !== null}
      />

      {answerResult !== null && (
        <div className="space-y-3">
          <div
            className={`p-3 rounded-lg text-sm font-medium ${
              answerResult.is_correct
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {answerResult.is_correct ? 'Correct!' : 'Incorrect — see full explanation in Results'}
          </div>
          <Button onClick={handleNext} className="w-full">
            {isLast ? 'View Results & Explanations' : 'Next Question'}
          </Button>
        </div>
      )}
    </div>
  )
}
