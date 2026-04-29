from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date


class CampaignCreate(BaseModel):
    name: str
    academic_year: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    description: Optional[str] = None


class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    academic_year: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None


class CampaignOut(BaseModel):
    id: str
    name: str
    academic_year: str
    start_date: Optional[date]
    end_date: Optional[date]
    is_active: bool
    description: Optional[str]
    created_at: datetime
    total_fiches: int = 0

    model_config = {"from_attributes": True}
