from typing import Optional
from pydantic import BaseModel


class QuestionOut(BaseModel):
    id: int
    topic: str
    subtopic: Optional[str]
    difficulty: str
    stem: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    image_path: Optional[str]
    reference: Optional[str]

    model_config = {"from_attributes": True}


class QuestionWithAnswer(QuestionOut):
    correct_ans: str
    explanation: str


class TopicCount(BaseModel):
    topic: str
    count: int
