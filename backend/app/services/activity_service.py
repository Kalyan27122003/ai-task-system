from sqlalchemy.orm import Session
from app.models.user import ActivityLog


def log_activity(db: Session, user_id: int, action: str, detail: str = None):
    """
    Log a user action. Call this after every significant action.
    Actions: login, task_update, document_upload, search, task_create
    """
    entry = ActivityLog(user_id=user_id, action=action, detail=detail)
    db.add(entry)
    db.commit()
