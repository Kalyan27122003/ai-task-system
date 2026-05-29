from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.core.security import require_admin
from app.models.user import User, Task, Document, TaskStatus, SearchLog
from app.schemas.schemas import AnalyticsResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/", response_model=AnalyticsResponse)
def get_analytics(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: system-wide analytics."""

    total_tasks = db.query(Task).count()
    completed_tasks = db.query(Task).filter(Task.status == TaskStatus.completed).count()
    pending_tasks = db.query(Task).filter(Task.status == TaskStatus.pending).count()
    total_documents = db.query(Document).count()
    total_users = db.query(User).count()

    # Most searched queries (top 10 by frequency)
    top_queries_raw = (
        db.query(SearchLog.query, func.count(SearchLog.query).label("count"))
        .group_by(SearchLog.query)
        .order_by(func.count(SearchLog.query).desc())
        .limit(10)
        .all()
    )
    top_queries = [{"query": q, "count": c} for q, c in top_queries_raw]

    return AnalyticsResponse(
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        pending_tasks=pending_tasks,
        total_documents=total_documents,
        total_users=total_users,
        top_queries=top_queries,
    )
