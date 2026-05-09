from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.answer import Answer, TopicPerformance
from app.models.question import Question
from app.models.session import ExamSession


def update_topic_performance(db: Session, user_id: int, session: ExamSession) -> None:
    answers = db.query(Answer).filter(Answer.session_id == session.id).all()

    topic_stats: dict[str, dict[str, int]] = {}
    for ans in answers:
        question = db.get(Question, ans.question_id)
        if question is None:
            continue
        topic = question.topic
        if topic not in topic_stats:
            topic_stats[topic] = {"answered": 0, "correct": 0}
        topic_stats[topic]["answered"] += 1
        if ans.is_correct:
            topic_stats[topic]["correct"] += 1

    now = datetime.now(timezone.utc)
    for topic, stats in topic_stats.items():
        perf = (
            db.query(TopicPerformance)
            .filter(TopicPerformance.user_id == user_id, TopicPerformance.topic == topic)
            .first()
        )
        if perf is None:
            perf = TopicPerformance(user_id=user_id, topic=topic)
            db.add(perf)
        perf.total_answered += stats["answered"]
        perf.total_correct += stats["correct"]
        perf.last_updated = now

    db.commit()
