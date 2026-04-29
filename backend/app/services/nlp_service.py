"""
Moteur NLP hybride (règles + regex) pour l'extraction de champs depuis saisie vocale/texte.
Pas de dépendance externe requise — fonctionne offline.
"""

import re
from typing import Optional
from dataclasses import dataclass, field


# ─── Données de référence ────────────────────────────────────────────────────

PAYS_AFRIQUE = {
    "côte d'ivoire": "Côte d'Ivoire", "cote d'ivoire": "Côte d'Ivoire",
    "cote divoire": "Côte d'Ivoire", "abidjan": "Côte d'Ivoire",
    "sénégal": "Sénégal", "senegal": "Sénégal", "dakar": "Sénégal",
    "mali": "Mali", "bamako": "Mali",
    "burkina faso": "Burkina Faso", "burkina": "Burkina Faso", "ouagadougou": "Burkina Faso",
    "niger": "Niger", "niamey": "Niger",
    "bénin": "Bénin", "benin": "Bénin", "cotonou": "Bénin",
    "togo": "Togo", "lomé": "Togo", "lome": "Togo",
    "guinée": "Guinée", "guinee": "Guinée", "conakry": "Guinée",
    "cameroun": "Cameroun", "yaoundé": "Cameroun", "douala": "Cameroun",
    "congo": "Congo", "brazzaville": "Congo",
    "rdc": "RD Congo", "kinshasa": "RD Congo", "congo démocratique": "RD Congo",
    "gabon": "Gabon", "libreville": "Gabon",
    "madagascar": "Madagascar", "antananarivo": "Madagascar",
    "ghana": "Ghana", "accra": "Ghana",
    "nigeria": "Nigeria", "lagos": "Nigeria", "abuja": "Nigeria",
    "kenya": "Kenya", "nairobi": "Kenya",
    "éthiopie": "Éthiopie", "ethiopie": "Éthiopie", "addis-abeba": "Éthiopie",
    "tunisie": "Tunisie", "tunis": "Tunisie",
    "maroc": "Maroc", "rabat": "Maroc", "casablanca": "Maroc",
    "algérie": "Algérie", "algerie": "Algérie", "alger": "Algérie",
    "égypte": "Égypte", "egypte": "Égypte", "le caire": "Égypte",
    "mauritanie": "Mauritanie", "nouakchott": "Mauritanie",
    "guinée-bissau": "Guinée-Bissau", "guinee-bissau": "Guinée-Bissau",
    "sierra leone": "Sierra Leone", "liberia": "Liberia",
    "ghana": "Ghana", "gambie": "Gambie",
    "soudan": "Soudan", "khartoum": "Soudan",
    "tanzanie": "Tanzanie", "dar es-salaam": "Tanzanie",
    "ouganda": "Ouganda", "kampala": "Ouganda",
    "rwanda": "Rwanda", "kigali": "Rwanda",
    "angola": "Angola", "luanda": "Angola",
    "mozambique": "Mozambique", "maputo": "Mozambique",
    "zambie": "Zambie", "lusaka": "Zambie",
    "zimbabwe": "Zimbabwe", "harare": "Zimbabwe",
}

CLASSES = {
    "terminale": "Terminale",
    "term": "Terminale",
    "première": "Première",
    "premiere": "Première",
    "1ère": "Première",
    "1ere": "Première",
    "seconde": "Seconde",
    "2ème": "Seconde",
    "2eme": "Seconde",
}

SPECIALITES = {
    "scientifique": "Scientifique",
    "sciences": "Scientifique",
    "math": "Mathématiques",
    "mathématique": "Mathématiques",
    "mathematique": "Mathématiques",
    "littéraire": "Littéraire",
    "litteraire": "Littéraire",
    "lettres": "Littéraire",
    "économique": "Économique",
    "economique": "Économique",
    "eco": "Économique",
    "technique": "Technique",
    "technologique": "Technologique",
    "informatique": "Informatique",
    "svt": "SVT",
    "physique": "Physique",
    "arts": "Arts",
    "commerce": "Commerce",
    "gestion": "Gestion",
    "agricole": "Agricole",
}

