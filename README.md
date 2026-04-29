# Fiches Terrain UCT

Application web de saisie rapide intelligente pour les conseillers d'orientation de l'Université Centrale de Tunis.

> **Projet isolé** — aucune dépendance avec LNAYCRM ou infrai.
> Ports dédiés : Backend `8010`, Frontend prod `3030`, DB `5433`.

---

## Architecture

```
fiches-terrain/
├── backend/                  # FastAPI + PostgreSQL
│   ├── app/
│   │   ├── core/             # config, security, deps
│   │   ├── models/           # SQLAlchemy : User, Fiche, Campaign, FicheHistory
│   │   ├── schemas/          # Pydantic
│   │   ├── routers/          # auth, fiches, users, campaigns, export, nlp
│   │   ├── services/         # NLP (règles+regex), Export (Excel/CSV)
│   │   └── main.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                 # React + Vite + TailwindCSS + Zustand
│   ├── src/
│   │   ├── store/            # authStore, ficheStore, uiStore
│   │   ├── components/       # FicheForm, FicheList, VoiceInput, Navbar, QualityScore
│   │   ├── pages/            # Login, Dashboard, Fiches, Admin
│   │   ├── hooks/            # useVoice, useOffline
│   │   ├── utils/            # countries, nlp, types
│   │   └── api/client.ts     # axios + JWT auto-refresh
│   └── Dockerfile
├── docker-compose.yml
└── init.sql
```

---

## Démarrage rapide

### Docker (recommandé)

```bash
cd /home/strowger-supervisor/fiches-terrain

# Production
docker compose up -d

# Développement (hot-reload)
docker compose --profile dev up -d
```

- **Backend API** : http://localhost:8010/docs
- **Frontend prod** : http://localhost:3030
- **Frontend dev** : http://localhost:5173

### Admin par défaut
- Email : `admin@uct.tn`
- Mot de passe : `Admin@2024!` *(changer en production)*

---

### Sans Docker

**Backend :**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Adapter .env pour pointer vers votre PostgreSQL local
uvicorn app.main:app --reload --port 8010
```

**Frontend :**
```bash
cd frontend
npm install
VITE_API_URL=http://localhost:8010/api npm run dev
```

---

## Fonctionnalités

| Feature | Détails |
|---------|---------|
| **Saisie vocale** | Web Speech API — dictée en français, extraction NLP automatique |
| **NLP hybride** | Moteur règles+regex, détecte nom/prénom/classe/pays/téléphone depuis texte libre |
| **Mode offline** | IndexedDB → sync auto dès retour en ligne |
| **Export Excel** | `.xlsx` formaté CRM-ready + onglet statistiques |
| **Export CSV** | UTF-8 BOM, séparateur `;`, compatible Excel FR |
| **Détection doublon** | Cross-conseillers, alerte en temps réel |
| **Navigation clavier** | Tab / Entrée / Ctrl+Entrée / Ctrl+Space |
| **Dark mode** | Persisté localement |
| **Rôles** | CONSEILLER — SUPERVISEUR — ADMIN |
| **Dashboard** | Statistiques par conseiller + répartition pays |
| **Scores auto** | Complétude (0–100%) + Qualité (0–100%) par fiche |

---

## API REST

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/login` | Connexion → JWT |
| POST | `/api/auth/refresh` | Rafraîchit le token |
| GET | `/api/fiches` | Liste paginée + filtres |
| POST | `/api/fiches` | Crée une fiche |
| PUT | `/api/fiches/{id}` | Modifie une fiche |
| DELETE | `/api/fiches/{id}` | Supprime |
| POST | `/api/fiches/sync` | Sync batch offline |
| POST | `/api/fiches/check-duplicate` | Détecte doublons |
| GET | `/api/export/excel` | Télécharge .xlsx |
| GET | `/api/export/csv` | Télécharge .csv |
| POST | `/api/nlp/parse` | Parse texte libre → champs |
| GET | `/api/users/me` | Profil courant |
| GET | `/api/users/{id}/stats` | Stats conseiller |
| GET/POST | `/api/campaigns` | Gestion campagnes |

Documentation interactive : http://localhost:8010/docs

---

## Schéma DB

```
users          id, email, name, password_hash, role, pays_mission, is_active
campaigns      id, name, academic_year, start_date, end_date, is_active
fiches         id, user_id→users, campaign_id→campaigns,
               nom, prenom, classe, specialite_bac, etablissement,
               pays, ville, telephone, telephone_parent, commentaires,
               annee_academique, quality_score, completeness_score,
               local_id (offline), synced
fiche_history  id, fiche_id, user_id, action, changed_fields (JSON), snapshot (JSON)
```
