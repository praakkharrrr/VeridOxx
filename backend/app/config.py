import os
from dataclasses import dataclass, field
from pathlib import Path


def _env_bool(key: str, default: bool = False) -> bool:
    val = os.getenv(key)
    if val is None:
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")


def _env_int(key: str, default: int) -> int:
    val = os.getenv(key)
    if val is None:
        return default
    try:
        return int(val)
    except ValueError:
        return default


BASE_DIR = Path(__file__).resolve().parent.parent


@dataclass
class Settings:
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    app_secret_key: str = field(
        default_factory=lambda: os.getenv(
            "APP_SECRET_KEY",
            "dev-only-secret-change-in-production-owliflow-2026-key",
        )
    )
    public_app_url: str = field(
        default_factory=lambda: os.getenv("PUBLIC_APP_URL", "http://localhost:5173").rstrip("/")
    )
    cors_origins: list[str] = field(
        default_factory=lambda: [
            o.strip()
            for o in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if o.strip()
        ]
    )
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL", f"sqlite:///{(BASE_DIR / 'owliflow.db').as_posix()}"
        )
    )
    redis_url: str = field(default_factory=lambda: os.getenv("REDIS_URL", ""))
    storage_backend: str = field(default_factory=lambda: os.getenv("STORAGE_BACKEND", "local"))
    local_storage_dir: Path = field(
        default_factory=lambda: Path(os.getenv("LOCAL_STORAGE_DIR", str(BASE_DIR / "storage")))
    )
    s3_bucket: str = field(default_factory=lambda: os.getenv("S3_BUCKET", ""))
    s3_region: str = field(default_factory=lambda: os.getenv("S3_REGION", ""))
    s3_endpoint_url: str = field(default_factory=lambda: os.getenv("S3_ENDPOINT_URL", ""))

    email_provider: str = field(default_factory=lambda: os.getenv("EMAIL_PROVIDER", "none").lower())
    resend_api_key: str = field(default_factory=lambda: os.getenv("RESEND_API_KEY", ""))
    email_from_address: str = field(
        default_factory=lambda: os.getenv("EMAIL_FROM_ADDRESS", "certificates@owliflow.app")
    )
    email_from_name: str = field(
        default_factory=lambda: os.getenv("EMAIL_FROM_NAME", "Owliflow Certificates")
    )
    aws_ses_region: str = field(default_factory=lambda: os.getenv("AWS_SES_REGION", ""))
    aws_access_key_id: str = field(default_factory=lambda: os.getenv("AWS_ACCESS_KEY_ID", ""))
    aws_secret_access_key: str = field(default_factory=lambda: os.getenv("AWS_SECRET_ACCESS_KEY", ""))

    session_cookie_name: str = field(
        default_factory=lambda: os.getenv("SESSION_COOKIE_NAME", "owliflow_session")
    )
    session_cookie_secure: bool = field(default_factory=lambda: _env_bool("SESSION_COOKIE_SECURE", False))
    csrf_cookie_name: str = field(
        default_factory=lambda: os.getenv("CSRF_COOKIE_NAME", "owliflow_csrf")
    )
    session_ttl_days: int = field(default_factory=lambda: _env_int("SESSION_TTL_DAYS", 7))
    max_import_file_mb: int = field(default_factory=lambda: _env_int("MAX_IMPORT_FILE_MB", 25))
    max_template_file_mb: int = field(default_factory=lambda: _env_int("MAX_TEMPLATE_FILE_MB", 10))
    signed_url_ttl_seconds: int = field(default_factory=lambda: _env_int("SIGNED_URL_TTL_SECONDS", 900))
    rate_limit_rpm: int = field(default_factory=lambda: _env_int("RATE_LIMIT_REQUESTS_PER_MINUTE", 180))

    @property
    def email_configured(self) -> bool:
        if self.email_provider == "resend" and self.resend_api_key:
            return True
        if (
            self.email_provider == "ses"
            and self.aws_ses_region
            and self.aws_access_key_id
            and self.aws_secret_access_key
        ):
            return True
        return False


settings = Settings()
settings.local_storage_dir.mkdir(parents=True, exist_ok=True)