# Indicatifs téléphoniques africains → pays
PHONE_CODES = {
    "+225": "Côte d'Ivoire", "00225": "Côte d'Ivoire",
    "+221": "Sénégal", "00221": "Sénégal",
    "+223": "Mali", "00223": "Mali",
    "+226": "Burkina Faso", "00226": "Burkina Faso",
    "+227": "Niger", "00227": "Niger",
    "+229": "Bénin", "00229": "Bénin",
    "+228": "Togo", "00228": "Togo",
    "+224": "Guinée", "00224": "Guinée",
    "+237": "Cameroun", "00237": "Cameroun",
    "+242": "Congo", "00242": "Congo",
    "+243": "RD Congo", "00243": "RD Congo",
    "+241": "Gabon", "00241": "Gabon",
    "+261": "Madagascar", "00261": "Madagascar",
    "+233": "Ghana", "00233": "Ghana",
    "+234": "Nigeria", "00234": "Nigeria",
    "+254": "Kenya", "00254": "Kenya",
    "+251": "Éthiopie", "00251": "Éthiopie",
    "+216": "Tunisie", "00216": "Tunisie",
    "+212": "Maroc", "00212": "Maroc",
    "+213": "Algérie", "00213": "Algérie",
    "+20": "Égypte", "0020": "Égypte",
    "+222": "Mauritanie", "00222": "Mauritanie",
    "+250": "Rwanda", "00250": "Rwanda",
    "+256": "Ouganda", "00256": "Ouganda",
    "+255": "Tanzanie", "00255": "Tanzanie",
}

PAYS_TO_CODE = {v: k for k, v in PHONE_CODES.items() if k.startswith("+")}

# Mots-clés déclencheurs de champs
FIELD_KEYWORDS: dict[str, list[str]] = {
    "nom": [
        "nom de famille", "nom famille", "nom:", "nom ",
        "non de famille", "non famille", "non:",  "non ",  # confusion phonétique STT
        "name", "family name", "last name", "surname",
    ],
    "prenom": [
        "prénom", "prenom", "first name", "given name",
        "s'appelle", "appelle", "il s'appelle", "elle s'appelle",
    ],
    "classe": ["classe", "class", "niveau", "en classe de", "est en"],
    "specialite_bac": [
        "spécialité", "specialite", "filière", "filiere",
        "option", "bac", "série", "serie",
    ],
    "etablissement": [
        "lycée", "lycee", "école", "ecole", "établissement", "etablissement",
        "collège", "college", "institution", "vient de", "au lycée", "au college",
    ],
    "pays": ["pays", "country", "nation", "vient du", "vient de", "de nationalité"],
    "ville": ["ville", "city", "town", "commune", "localité", "localite", "habite à", "à"],
    "telephone": [
        "téléphone", "telephone", "tel", "tél", "phone",
        "numéro", "numero", "portable", "mobile", "gsm", "whatsapp",
    ],
    "telephone_parent": [
        "parent", "tuteur", "tutrice", "père", "pere",
        "mère", "mere", "maman", "papa", "famille",
        "téléphone parent", "telephone parent",
    ],
    "annee_academique": [
        "année académique", "annee academique",
        "année scolaire", "annee scolaire",
        "promotion", "promo", "année", "annee",
    ],
    "commentaires": [
        "commentaire", "note", "remarque", "observation",
        "info", "information", "précision", "precision",
    ],
}


@dataclass
class ParseResult:
    nom: Optional[str] = None
    prenom: Optional[str] = None
    classe: Optional[str] = None
    specialite_bac: Optional[str] = None
    etablissement: Optional[str] = None
    pays: Optional[str] = None
    ville: Optional[str] = None
    telephone: Optional[str] = None
    telephone_parent: Optional[str] = None
    annee_academique: Optional[str] = None
    commentaires: Optional[str] = None
    confidence: float = 0.0
    detected_fields: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}


def _normalize(text: str) -> str:
    return text.lower().strip()


