from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.schemas.question import QuestionWithAnswer


class SessionCreate(BaseModel):
    mode: str  # practice | exam
    topic_filter: Optional[list[str]] = None
    time_limit: Optional[int] = None  # seconds; None for practice
    question_count: int = 10


class AnswerSubmit(BaseModel):
    question_id: int
    selected_ans: Optional[str] = None  # None = skipped
    time_spent_sec: Optional[int] = None


class AnswerOut(BaseModel):
    id: int
    session_id: int
    question_id: int
    selected_ans: Optional[str]
    is_correct: bool
    time_spent_sec: Optional[int]
    answered_at: datetime

    model_config = {"from_attributes": True}


class SessionOut(BaseModel):
    id: int
    user_id: int
    mode: str
    status: str
    topic_filter: Optional[str]
    question_ids: str  # JSON string
    started_at: datetime
    completed_at: Optional[datetime]
    time_limit: Optional[int]
    score: Optional[float]

    model_config = {"from_attributes": True}


class SessionStart(BaseModel):
    session_id: int
    mode: str
    question_ids: list[int]
    time_limit: Optional[int]


class SessionResult(BaseModel):
    session: SessionOut
    answers: list[AnswerOut]
    questions: list[QuestionWithAnswer]
    score: float
    total: int
    correct: int
