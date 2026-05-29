from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User, Task, TaskStatus
from app.schemas.schemas import TaskCreate, TaskUpdate, TaskOut
from app.services.activity_service import log_activity

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def _task_to_out(task: Task) -> TaskOut:
    return TaskOut(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        assigned_to=task.assigned_to,
        created_by=task.created_by,
        created_at=task.created_at,
        updated_at=task.updated_at,
        assigned_username=task.assigned_user.username if task.assigned_user else None,
    )


@router.get("/", response_model=List[TaskOut])
def list_tasks(
    status: Optional[TaskStatus] = Query(None, description="Filter by status: pending or completed"),
    assigned_to: Optional[int] = Query(None, description="Filter by assigned user ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List tasks with optional filters.
    - Admin: sees all tasks
    - User: sees only their assigned tasks
    """
    query = db.query(Task)

    if current_user.role.name != "admin":
        query = query.filter(Task.assigned_to == current_user.id)

    if status:
        query = query.filter(Task.status == status)
    if assigned_to:
        query = query.filter(Task.assigned_to == assigned_to)

    tasks = query.order_by(Task.created_at.desc()).all()
    return [_task_to_out(t) for t in tasks]


@router.post("/", response_model=TaskOut, status_code=201)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: create and optionally assign a task."""
    if payload.assigned_to:
        assignee = db.query(User).filter(User.id == payload.assigned_to).first()
        if not assignee:
            raise HTTPException(status_code=404, detail="Assigned user not found")

    task = Task(
        title=payload.title,
        description=payload.description,
        assigned_to=payload.assigned_to,
        created_by=admin.id,
        status=TaskStatus.pending,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    log_activity(db, admin.id, "task_create", f"Created task '{task.title}' (id={task.id})")
    return _task_to_out(task)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task_status(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Update task status.
    - User: can only update their own assigned tasks
    - Admin: can update any task
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if current_user.role.name != "admin" and task.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="You are not assigned to this task")

    old_status = task.status
    task.status = payload.status
    db.commit()
    db.refresh(task)

    log_activity(
        db, current_user.id, "task_update",
        f"Task {task_id} status: {old_status} → {payload.status}"
    )
    return _task_to_out(task)


@router.delete("/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: delete a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
