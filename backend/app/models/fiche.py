import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey, Text, JSON, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Fiche(Base):
    __tablename__ = "fiches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # Clés étrangères
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    campaign_id: Mapped[str] = mapped_column(String(36), ForeignKey("campaigns.id"), nullable=True, index=True)

    # Données élève
    nom: Mapped[str] = mapped_column(String(255), nullable=False)
    prenom: Mapped[str] = mapped_column(String(255), nullable=False)
    classe: Mapped[str] = mapped_column(String(100), nullable=True)     # ex: "Terminale", "1ère"
    specialite_bac: Mapped[str] = mapped_column(String(100), nullable=True)  # Scientifique, Littéraire...
    etablissement: Mapped[str] = mapped_column(String(255), nullable=True)
    pays: Mapped[str] = mapped_column(String(100), nullable=True, index=True)
    ville: Mapped[str] = mapped_column(String(100), nullable=True)
    telephone: Mapped[str] = mapped_column(String(30), nullable=True)
    telephone_parent: Mapped[str] = mapped_column(String(30), nullable=True)
    commentaires: Mapped[str] = mapped_column(Text, nullable=True)
    annee_academique: Mapped[str] = mapped_column(String(20), nullable=True)

    # Scoring automatique
    quality_score: Mapped[float] = mapped_column(Float, default=0.0)         # 0-100
    completeness_score: Mapped[float] = mapped_column(Float, default=0.0)    # 0-100

    # Offline sync
    local_id: Mapped[str] = mapped_column(String(100), nullable=True)  # ID client avant sync
    synced: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relations
    conseiller: Mapped["User"] = relationship("User", back_populates="fiches")
    campaign: Mapped["Campaign"] = relationship("Campaign", back_populates="fiches")
    history: Mapped[list["FicheHistory"]] = relationship("FicheHistory", back_populates="fiche", cascade="all, delete-orphan")

    def compute_scores(self) -> None:
        """Calcule quality_score et completeness_score."""
        required = ["nom", "prenom", "classe", "specialite_bac", "etablissement", "pays", "ville", "telephone"]
        optional = ["telephone_parent", "commentaires", "annee_academique"]

        filled_req = sum(1 for f in required if getattr(self, f))
        filled_opt = sum(1 for f in optional if getattr(self, f))

        self.completeness_score = round((filled_req / len(required)) * 100, 1)

        # Quality: complétion + téléphone valide + pas de doublon
        quality = self.completeness_score
        if self.telephone and len(self.telephone.replace(" ", "")) >= 8:
            quality = min(quality + 5, 100)
        if filled_opt >= 2:
            quality = min(quality + 5, 100)
        self.quality_score = round(quality, 1)


class FicheHistory(Base):
    __tablename__ = "fiche_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    fiche_id: Mapped[str] = mapped_column(String(36), ForeignKey("fiches.id"), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    action: Mapped[str] = mapped_column(String(20), nullable=False)   # CREATE | UPDATE | DELETE
    changed_fields: Mapped[dict] = mapped_column(JSON, nullable=True)
    snapshot: Mapped[dict] = mapped_column(JSON, nullable=True)       # état complet avant changement
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    fiche: Mapped["Fiche"] = relationship("Fiche", back_populates="history")
