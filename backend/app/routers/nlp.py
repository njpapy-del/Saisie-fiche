import io
import asyncio

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.models.user import User
from app.core.deps import get_current_user
from app.services.nlp_service import parse_free_text, normalize_phone_with_country

router = APIRouter(prefix="/nlp", tags=["NLP"])


class ParseRequest(BaseModel):
    text: str


class NormalizePhoneRequest(BaseModel):
    phone: str
    country: Optional[str] = None


@router.post("/parse")
async def parse_text(
    body: ParseRequest,
    _: User = Depends(get_current_user),
):
    """Parse un texte libre (voix ou saisie) → champs fiche."""
    result = parse_free_text(body.text.strip())
    return result.to_dict()


@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    _: User = Depends(get_current_user),
):
    """Transcrit un fichier audio WAV → texte + champs NLP (fallback Firefox)."""
    try:
        import speech_recognition as sr

        data = await audio.read()

        def _do_transcribe():
            recognizer = sr.Recognizer()
            recognizer.pause_threshold = 0.8
            with sr.AudioFile(io.BytesIO(data)) as source:
                audio_data = recognizer.record(source)
            return recognizer.recognize_google(audio_data, language="fr-FR")

        text = await asyncio.to_thread(_do_transcribe)
        result = parse_free_text(text.strip())
        return {"text": text, **result.to_dict()}

    except Exception as e:
        err = str(e)
        # Retourne texte vide sans crash — le frontend gère l'absence de résultat
        return {"text": "", "detected_fields": [], "confidence": 0, "warnings": [err]}


@router.post("/normalize-phone")
async def normalize_phone(
    body: NormalizePhoneRequest,
    _: User = Depends(get_current_user),
):
    normalized = normalize_phone_with_country(body.phone, body.country)
    return {"normalized": normalized}
