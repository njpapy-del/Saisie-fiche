# ─── Stage 1 : Build frontend React ──────────────────────────────────────────
FROM node:20-alpine AS frontend-builder

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --silent
COPY frontend/ ./
RUN npm run build

# ─── Stage 2 : Backend Python + frontend statique ────────────────────────────
FROM python:3.12-slim

WORKDIR /app

# Dépendances système (gcc pour asyncpg, curl pour healthcheck)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev curl \
    && rm -rf /var/lib/apt/lists/*

# Dépendances Python
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Code backend
COPY backend/ .

# Copie le build frontend dans static/ (servi par FastAPI)
COPY --from=frontend-builder /frontend/dist ./static

# Railway injecte $PORT dynamiquement (souvent 8080, pas 8000)
ENV PORT=8000
EXPOSE $PORT

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
