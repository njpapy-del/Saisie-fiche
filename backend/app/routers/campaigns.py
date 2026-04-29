from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from app.database import get_db
from app.models.user import User, UserRole
from app.models.campaign import Campaign
from app.models.fiche import Fiche
from app.schemas.campaign import CampaignCreate, CampaignUpdate, CampaignOut
from app.core.deps import get_current_user, require_role

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])


@router.get("", response_model=list[CampaignOut])
async def list_campaigns(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Campaign).order_by(Campaign.academic_year.desc()))
    campaigns = result.scalars().all()

    out = []
    for c in campaigns:
        count = await db.scalar(select(func.count()).where(Fiche.campaign_id == c.id)) or 0
        co = CampaignOut.model_validate(c)
        co.total_fiches = count
        out.append(co)
    return out


@router.post("", response_model=CampaignOut, status_code=status.HTTP_201_CREATED)
async def create_campaign(
    body: CampaignCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPERVISEUR)),
):
    campaign = Campaign(id=str(uuid.uuid4()), **body.model_dump())
    db.add(campaign)
    await db.flush()
    co = CampaignOut.model_validate(campaign)
    co.total_fiches = 0
    return co


@router.put("/{campaign_id}", response_model=CampaignOut)
async def update_campaign(
    campaign_id: str,
    body: CampaignUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPERVISEUR)),
):
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campagne introuvable")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(campaign, field, value)
    await db.flush()

    count = await db.scalar(select(func.count()).where(Fiche.campaign_id == campaign_id)) or 0
    co = CampaignOut.model_validate(campaign)
    co.total_fiches = count
    return co


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_campaign(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.ADMIN)),
):
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campagne introuvable")
    await db.delete(campaign)
