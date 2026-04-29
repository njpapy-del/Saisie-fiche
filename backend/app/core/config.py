from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "Fiches Terrain UCT"
    VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Database
    # Railway fournit postgresql:// — on le convertit en postgresql+asyncpg://
    DATABASE_URL: str = "postgresql+asyncpg://fiches_user:fiches_pass@db:5432/fiches_terrain"
    DATABASE_SYNC_URL: str = "postgresql://fiches_user:fiches_pass@db:5432/fiches_terrain"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def fix_async_db_url(cls, v: str) -> str:
        """Railway donne postgresql://, asyncpg veut postgresql+asyncpg://"""
        if v and v.startswith("postgresql://"):
            return v.replace("postgresql://", "postgresql+asyncpg://", 1)
        return v

    # JWT
    SECRET_KEY: str = "change-me-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 8   # 8h — journée terrain
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # CORS — format: "http://a,http://b" ou JSON ["http://a"]
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://localhost:3030"

    @property
    def origins_list(self) -> list[str]:
        v = self.ALLOWED_ORIGINS.strip()
        if v.startswith("["):
            import json
            try:
                return json.loads(v)
            except Exception:
                pass
        return [o.strip() for o in v.split(",") if o.strip()]

    # Admin par défaut (premier démarrage)
    ADMIN_EMAIL: str = "admin@uct.tn"
    ADMIN_PASSWORD: str = "Admin@2024!"
    ADMIN_NAME: str = "Administrateur UCT"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
