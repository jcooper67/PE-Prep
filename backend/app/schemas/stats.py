from datetime import datetime
from pydantic import BaseModel


class OverviewStats(BaseModel):
    total_sessions: int
    avg_score: float
    total_answered: int
    total_correct: int


class TopicStat(BaseModel):
    topic: str
    total_answered: int
    total_correct: int
    accuracy: float


class HistoryPoint(BaseModel):
    session_id: int
    mode: str
    score: float
    completed_at: datetime
    question_count: int
