from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_
from sqlalchemy.orm import selectinload
from typing import Optional
import uuid

from app.database import get_db
from app.models.user import User, UserRole
from app.models.fiche import Fiche, FicheHistory
from app.models.campaign import Campaign
from app.schemas.fiche import FicheCreate, FicheUpdate, FicheOut, DuplicateCheck
from app.core.deps import get_current_user

router = APIRouter(prefix="/fiches", tags=["Fiches"])


def _fiche_to_out(fiche: Fiche, conseiller_name: str = "", campaign_name: str = "") -> FicheOut:
    out = FicheOut.model_validate(fiche)
    out.conseiller_name = conseiller_name
    out.campaign_name = campaign_name
    return out


async def _enrich(fiche: Fiche, db: AsyncSession) -> FicheOut:
    conseiller_name = ""
    campaign_name = ""
    if fiche.user_id:
        u = await db.get(User, fiche.user_id)
        if u:
            conseiller_name = u.name
    if fiche.campaign_id:
        c = await db.get(Campaign, fiche.campaign_id)
        if c:
            campaign_name = c.name
    return _fiche_to_out(fiche, conseiller_name, campaign_name)


@router.get("", response_model=dict)
async def list_fiches(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    search: Optional[str] = Query(None),
    pays: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    campaign_id: Optional[str] = Query(None),
    annee_academique: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Conseillers ne voient que leurs fiches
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
    if search:
        q = f"%{search}%"
        conditions.append(
            or_(
                Fiche.nom.ilike(q),
                Fiche.prenom.ilike(q),
                Fiche.etablissement.ilike(q),
                Fiche.ville.ilike(q),
                Fiche.telephone.ilike(q),
            )
        )

    base_q = select(Fiche)
    if conditions:
        base_q = base_q.where(and_(*conditions))

    total = await db.scalar(select(func.count()).select_from(base_q.subquery()))
    result = await db.execute(
        base_q.order_by(Fiche.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    fiches = result.scalars().all()

    items = []
    for f in fiches:
        items.append(await _enrich(f, db))

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, -(-total // page_size)),  # ceil division
    }


@router.post("", response_model=FicheOut, status_code=status.HTTP_201_CREATED)
async def create_fiche(
    body: FicheCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fiche = Fiche(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        **body.model_dump(exclude={"local_id"}),
        local_id=body.local_id,
    )
    fiche.compute_scores()
    db.add(fiche)

    history = FicheHistory(
        id=str(uuid.uuid4()),
        fiche_id=fiche.id,
        user_id=current_user.id,
        action="CREATE",
        snapshot=body.model_dump(),
    )
    db.add(history)
    await db.flush()
    return await _enrich(fiche, db)


@router.get("/{fiche_id}", response_model=FicheOut)
async def get_fiche(
    fiche_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fiche = await db.get(Fiche, fiche_id)
    if not fiche:
        raise HTTPException(status_code=404, detail="Fiche introuvable")
    if current_user.role == UserRole.CONSEILLER and fiche.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès refusé")
    return await _enrich(fiche, db)


@router.put("/{fiche_id}", response_model=FicheOut)
async def update_fiche(
    fiche_id: str,
    body: FicheUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fiche = await db.get(Fiche, fiche_id)
    if not fiche:
        raise HTTPException(status_code=404, detail="Fiche introuvable")
    if current_user.role == UserRole.CONSEILLER and fiche.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès refusé")

    changed = {}
    for field, value in body.model_dump(exclude_none=True).items():
        if getattr(fiche, field) != value:
            changed[field] = {"before": getattr(fiche, field), "after": value}
            setattr(fiche, field, value)

    if changed:
        fiche.compute_scores()
        history = FicheHistory(
            id=str(uuid.uuid4()),
            fiche_id=fiche.id,
            user_id=current_user.id,
            action="UPDATE",
            changed_fields=changed,
        )
        db.add(history)

    await db.flush()
    return await _enrich(fiche, db)


@router.delete("/{fiche_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_fiche(
    fiche_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fiche = await db.get(Fiche, fiche_id)
    if not fiche:
        raise HTTPException(status_code=404, detail="Fiche introuvable")
    if current_user.role == UserRole.CONSEILLER and fiche.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Accès refusé")

    history = FicheHistory(
        id=str(uuid.uuid4()),
        fiche_id=fiche.id,
        user_id=current_user.id,
        action="DELETE",
        snapshot={
            "nom": fiche.nom, "prenom": fiche.prenom,
            "pays": fiche.pays, "telephone": fiche.telephone,
        },
    )
    db.add(history)
    await db.delete(fiche)


@router.post("/check-duplicate", response_model=list[FicheOut])
async def check_duplicate(
    body: DuplicateCheck,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Détecte les doublons cross-conseillers."""
    conditions = [
        Fiche.nom.ilike(body.nom),
        Fiche.prenom.ilike(body.prenom),
    ]
    if body.etablissement:
        conditions.append(Fiche.etablissement.ilike(f"%{body.etablissement}%"))
    if body.exclude_id:
        conditions.append(Fiche.id != body.exclude_id)

    result = await db.execute(select(Fiche).where(and_(*conditions)).limit(5))
    fiches = result.scalars().all()
    return [await _enrich(f, db) for f in fiches]


@router.post("/sync", response_model=list[FicheOut])
async def sync_offline_fiches(
    fiches: list[FicheCreate],
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Synchronise les fiches créées offline."""
    created = []
    for body in fiches:
        # Vérifie si déjà synced via local_id
        if body.local_id:
            existing = await db.execute(
                select(Fiche).where(Fiche.local_id == body.local_id, Fiche.user_id == current_user.id)
            )
            if existing.scalar_one_or_none():
                continue

        fiche = Fiche(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            **body.model_dump(exclude={"local_id"}),
            local_id=body.local_id,
            synced=True,
        )
        fiche.compute_scores()
        db.add(fiche)
        await db.flush()
        created.append(await _enrich(fiche, db))

    return created
