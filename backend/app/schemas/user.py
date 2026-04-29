from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: UserRole = UserRole.CONSEILLER
    pays_mission: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    pays_mission: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: UserRole
    pays_mission: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserStats(BaseModel):
    user: UserOut
    total_fiches: int
    fiches_today: int
    fiches_this_week: int
    fiches_this_month: int
    avg_quality_score: float
    avg_completeness_score: float
    fiches_by_pays: dict[str, int]
