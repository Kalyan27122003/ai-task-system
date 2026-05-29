from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import verify_password, create_access_token, hash_password, require_admin
from app.models.user import User, Role
from app.schemas.schemas import LoginRequest, TokenResponse, UserCreate, UserOut
from app.services.activity_service import log_activity

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    # token = create_access_token({"sub": user.id, "role": user.role.name})
    token = create_access_token({"sub": str(user.id), "role": user.role.name})
    log_activity(db, user.id, "login", f"User {user.username} logged in")

    return TokenResponse(
        access_token=token,
        role=user.role.name,
        user_id=user.id,
        username=user.username,
    )


@router.post("/register", response_model=UserOut, status_code=201)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Register a new user (role: 'user' or 'admin')."""
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    role = db.query(Role).filter(Role.name == payload.role).first()
    if not role:
        raise HTTPException(status_code=400, detail=f"Role '{payload.role}' does not exist")

    user = User(
        username=payload.username,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role_id=role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        role=user.role.name,
        is_active=user.is_active,
        created_at=user.created_at,
    )


@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: list all users."""
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        UserOut(id=u.id, username=u.username, email=u.email,
                role=u.role.name, is_active=u.is_active, created_at=u.created_at)
        for u in users
    ]