def _extract_phone(text: str) -> Optional[str]:
    """Extrait et normalise un numéro de téléphone."""
    patterns = [
        r"\+\d{1,3}[\s\-]?\d{2,3}[\s\-]?\d{2,3}[\s\-]?\d{2,3}[\s\-]?\d{0,4}",
        r"00\d{10,13}",
        r"\b0[1-9](?:[\s\-]?\d{2}){4}\b",
        r"\b\d{2}(?:[\s\-]\d{2}){3}\b",
        r"\b\d{8,10}\b",
    ]
    for pattern in patterns:
        m = re.search(pattern, text)
        if m:
            return re.sub(r"[\s\-]", "", m.group())
    return None


def _detect_country_from_phone(phone: str) -> Optional[str]:
    if not phone:
        return None
    for code, country in PHONE_CODES.items():
        if phone.startswith(code):
            return country
    return None


def _segment_by_keywords(text: str) -> dict[str, str]:
    """Segmente le texte selon les mots-clés de champs."""
    text_lower = text.lower()
    # Chaque hit = (kw_start, val_start, field_name)
    hits: list[tuple[int, int, str]] = []

    for field_name, keywords in FIELD_KEYWORDS.items():
        for kw in sorted(keywords, key=len, reverse=True):  # plus long d'abord
            for m in re.finditer(re.escape(kw.lower()), text_lower):
                hits.append((m.start(), m.end(), field_name))

    if not hits:
        return {}

    # Trie par position de départ du mot-clé
    hits.sort(key=lambda x: x[0])

    # Supprime les hits dont le mot-clé chevauche un hit précédent
    # Ex : "nom " trouvé à l'intérieur de "prénom " → faux positif
    clean: list[tuple[int, int, str]] = []
    for h in hits:
        kw_s, val_s, _ = h
        if not any(prev[0] <= kw_s < prev[1] for prev in clean):
            clean.append(h)
    hits = clean

    segments: dict[str, str] = {}
    for i, (kw_start, val_start, field_name) in enumerate(hits):
        # La valeur va jusqu'au début du mot-clé suivant
        end = hits[i + 1][0] if i + 1 < len(hits) else len(text)
        end = max(val_start, end)
        value = text[val_start:end].strip(" :,").strip()
        if value and field_name not in segments:
            segments[field_name] = value

    return segments


