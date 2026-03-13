import os
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from sqlalchemy.engine import URL

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_ROOT / "data"
load_dotenv(BACKEND_ROOT / ".env", override=True)


def _parse_bool(value: Optional[str], default: bool) -> bool:
    if value is None:
        return default
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    return default


def _parse_int(value: Optional[str], default: int) -> int:
    try:
        parsed = int(value) if value is not None else default
        return parsed if parsed > 0 else default
    except (TypeError, ValueError):
        return default


def _parse_float(value: Optional[str], default: float) -> float:
    try:
        parsed = float(value) if value is not None else default
        return parsed if parsed > 0 else default
    except (TypeError, ValueError):
        return default


def _build_database_url() -> str:
    raw_database_url = os.getenv("DATABASE_URL")
    if raw_database_url:
        return raw_database_url

    db_user = os.getenv("DB_USER")
    db_password = os.getenv("DB_PASSWORD")
    db_host = os.getenv("DB_HOST")
    db_port = os.getenv("DB_PORT")
    db_name = os.getenv("DB_NAME")

    # If MySQL fields are not configured, use a local SQLite db for dev startup.
    if not all([db_user, db_password, db_host, db_port, db_name]):
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        sqlite_path = (DATA_DIR / "travel_planning_assistant.db").resolve().as_posix()
        return f"sqlite:///{sqlite_path}"

    return URL.create(
        "mysql+pymysql",
        username=db_user,
        password=db_password,
        host=db_host,
        port=int(db_port),
        database=db_name,
        query={"charset": "utf8mb4"},
    ).render_as_string(hide_password=False)


class Settings:
    host: str = os.getenv("HOST", "127.0.0.1")
    port: int = _parse_int(os.getenv("PORT"), 3000)
    database_url: str = _build_database_url()

    openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
    openai_model: str = os.getenv("OPENAI_MODEL", "gpt-5.4").strip() or "gpt-5.4"
    openai_base_url: str = (
        os.getenv("OPENAI_BASE_URL", "https://api.openai.com").strip() or "https://api.openai.com"
    )
    openai_responses_path: str = (
        os.getenv("OPENAI_RESPONSES_PATH", "/v1/responses").strip() or "/v1/responses"
    )
    openai_reasoning_effort: str = (
        os.getenv("OPENAI_REASONING_EFFORT", "xhigh").strip().lower() or "xhigh"
    )
    openai_disable_response_storage: bool = _parse_bool(os.getenv("OPENAI_DISABLE_RESPONSE_STORAGE"), True)
    openai_timeout_sec: int = _parse_int(os.getenv("OPENAI_TIMEOUT_SEC"), 45)
    openai_max_retries: int = _parse_int(os.getenv("OPENAI_MAX_RETRIES"), 2)
    openai_retry_backoff_sec: float = _parse_float(os.getenv("OPENAI_RETRY_BACKOFF_SEC"), 1.5)
    openai_fallback_to_template: bool = _parse_bool(os.getenv("OPENAI_FALLBACK_TO_TEMPLATE"), True)


settings = Settings()
