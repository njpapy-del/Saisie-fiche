from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime
import re


class FicheCreate(BaseModel):
    nom: str
    prenom: str
    classe: Optional[str] = None
    specialite_bac: Optional[str] = None
    etablissement: Optional[str] = None
    pays: Optional[str] = None
    ville: Optional[str] = None
    telephone: Optional[str] = None
    telephone_parent: Optional[str] = None
    commentaires: Optional[str] = None
    annee_academique: Optional[str] = None
    campaign_id: Optional[str] = None
    local_id: Optional[str] = None

    @field_validator("telephone", "telephone_parent", mode="before")
    @classmethod
    def normalize_phone(cls, v):
        if not v:
            return v
        # Supprime espaces, tirets, points excessifs
        return re.sub(r"[\s\-\.]", "", str(v)).strip()

    @field_validator("nom", "prenom", mode="before")
    @classmethod
    def capitalize_name(cls, v):
        if not v:
            return v
        return str(v).strip().title()


class FicheUpdate(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    classe: Optional[str] = None
    specialite_bac: Optional[str] = None
    etablissement: Optional[str] = None
    pays: Optional[str] = None
    ville: Optional[str] = None
    telephone: Optional[str] = None
    telephone_parent: Optional[str] = None
    commentaires: Optional[str] = None
    annee_academique: Optional[str] = None
    campaign_id: Optional[str] = None

    @field_validator("telephone", "telephone_parent", mode="before")
    @classmethod
    def normalize_phone(cls, v):
        if not v:
            return v
        return re.sub(r"[\s\-\.]", "", str(v)).strip()


class FicheOut(BaseModel):
    id: str
    user_id: str
    campaign_id: Optional[str]
    nom: str
    prenom: str
    classe: Optional[str]
    specialite_bac: Optional[str]
    etablissement: Optional[str]
    pays: Optional[str]
    ville: Optional[str]
    telephone: Optional[str]
    telephone_parent: Optional[str]
    commentaires: Optional[str]
    annee_academique: Optional[str]
    quality_score: float
    completeness_score: float
    local_id: Optional[str]
    synced: bool
    created_at: datetime
    updated_at: datetime
    conseiller_name: Optional[str] = None
    campaign_name: Optional[str] = None

    model_config = {"from_attributes": True}


class FicheFilter(BaseModel):
    user_id: Optional[str] = None
    pays: Optional[str] = None
    campaign_id: Optional[str] = None
    annee_academique: Optional[str] = None
    search: Optional[str] = None
    page: int = 1
    page_size: int = 50


class DuplicateCheck(BaseModel):
    nom: str
    prenom: str
    etablissement: Optional[str] = None
    pays: Optional[str] = None
    exclude_id: Optional[str] = None
