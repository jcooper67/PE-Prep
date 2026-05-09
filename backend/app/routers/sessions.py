import json
import random
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.dependencies import get_current_user, get_db
from app.models.answer import Answer
from app.models.question import Question
from app.models.session import ExamSession
from app.models.user import User
from app.schemas.question import QuestionWithAnswer
from app.schemas.session import (
    AnswerOut,
    AnswerSubmit,
    SessionCreate,
    SessionOut,
    SessionResult,
    SessionStart,
)
from app.services.stats_service import update_topic_performance

router = APIRouter()


@router.post("/", response_model=SessionStart, status_code=201)
def create_session(
    body: SessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Question)
    if body.topic_filter:
        q = q.filter(Question.topic.in_(body.topic_filter))
    all_questions = q.all()

    if not all_questions:
        raise HTTPException(status_code=404, detail="No questions found for the given filters")

    selected = random.sample(all_questions, min(body.question_count, len(all_questions)))
    question_ids = [q.id for q in selected]

    session = ExamSession(
        user_id=current_user.id,
        mode=body.mode,
        status="in_progress",
        topic_filter=json.dumps(body.topic_filter) if body.topic_filter else None,
        question_ids=json.dumps(question_ids),
        time_limit=body.time_limit,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return SessionStart(
        session_id=session.id,
        mode=session.mode,
        question_ids=question_ids,
        time_limit=session.time_limit,
    )


@router.get("/", response_model=list[SessionOut])
def list_sessions(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(ExamSession)
        .filter(ExamSession.user_id == current_user.id)
        .order_by(ExamSession.started_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/{session_id}", response_model=SessionOut)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(ExamSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.post("/{session_id}/answers", response_model=AnswerOut, status_code=201)
def submit_answer(
    session_id: int,
    body: AnswerSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(ExamSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status != "in_progress":
        raise HTTPException(status_code=400, detail="Session is not in progress")

    valid_ids = json.loads(session.question_ids)
    if body.question_id not in valid_ids:
        raise HTTPException(status_code=400, detail="Question not part of this session")

    existing = (
        db.query(Answer)
        .filter(Answer.session_id == session_id, Answer.question_id == body.question_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Already answered this question")

    question = db.get(Question, body.question_id)
    is_correct = body.selected_ans is not None and body.selected_ans == question.correct_ans

    answer = Answer(
        session_id=session_id,
        question_id=body.question_id,
        selected_ans=body.selected_ans,
        is_correct=is_correct,
        time_spent_sec=body.time_spent_sec,
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)
    return answer


@router.post("/{session_id}/complete", response_model=SessionResult)
def complete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(ExamSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status != "in_progress":
        raise HTTPException(status_code=400, detail="Session already completed")

    answers = db.query(Answer).filter(Answer.session_id == session_id).all()
    total = len(json.loads(session.question_ids))
    correct = sum(1 for a in answers if a.is_correct)
    score = (correct / total * 100) if total > 0 else 0.0

    session.status = "completed"
    session.completed_at = datetime.now(timezone.utc)
    session.score = score
    db.commit()

    update_topic_performance(db, current_user.id, session)

    question_ids = json.loads(session.question_ids)
    questions = [db.get(Question, qid) for qid in question_ids if db.get(Question, qid)]

    return SessionResult(
        session=SessionOut.model_validate(session),
        answers=[AnswerOut.model_validate(a) for a in answers],
        questions=[QuestionWithAnswer.model_validate(q) for q in questions],
        score=score,
        total=total,
        correct=correct,
    )


@router.get("/{session_id}/results", response_model=SessionResult)
def get_results(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(ExamSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status != "completed":
        raise HTTPException(status_code=400, detail="Session not yet completed")

    answers = db.query(Answer).filter(Answer.session_id == session_id).all()
    question_ids = json.loads(session.question_ids)
    questions = [db.get(Question, qid) for qid in question_ids if db.get(Question, qid)]
    total = len(question_ids)
    correct = sum(1 for a in answers if a.is_correct)

    return SessionResult(
        session=SessionOut.model_validate(session),
        answers=[AnswerOut.model_validate(a) for a in answers],
        questions=[QuestionWithAnswer.model_validate(q) for q in questions],
        score=session.score or 0.0,
        total=total,
        correct=correct,
    )
