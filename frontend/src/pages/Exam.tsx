import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTopics, getQuestion } from '../api/questions'
import { createSession, submitAnswer, completeSession } from '../api/sessions'
import { useExamStore } from '../store/examStore'
import type { TopicCount, Question } from '../types'
import QuestionCard from '../components/questions/QuestionCard'
import Timer from '../components/exam/Timer'
import ProgressBar from '../components/exam/ProgressBar'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'

type Phase = 'setup' | 'exam' | 'submitting'

export default function Exam() {
  const navigate = useNavigate()
  const { startSession, recordAnswer, advance, reset, sessionId, questions, currentIndex, answers } =
    useExamStore()

  const [phase, setPhase] = useState<Phase>('setup')
  const [topics, setTopics] = useState<TopicCount[]>([])
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [questionCount, setQuestionCount] = useState(10)
  const [timeLimitMin, setTimeLimitMin] = useState(60)
  const [loading, setLoading] = useState(false)

  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [selectedAns, setSelectedAns] = useState<string | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const questionStartRef = useRef<number>(Date.now())

  useEffect(() => {
    reset()
    getTopics().then(setTopics)
  }, [reset])

  const loadQuestion = useCallback(
    (index: number) => {
      if (index >= questions.length) return
      setCurrentQuestion(questions[index])
      setSelectedAns(answers[questions[index].id] ?? null)
      questionStartRef.current = Date.now()
    },
    [questions, answers]
  )

  useEffect(() => {
    if (phase === 'exam') loadQuestion(currentIndex)
  }, [currentIndex, phase, loadQuestion])

  const handleStart = async () => {
    setLoading(true)
    try {
      const sess = await createSession({
        mode: 'exam',
        topic_filter: selectedTopics.length ? selectedTopics : undefined,
        question_count: questionCount,
        time_limit: timeLimitMin * 60,
      })
      const qs: Question[] = await Promise.all(sess.question_ids.map((id) => getQuestion(id)))
      startSession(sess.session_id, qs, 'exam', timeLimitMin * 60)
      setPhase('exam')
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = async (ans: string) => {
    if (!sessionId || !currentQuestion) return
    setSelectedAns(ans)
    recordAnswer(currentQuestion.id, ans)
    const timeSpent = Math.round((Date.now() - questionStartRef.current) / 1000)

    // fire-and-forget; errors are swallowed as the answer may already exist
    submitAnswer(sessionId, {
      question_id: currentQuestion.id,
      selected_ans: ans,
      time_spent_sec: timeSpent,
    }).catch(() => null)
  }

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) advance()
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      useExamStore.setState((s) => ({ currentIndex: s.currentIndex - 1 }))
    }
  }

  const handleSubmitExam = async () => {
    if (!sessionId) return
    setPhase('submitting')
    try {
      await completeSession(sessionId)
      navigate(`/results/${sessionId}`)
    } catch {
      navigate(`/results/${sessionId}`)
    }
  }

  const handleTimeExpire = () => setShowConfirm(true)

  const toggleTopic = (t: string) =>
    setSelectedTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  if (phase === 'setup') {
    return (
      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Timed Exam Mode</h1>
        <p className="text-sm text-gray-500 mb-6">
          Simulate real PE exam conditions. Feedback is deferred until you submit.
        </p>

        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-5 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Questions: <span className="text-blue-600 font-bold">{questionCount}</span>
            </label>
            <input
              type="range"
              min={3}
              max={40}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Time limit: <span className="text-blue-600 font-bold">{timeLimitMin} min</span>
            </label>
            <input
              type="range"
              min={10}
              max={360}
              step={10}
              value={timeLimitMin}
              onChange={(e) => setTimeLimitMin(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              Filter by topic <span className="text-gray-400 font-normal">(optional)</span>
            </p>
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
                  {t.topic}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button onClick={handleStart} disabled={loading} size="lg" className="w-full">
          {loading ? 'Loading questions...' : 'Start Exam'}
        </Button>
      </div>
    )
  }

  if (phase === 'submitting' || !currentQuestion) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-3">
        <LoadingSpinner size={32} />
        <p className="text-sm text-gray-500">Grading your exam...</p>
      </div>
    )
  }

  const answeredCount = Object.keys(answers).length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <ProgressBar current={currentIndex + 1} total={questions.length} />
        <div className="flex items-center gap-3 shrink-0">
          {sessionId && (
            <Timer
              totalSeconds={timeLimitMin * 60}
              onExpire={handleTimeExpire}
            />
          )}
          <Button variant="secondary" size="sm" onClick={() => setShowConfirm(true)}>
            Submit
          </Button>
        </div>
      </div>

      <div className="text-xs text-gray-400 text-right">
        {answeredCount} / {questions.length} answered
      </div>

      <QuestionCard
        question={currentQuestion}
        selectedAnswer={selectedAns}
        onSelect={handleSelect}
      />

      <div className="flex gap-3">
        <Button
          variant="ghost"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="flex-1"
        >
          Previous
        </Button>
        <Button
          onClick={handleNext}
          disabled={currentIndex + 1 >= questions.length}
          className="flex-1"
        >
          Next
        </Button>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Submit Exam?</h2>
            <p className="text-sm text-gray-600 mb-4">
              You have answered {answeredCount} of {questions.length} questions.
              {answeredCount < questions.length && (
                <span className="text-amber-600">
                  {' '}{questions.length - answeredCount} question(s) unanswered will be marked incorrect.
                </span>
              )}
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowConfirm(false)} className="flex-1">
                Keep Going
              </Button>
              <Button onClick={handleSubmitExam} className="flex-1">
                Submit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
