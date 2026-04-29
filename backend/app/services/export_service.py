"""Service d'export Excel/CSV pour les fiches terrain."""

import io
import csv
from datetime import datetime
from typing import Sequence
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.models.fiche import Fiche


HEADERS = [
    "ID", "Nom", "Prénom", "Classe", "Spécialité BAC",
    "Établissement", "Pays", "Ville",
    "Téléphone", "Téléphone Parent",
    "Commentaires", "Année Académique",
    "Conseiller", "Campagne",
    "Score Qualité", "Score Complétude",
    "Date Saisie",
]

FIELD_MAP = [
    "id", "nom", "prenom", "classe", "specialite_bac",
    "etablissement", "pays", "ville",
    "telephone", "telephone_parent",
    "commentaires", "annee_academique",
    None,  # conseiller_name — injected
    None,  # campaign_name  — injected
    "quality_score", "completeness_score",
    "created_at",
]


def _fiche_to_row(fiche: Fiche, conseiller_name: str = "", campaign_name: str = "") -> list:
    row = []
    for attr in FIELD_MAP:
        if attr is None:
            continue
        val = getattr(fiche, attr, "")
        if isinstance(val, datetime):
            val = val.strftime("%Y-%m-%d %H:%M")
        elif val is None:
            val = ""
        row.append(val)

    # Insère les noms calculés aux bonnes positions
    row.insert(12, conseiller_name)
    row.insert(13, campaign_name)
    return row


def export_excel(fiches: list[dict]) -> bytes:
    """
    Génère un fichier .xlsx CRM-ready.
    fiches: list de dicts avec les données + 'conseiller_name' + 'campaign_name'
    """
    wb = Workbook()
    ws = wb.active
    ws.title = "Fiches Terrain"

    # --- En-têtes ---
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="1E3A5F", end_color="1E3A5F", fill_type="solid")
    thin = Side(style="thin", color="CCCCCC")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    for col, header in enumerate(HEADERS, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    ws.row_dimensions[1].height = 22

    # --- Données ---
    alt_fill = PatternFill(start_color="F0F4F8", end_color="F0F4F8", fill_type="solid")

    for row_idx, fiche in enumerate(fiches, 2):
        fill = alt_fill if row_idx % 2 == 0 else PatternFill()
        row_data = [
            fiche.get("id", ""),
            fiche.get("nom", ""),
            fiche.get("prenom", ""),
            fiche.get("classe", ""),
            fiche.get("specialite_bac", ""),
            fiche.get("etablissement", ""),
            fiche.get("pays", ""),
            fiche.get("ville", ""),
            fiche.get("telephone", ""),
            fiche.get("telephone_parent", ""),
            fiche.get("commentaires", ""),
            fiche.get("annee_academique", ""),
            fiche.get("conseiller_name", ""),
            fiche.get("campaign_name", ""),
            fiche.get("quality_score", 0),
            fiche.get("completeness_score", 0),
            fiche.get("created_at", ""),
        ]
        for col, value in enumerate(row_data, 1):
            cell = ws.cell(row=row_idx, column=col, value=value)
            cell.fill = fill
            cell.border = border
            cell.alignment = Alignment(vertical="center")

    # --- Largeurs colonnes ---
    col_widths = [12, 18, 18, 14, 18, 28, 16, 16, 18, 18, 35, 14, 22, 22, 12, 14, 18]
    for col, width in enumerate(col_widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width

    # --- Freeze header ---
    ws.freeze_panes = "A2"

    # --- Onglet Stats basiques ---
    ws_stats = wb.create_sheet("Statistiques")
    pays_count: dict[str, int] = {}
    for f in fiches:
        p = f.get("pays") or "Non renseigné"
        pays_count[p] = pays_count.get(p, 0) + 1

    ws_stats["A1"] = "Statistiques export"
    ws_stats["A1"].font = Font(bold=True, size=13)
    ws_stats["A3"] = "Total fiches"
    ws_stats["B3"] = len(fiches)
    ws_stats["A4"] = "Date export"
    ws_stats["B4"] = datetime.now().strftime("%Y-%m-%d %H:%M")
    ws_stats["A6"] = "Répartition par pays"
    ws_stats["A6"].font = Font(bold=True)
    for i, (pays, count) in enumerate(sorted(pays_count.items(), key=lambda x: -x[1]), 7):
        ws_stats[f"A{i}"] = pays
        ws_stats[f"B{i}"] = count

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.read()


def export_csv(fiches: list[dict]) -> bytes:
    """Génère un fichier CSV UTF-8 BOM (compatible Excel FR)."""
    buf = io.StringIO()
    writer = csv.DictWriter(
        buf,
        fieldnames=[
            "id", "nom", "prenom", "classe", "specialite_bac",
            "etablissement", "pays", "ville",
            "telephone", "telephone_parent", "commentaires",
            "annee_academique", "conseiller_name", "campaign_name",
            "quality_score", "completeness_score", "created_at",
        ],
        extrasaction="ignore",
        delimiter=";",
    )
    writer.writeheader()
    writer.writerows(fiches)

    # BOM UTF-8 pour Excel FR
    return ("\ufeff" + buf.getvalue()).encode("utf-8")
