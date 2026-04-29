from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from datetime import datetime, timezone, timedelta

from app.database import get_db
from app.models.user import User, UserRole
from app.models.fiche import Fiche
from app.schemas.user import UserCreate, UserUpdate, UserOut, UserStats
from app.core.deps import get_current_user, require_role
from app.core.security import hash_password
import uuid

router = APIRouter(prefix="/users", tags=["Users"])

AdminOnly = Depends(require_role(UserRole.ADMIN))
SupervisorOrAdmin = Depends(require_role(UserRole.ADMIN, UserRole.SUPERVISEUR))


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("", response_model=list[UserOut])
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPERVISEUR)),
):
    result = await db.execute(select(User).order_by(User.name))
    return result.scalars().all()


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    body: UserCreate,
    db: AsyncSession = Depends(get_db),
    _: User = AdminOnly,
):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email déjà utilisé")

    user = User(
        id=str(uuid.uuid4()),
        email=body.email,
        name=body.name,
        password_hash=hash_password(body.password),
        role=body.role,
        pays_mission=body.pays_mission,
    )
    db.add(user)
    await db.flush()
    return user


@router.put("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: str,
    body: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Conseiller peut se modifier lui-même, Admin peut tout modifier
    if current_user.role == UserRole.CONSEILLER and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Accès refusé")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")

    for field, value in body.model_dump(exclude_none=True).items():
        if field == "password":
            setattr(user, "password_hash", hash_password(value))
        else:
            setattr(user, field, value)

    await db.flush()
    return user


@router.get("/{user_id}/stats", response_model=UserStats)
async def get_user_stats(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.CONSEILLER and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Accès refusé")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")

    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0)
    week_start = now - timedelta(days=now.weekday())
    month_start = now.replace(day=1, hour=0, minute=0, second=0)

    total = await db.scalar(select(func.count()).where(Fiche.user_id == user_id))
    today = await db.scalar(select(func.count()).where(and_(Fiche.user_id == user_id, Fiche.created_at >= today_start)))
    week = await db.scalar(select(func.count()).where(and_(Fiche.user_id == user_id, Fiche.created_at >= week_start)))
    month = await db.scalar(select(func.count()).where(and_(Fiche.user_id == user_id, Fiche.created_at >= month_start)))

    avg_quality = await db.scalar(select(func.avg(Fiche.quality_score)).where(Fiche.user_id == user_id)) or 0.0
    avg_completeness = await db.scalar(select(func.avg(Fiche.completeness_score)).where(Fiche.user_id == user_id)) or 0.0

    pays_result = await db.execute(
        select(Fiche.pays, func.count().label("cnt"))
        .where(Fiche.user_id == user_id)
        .group_by(Fiche.pays)
    )
    fiches_by_pays = {row.pays or "Non renseigné": row.cnt for row in pays_result}

    return UserStats(
        user=UserOut.model_validate(user),
        total_fiches=total or 0,
        fiches_today=today or 0,
        fiches_this_week=week or 0,
        fiches_this_month=month or 0,
        avg_quality_score=round(avg_quality, 1),
        avg_completeness_score=round(avg_completeness, 1),
        fiches_by_pays=fiches_by_pays,
    )
