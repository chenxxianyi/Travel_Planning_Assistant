from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

if __package__:
    from .config import settings
    from .database import Base, SessionLocal, engine, get_db
    from .mock_data import destinations, profile_tags, quick_filters
    from .models import User
    from .repositories.auth_repo import (
        create_user,
        delete_session,
        get_session,
        get_user_by_username,
        issue_session_token,
        normalize_username,
        verify_password,
    )
    from .repositories.travel_repo import (
        ensure_seed_data,
        get_draft_bundle,
        get_history,
        persist_current_draft,
        persist_draft_bundle,
        save_plan_history,
    )
    from .schemas import (
        AuthLoginRequest,
        AuthRegisterRequest,
        AuthTokenResponse,
        AuthUser,
        Destination,
        DraftBundle,
        GeneratePlanInput,
        PersistCurrentDraftRequest,
        PersistDraftBundleRequest,
        ProfileBundle,
        SavePlanRequest,
        TripHistoryItem,
    )
    from .services.planner import format_date_range, generate_plan
else:
    import sys
    from pathlib import Path

    backend_root = Path(__file__).resolve().parents[1]
    if str(backend_root) not in sys.path:
        sys.path.insert(0, str(backend_root))

    from app.config import settings
    from app.database import Base, SessionLocal, engine, get_db
    from app.mock_data import destinations, profile_tags, quick_filters
    from app.models import User
    from app.repositories.auth_repo import (
        create_user,
        delete_session,
        get_session,
        get_user_by_username,
        issue_session_token,
        normalize_username,
        verify_password,
    )
    from app.repositories.travel_repo import (
        ensure_seed_data,
        get_draft_bundle,
        get_history,
        persist_current_draft,
        persist_draft_bundle,
        save_plan_history,
    )
    from app.schemas import (
        AuthLoginRequest,
        AuthRegisterRequest,
        AuthTokenResponse,
        AuthUser,
        Destination,
        DraftBundle,
        GeneratePlanInput,
        PersistCurrentDraftRequest,
        PersistDraftBundleRequest,
        ProfileBundle,
        SavePlanRequest,
        TripHistoryItem,
    )
    from app.services.planner import format_date_range, generate_plan

app = FastAPI(title="Travel Planning Assistant API", version="0.2.0")
security = HTTPBearer(auto_error=False)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


def to_auth_user(user: User) -> AuthUser:
    return AuthUser(id=user.id, username=user.username)


def validate_credentials(username: str, password: str) -> tuple[str, str]:
    normalized = normalize_username(username)
    if len(normalized) < 3 or len(normalized) > 32:
        raise HTTPException(status_code=400, detail="Username must be between 3 and 32 characters.")
    if len(password) < 6 or len(password) > 128:
        raise HTTPException(status_code=400, detail="Password must be between 6 and 128 characters.")
    return normalized, password


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Unauthorized")

    session = get_session(db, credentials.credentials)
    if session is None:
        raise HTTPException(status_code=401, detail="Session expired or invalid")

    user = db.get(User, session.user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")

    return user


@app.get("/api/health")
def health() -> dict:
    return {"ok": True, "service": "travel-backend-python"}


@app.post("/api/auth/register", response_model=AuthTokenResponse)
def register(payload: AuthRegisterRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    username, password = validate_credentials(payload.username, payload.password)
    if get_user_by_username(db, username):
        raise HTTPException(status_code=409, detail="Username already exists")

    user = create_user(db, username, password)
    ensure_seed_data(db, user.id)
    session = issue_session_token(db, user.id)
    return AuthTokenResponse(token=session.token, user=to_auth_user(user))


@app.post("/api/auth/login", response_model=AuthTokenResponse)
def login(payload: AuthLoginRequest, db: Session = Depends(get_db)) -> AuthTokenResponse:
    username, password = validate_credentials(payload.username, payload.password)
    user = get_user_by_username(db, username)
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    ensure_seed_data(db, user.id)
    session = issue_session_token(db, user.id)
    return AuthTokenResponse(token=session.token, user=to_auth_user(user))


@app.get("/api/auth/me", response_model=AuthUser)
def me(current_user: User = Depends(get_current_user)) -> AuthUser:
    return to_auth_user(current_user)


@app.post("/api/auth/logout", status_code=204)
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> Response:
    if credentials and credentials.scheme.lower() == "bearer":
        delete_session(db, credentials.credentials)
    return Response(status_code=204)


@app.get("/api/travel/destinations", response_model=list[Destination])
def fetch_destinations(current_user: User = Depends(get_current_user)) -> list[Destination]:
    return destinations


@app.get("/api/travel/quick-filters", response_model=list[str])
def fetch_quick_filters(current_user: User = Depends(get_current_user)) -> list[str]:
    return quick_filters


@app.get("/api/travel/drafts/bundle", response_model=DraftBundle)
def fetch_draft_bundle(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DraftBundle:
    drafts, active_draft_id = get_draft_bundle(db, current_user.id)
    return DraftBundle(drafts=drafts, activeDraftId=active_draft_id)


@app.get("/api/travel/profile", response_model=ProfileBundle)
def fetch_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProfileBundle:
    history = get_history(db, current_user.id)
    return ProfileBundle(tags=profile_tags, history=history)


@app.post("/api/travel/plans/generate")
def create_plan(
    payload: GeneratePlanInput,
    current_user: User = Depends(get_current_user),
):
    try:
        return generate_plan(payload)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@app.post("/api/travel/plans/save", response_model=list[TripHistoryItem])
def save_plan(
    payload: SavePlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[TripHistoryItem]:
    date_range = format_date_range(payload.plan.startDate, len(payload.plan.dayPlans))
    return save_plan_history(db, current_user.id, payload.plan, date_range)


@app.put("/api/travel/drafts/bundle", status_code=204)
def update_draft_bundle(
    payload: PersistDraftBundleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    persist_draft_bundle(db, current_user.id, payload.drafts, payload.activeDraftId)
    return Response(status_code=204)


@app.put("/api/travel/drafts/current", status_code=204)
def update_current_draft(
    payload: PersistCurrentDraftRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    persist_current_draft(db, current_user.id, payload.plan)
    return Response(status_code=204)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=False)
