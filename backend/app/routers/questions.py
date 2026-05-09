import random
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.dependencies import get_current_user, get_db
from app.models.question import Question
from app.models.user import User
from app.schemas.question import QuestionOut, TopicCount

router = APIRouter()


@router.get("/topics", response_model=list[TopicCount])
def get_topics(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    from sqlalchemy import func
    rows = db.query(Question.topic, func.count(Question.id)).group_by(Question.topic).all()
    return [TopicCount(topic=r[0], count=r[1]) for r in rows]


@router.get("/", response_model=list[QuestionOut])
def list_questions(
    topic: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    random_order: bool = Query(False, alias="random"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Question)
    if topic:
        q = q.filter(Question.topic == topic)
    if difficulty:
        q = q.filter(Question.difficulty == difficulty)
    questions = q.all()
    if random_order:
        random.shuffle(questions)
    return questions[:limit]


@router.get("/{question_id}", response_model=QuestionOut)
def get_question(
    question_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    question = db.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question
