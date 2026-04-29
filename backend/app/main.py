from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from sqlalchemy import select

from app.core.config import settings
from app.database import init_db, AsyncSessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password
from app.routers import auth, users, fiches, campaigns, export, nlp
import uuid


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialise la base de données
    await init_db()
    await _seed_admin()
    yield


async def _seed_admin():
    """Crée l'admin par défaut si aucun utilisateur n'existe."""
    async with AsyncSessionLocal() as db:
        count = await db.scalar(select(User).where(User.role == UserRole.ADMIN))
        if not count:
            admin = User(
                id=str(uuid.uuid4()),
                email=settings.ADMIN_EMAIL,
                name=settings.ADMIN_NAME,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True,
            )
            db.add(admin)
            await db.commit()
            print(f"✅ Admin créé : {settings.ADMIN_EMAIL} / {settings.ADMIN_PASSWORD}")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(fiches.router, prefix="/api")
app.include_router(campaigns.router, prefix="/api")
app.include_router(export.router, prefix="/api")
app.include_router(nlp.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok", "version": settings.VERSION}


# ─── Serve Vite frontend (dist/) ─────────────────────────────────────
_static = Path(__file__).parent.parent / "static"
if _static.exists():
    # /assets/* → fichiers JS/CSS compilés par Vite
    _assets = _static / "assets"
    if _assets.exists():
        app.mount("/assets", StaticFiles(directory=str(_assets)), name="assets")

    @app.get("/", include_in_schema=False)
    @app.get("/{full_path:path}", include_in_schema=False)
    async def frontend(full_path: str = ""):
        # Laisser passer les routes /api et /docs
        if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("redoc"):
            from fastapi import HTTPException
            raise HTTPException(status_code=404)
        return FileResponse(str(_static / "index.html"))
