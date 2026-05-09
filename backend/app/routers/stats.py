from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.dependencies import get_current_user, get_db
from app.models.answer import TopicPerformance
from app.models.session import ExamSession
from app.models.user import User
from app.schemas.stats import HistoryPoint, OverviewStats, TopicStat

router = APIRouter()


@router.get("/overview", response_model=OverviewStats)
def overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = (
        db.query(ExamSession)
        .filter(ExamSession.user_id == current_user.id, ExamSession.status == "completed")
        .all()
    )
    total_sessions = len(sessions)
    scores = [s.score for s in sessions if s.score is not None]
    avg_score = sum(scores) / len(scores) if scores else 0.0

    perfs = db.query(TopicPerformance).filter(TopicPerformance.user_id == current_user.id).all()
    total_answered = sum(p.total_answered for p in perfs)
    total_correct = sum(p.total_correct for p in perfs)

    return OverviewStats(
        total_sessions=total_sessions,
        avg_score=avg_score,
        total_answered=total_answered,
        total_correct=total_correct,
    )


@router.get("/topics", response_model=list[TopicStat])
def topics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    perfs = db.query(TopicPerformance).filter(TopicPerformance.user_id == current_user.id).all()
    return [
        TopicStat(
            topic=p.topic,
            total_answered=p.total_answered,
            total_correct=p.total_correct,
            accuracy=(p.total_correct / p.total_answered * 100) if p.total_answered > 0 else 0.0,
        )
        for p in perfs
    ]


@router.get("/history", response_model=list[HistoryPoint])
def history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    import json

    sessions = (
        db.query(ExamSession)
        .filter(ExamSession.user_id == current_user.id, ExamSession.status == "completed")
        .order_by(ExamSession.completed_at.asc())
        .all()
    )
    return [
        HistoryPoint(
            session_id=s.id,
            mode=s.mode,
            score=s.score or 0.0,
            completed_at=s.completed_at,
            question_count=len(json.loads(s.question_ids)),
        )
        for s in sessions
        if s.completed_at is not None
    ]