def parse_free_text(text: str) -> ParseResult:
    """
    Analyse un texte libre (voix ou saisie) et extrait les champs fiche.
    Ex: "nom Diallo prénom Moussa classe Terminale lycée moderne Abidjan tel 07 12 34 56"
    """
    result = ParseResult()
    original = text
    text_lower = _normalize(text)

    # 1. Segmentation par mots-clés
    segments = _segment_by_keywords(text)

    # Nom
    if "nom" in segments:
        val = re.split(r"\s+", segments["nom"])[0]
        result.nom = val.title()
        result.detected_fields.append("nom")

    # Prénom
    if "prenom" in segments:
        val = re.split(r"\s+", segments["prenom"])[0]
        result.prenom = val.title()
        result.detected_fields.append("prenom")

    # Classe
    if "classe" in segments:
        val = _normalize(segments["classe"])
        for k, mapped in CLASSES.items():
            if k in val:
                result.classe = mapped
                result.detected_fields.append("classe")
                break
        else:
            # Tentative directe
            first_word = re.split(r"\s+", val)[0]
            if first_word in CLASSES:
                result.classe = CLASSES[first_word]
                result.detected_fields.append("classe")

    # Spécialité
    if "specialite_bac" in segments:
        val = _normalize(segments["specialite_bac"])
        for k, mapped in SPECIALITES.items():
            if k in val:
                result.specialite_bac = mapped
                result.detected_fields.append("specialite_bac")
                break

    # Établissement
    if "etablissement" in segments:
        result.etablissement = segments["etablissement"][:200].strip().title()
        result.detected_fields.append("etablissement")

    # Pays
    if "pays" in segments:
        val = _normalize(segments["pays"])
        for k, mapped in PAYS_AFRIQUE.items():
            if k in val:
                result.pays = mapped
                result.detected_fields.append("pays")
                break

    # Ville
    if "ville" in segments:
        first = re.split(r"\s+", segments["ville"])[0]
        result.ville = first.title()
        result.detected_fields.append("ville")
        # Déduit le pays de la ville si pas encore défini
        if not result.pays:
            city_lower = first.lower()
            for k, mapped in PAYS_AFRIQUE.items():
                if k == city_lower:
                    result.pays = mapped
                    if "pays" not in result.detected_fields:
                        result.detected_fields.append("pays")
                    break

    # Téléphone principal
    if "telephone" in segments:
        phone = _extract_phone(segments["telephone"])
        if not phone:
            phone = _extract_phone(segments["telephone"])
        if phone:
            result.telephone = phone
            result.detected_fields.append("telephone")
            # Déduit pays depuis indicatif
            if not result.pays:
                detected = _detect_country_from_phone(phone)
                if detected:
                    result.pays = detected

    # Téléphone parent
    if "telephone_parent" in segments:
        phone = _extract_phone(segments["telephone_parent"])
        if phone:
            result.telephone_parent = phone
            result.detected_fields.append("telephone_parent")

    # Année académique
    annee_raw = segments.get("annee_academique", "")
    annee_match = re.search(r'\b(20\d{2})\s*[-/\s]\s*(20\d{2}|\d{2})\b', annee_raw or text)
    if annee_match:
        y1 = annee_match.group(1)
        y2 = annee_match.group(2)
        if len(y2) == 2:
            y2 = "20" + y2
        result.annee_academique = f"{y1}-{y2}"
        result.detected_fields.append("annee_academique")
    elif annee_raw:
        m = re.search(r'\b(20\d{2})\b', annee_raw)
        if m:
            result.annee_academique = m.group(1)
            result.detected_fields.append("annee_academique")

    # Commentaires
    if "commentaires" in segments:
        result.commentaires = segments["commentaires"][:500]
        result.detected_fields.append("commentaires")

    # 2. Fallback : recherche directe dans le texte entier
    if not result.telephone:
        phone = _extract_phone(text)
        if phone:
            result.telephone = phone
            if "telephone" not in result.detected_fields:
                result.detected_fields.append("telephone")

    if not result.pays:
        for k, mapped in PAYS_AFRIQUE.items():
            if re.search(r"\b" + re.escape(k) + r"\b", text_lower):
                result.pays = mapped
                if "pays" not in result.detected_fields:
                    result.detected_fields.append("pays")
                break

    if not result.classe:
        for k, mapped in CLASSES.items():
            if re.search(r"\b" + re.escape(k) + r"\b", text_lower):
                result.classe = mapped
                if "classe" not in result.detected_fields:
                    result.detected_fields.append("classe")
                break

    if not result.specialite_bac:
        for k, mapped in SPECIALITES.items():
            if re.search(r"\b" + re.escape(k) + r"\b", text_lower):
                result.specialite_bac = mapped
                if "specialite_bac" not in result.detected_fields:
                    result.detected_fields.append("specialite_bac")
                break

    # 3. Cohérence indicatif téléphonique / pays
    if result.telephone and result.pays:
        detected_from_phone = _detect_country_from_phone(result.telephone)
        if detected_from_phone and detected_from_phone != result.pays:
            result.warnings.append(
                f"Incohérence : indicatif téléphonique correspond à {detected_from_phone} "
                f"mais pays indiqué est {result.pays}"
            )

    # 4. Score de confiance
    max_fields = 8
    result.confidence = round(len(result.detected_fields) / max_fields * 100, 1)

    return result


def normalize_phone_with_country(phone: str, country: Optional[str]) -> str:
    """Ajoute l'indicatif du pays si absent."""
    if not phone:
        return phone
    clean = re.sub(r"[\s\-\.]", "", phone)
    if clean.startswith("+") or clean.startswith("00"):
        return clean
    if country and country in PAYS_TO_CODE:
        code = PAYS_TO_CODE[country]
        # Retire le 0 initial si présent
        if clean.startswith("0"):
            clean = clean[1:]
        return code + clean
    return clean
