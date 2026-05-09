export interface User {
  id: number
  email: string
  username: string
  created_at: string
  is_active: boolean
}

export interface TokenOut {
  access_token: string
  token_type: string
  user: User
}

export interface Question {
  id: number
  topic: string
  subtopic: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  stem: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  image_path: string | null
  reference: string | null
}

export interface QuestionWithAnswer extends Question {
  correct_ans: string
  explanation: string
}

export interface TopicCount {
  topic: string
  count: number
}

export interface SessionStart {
  session_id: number
  mode: 'practice' | 'exam'
  question_ids: number[]
  time_limit: number | null
}

export interface SessionOut {
  id: number
  user_id: number
  mode: 'practice' | 'exam'
  status: 'in_progress' | 'completed' | 'abandoned'
  topic_filter: string | null
  question_ids: string
  started_at: string
  completed_at: string | null
  time_limit: number | null
  score: number | null
}

export interface AnswerOut {
  id: number
  session_id: number
  question_id: number
  selected_ans: string | null
  is_correct: boolean
  time_spent_sec: number | null
  answered_at: string
}

export interface SessionResult {
  session: SessionOut
  answers: AnswerOut[]
  questions: QuestionWithAnswer[]
  score: number
  total: number
  correct: number
}

export interface OverviewStats {
  total_sessions: number
  avg_score: number
  total_answered: number
  total_correct: number
}

export interface TopicStat {
  topic: string
  total_answered: number
  total_correct: number
  accuracy: number
}

export interface HistoryPoint {
  session_id: number
  mode: string
  score: number
  completed_at: string
  question_count: number
}
