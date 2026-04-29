from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.models.user import User, UserRole
from app.models.fiche import Fiche
from app.models.campaign import Campaign
from app.core.deps import get_current_user
from app.services.export_service import export_excel, export_csv

router = APIRouter(prefix="/export", tags=["Export"])


async def _build_rows(fiches, db: AsyncSession) -> list[dict]:
    rows = []
    user_cache: dict[str, str] = {}
    campaign_cache: dict[str, str] = {}

    for f in fiches:
        if f.user_id not in user_cache:
            u = await db.get(User, f.user_id)
            user_cache[f.user_id] = u.name if u else ""
        if f.campaign_id and f.campaign_id not in campaign_cache:
            c = await db.get(Campaign, f.campaign_id)
            campaign_cache[f.campaign_id] = c.name if c else ""

        rows.append({
            "id": f.id,
            "nom": f.nom,
            "prenom": f.prenom,
            "classe": f.classe or "",
            "specialite_bac": f.specialite_bac or "",
            "etablissement": f.etablissement or "",
            "pays": f.pays or "",
            "ville": f.ville or "",
            "telephone": f.telephone or "",
            "telephone_parent": f.telephone_parent or "",
            "commentaires": f.commentaires or "",
            "annee_academique": f.annee_academique or "",
            "conseiller_name": user_cache.get(f.user_id, ""),
            "campaign_name": campaign_cache.get(f.campaign_id or "", ""),
            "quality_score": f.quality_score,
            "completeness_score": f.completeness_score,
            "created_at": f.created_at.strftime("%Y-%m-%d %H:%M") if f.created_at else "",
        })
    return rows


@router.get("/excel")
async def export_excel_endpoint(
    pays: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    campaign_id: Optional[str] = Query(None),
    annee_academique: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.CONSEILLER:
        user_id = current_user.id

    conditions = []
    if user_id:
        conditions.append(Fiche.user_id == user_id)
    if pays:
        conditions.append(Fiche.pays == pays)
    if campaign_id:
        conditions.append(Fiche.campaign_id == campaign_id)
    if annee_academique:
        conditions.append(Fiche.annee_academique == annee_academique)

    q = select(Fiche).order_by(Fiche.created_at.desc())
    if conditions:
        q = q.where(and_(*conditions))

    result = await db.execute(q)
    fiches = result.scalars().all()
    rows = await _build_rows(fiches, db)

    data = export_excel(rows)
    filename = f"fiches_terrain_{datetime.now().strftime('%Y%m%d_%H%M')}.xlsx"
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/csv")
async def export_csv_endpoint(
    pays: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    campaign_id: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.CONSEILLER:
        user_id = current_user.id

    conditions = []
    if user_id:
        conditions.append(Fiche.user_id == user_id)
    if pays:
        conditions.append(Fiche.pays == pays)
    if campaign_id:
        conditions.append(Fiche.campaign_id == campaign_id)

    q = select(Fiche).order_by(Fiche.created_at.desc())
    if conditions:
        q = q.where(and_(*conditions))

    result = await db.execute(q)
    fiches = result.scalars().all()
    rows = await _build_rows(fiches, db)

    data = export_csv(rows)
    filename = f"fiches_terrain_{datetime.now().strftime('%Y%m%d_%H%M')}.csv"
    return Response(
        content=data,
        media_type="text/csv; charset=utf-8-sig",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
