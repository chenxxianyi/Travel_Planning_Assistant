import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..models import User, UserSession

PBKDF2_ITERATIONS = 210_000
SESSION_TTL_HOURS = 24 * 14


def normalize_username(value: str) -> str:
    return value.strip().lower()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${digest}"


def verify_password(password: str, password_hash: str) -> bool:
    try:
        algorithm, rounds_str, salt, expected = password_hash.split("$", 3)
        rounds = int(rounds_str)
    except ValueError:
        return False
    if algorithm != "pbkdf2_sha256":
        return False

    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        rounds,
    ).hex()
    return hmac.compare_digest(digest, expected)


def get_user_by_username(db: Session, username: str) -> Optional[User]:
    normalized = normalize_username(username)
    return db.execute(select(User).where(User.username == normalized)).scalar_one_or_none()


def create_user(db: Session, username: str, password: str) -> User:
    normalized = normalize_username(username)
    user = User(
        username=normalized,
        password_hash=hash_password(password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def issue_session_token(db: Session, user_id: int) -> UserSession:
    expires_at = datetime.utcnow() + timedelta(hours=SESSION_TTL_HOURS)
    session = UserSession(
        token=secrets.token_urlsafe(48),
        user_id=user_id,
        expires_at=expires_at,
    )
    db.add(session)
    db.commit()
    return session


def get_session(db: Session, token: str) -> Optional[UserSession]:
    session = db.get(UserSession, token)
    if session is None:
        return None

    if session.expires_at <= datetime.utcnow():
        db.delete(session)
        db.commit()
        return None
    return session


def delete_session(db: Session, token: str) -> None:
    db.execute(delete(UserSession).where(UserSession.token == token))
    db.commit()


def delete_all_user_sessions(db: Session, user_id: int) -> None:
    db.execute(delete(UserSession).where(UserSession.user_id == user_id))
    db.commit()
