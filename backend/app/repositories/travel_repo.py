from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..mock_data import create_default_plan, initial_history
from ..models import AppState, Draft, History
from ..schemas import ItineraryPlan, TripHistoryItem


def draft_to_schema(row: Draft) -> ItineraryPlan:
    return ItineraryPlan(
        id=row.id,
        destination=row.destination,
        startDate=row.start_date,
        endDate=row.end_date,
        pace=row.pace,
        dayPlans=row.day_plans or [],
        budgetSummary=row.budget_summary or [],
    )


def history_to_schema(row: History) -> TripHistoryItem:
    return TripHistoryItem(
        id=row.id,
        destination=row.destination,
        dateRange=row.date_range,
        budget=row.budget,
        status=row.status,
        tag=row.tag,
    )


def upsert_draft(db: Session, user_id: int, plan: ItineraryPlan) -> None:
    row = db.get(Draft, (user_id, plan.id))
    if row is None:
        row = Draft(user_id=user_id, id=plan.id)

    row.destination = plan.destination
    row.start_date = plan.startDate
    row.end_date = plan.endDate
    row.pace = plan.pace
    row.day_plans = [item.model_dump() for item in plan.dayPlans]
    row.budget_summary = [item.model_dump() for item in plan.budgetSummary]
    db.merge(row)


def set_active_draft(db: Session, user_id: int, draft_id: str) -> None:
    state = db.get(AppState, user_id)
    if state is None:
        state = AppState(user_id=user_id, active_draft_id=draft_id)
    else:
        state.active_draft_id = draft_id
    db.merge(state)


def ensure_seed_data(db: Session, user_id: int) -> None:
    has_draft = db.execute(select(Draft.id).where(Draft.user_id == user_id).limit(1)).first()
    if not has_draft:
        default_plan = create_default_plan()
        upsert_draft(db, user_id, default_plan)
        set_active_draft(db, user_id, default_plan.id)

    has_history = db.execute(select(History.id).where(History.user_id == user_id).limit(1)).first()
    if not has_history:
        for item in initial_history:
            db.add(
                History(
                    user_id=user_id,
                    destination=item.destination,
                    date_range=item.dateRange,
                    budget=item.budget,
                    status=item.status,
                    tag=item.tag,
                )
            )

    state = db.get(AppState, user_id)
    if state is None:
        first_draft = (
            db.execute(
                select(Draft)
                .where(Draft.user_id == user_id)
                .order_by(Draft.updated_at.desc())
            ).scalar_one_or_none()
        )
        if first_draft:
            set_active_draft(db, user_id, first_draft.id)

    db.commit()


def get_draft_bundle(db: Session, user_id: int) -> tuple[list[ItineraryPlan], str]:
    ensure_seed_data(db, user_id)
    drafts = (
        db.execute(
            select(Draft)
            .where(Draft.user_id == user_id)
            .order_by(Draft.updated_at.desc())
        )
        .scalars()
        .all()
    )
    state = db.get(AppState, user_id)
    active_draft_id = state.active_draft_id if state else (drafts[0].id if drafts else "")

    if drafts and active_draft_id not in {item.id for item in drafts}:
        active_draft_id = drafts[0].id
        set_active_draft(db, user_id, active_draft_id)
        db.commit()

    return [draft_to_schema(item) for item in drafts], active_draft_id


def get_history(db: Session, user_id: int) -> list[TripHistoryItem]:
    ensure_seed_data(db, user_id)
    rows = (
        db.execute(
            select(History)
            .where(History.user_id == user_id)
            .order_by(History.id.desc())
            .limit(10)
        )
        .scalars()
        .all()
    )
    return [history_to_schema(item) for item in rows]


def save_plan_history(db: Session, user_id: int, plan: ItineraryPlan, date_range: str) -> list[TripHistoryItem]:
    total_budget = sum(item.value for item in plan.budgetSummary)

    db.execute(
        delete(History).where(
            History.user_id == user_id,
            History.destination == plan.destination,
        )
    )
    db.add(
        History(
            user_id=user_id,
            destination=plan.destination,
            date_range=date_range,
            budget=total_budget,
            status="Planned",
            tag="New Draft",
        )
    )
    db.commit()

    latest = (
        db.execute(
            select(History)
            .where(History.user_id == user_id)
            .order_by(History.id.desc())
            .limit(10)
        )
        .scalars()
        .all()
    )
    latest_ids = {item.id for item in latest}

    all_rows = db.execute(select(History.id).where(History.user_id == user_id)).scalars().all()
    stale_ids = [item for item in all_rows if item not in latest_ids]
    if stale_ids:
        db.execute(
            delete(History).where(
                History.user_id == user_id,
                History.id.in_(stale_ids),
            )
        )
        db.commit()

    return [history_to_schema(item) for item in latest]


def persist_draft_bundle(db: Session, user_id: int, drafts: list[ItineraryPlan], active_draft_id: str) -> None:
    if not drafts:
        default_plan = create_default_plan()
        drafts = [default_plan]
        active_draft_id = default_plan.id

    incoming_ids = {item.id for item in drafts}
    existing_ids = set(
        db.execute(select(Draft.id).where(Draft.user_id == user_id)).scalars().all()
    )
    removed_ids = existing_ids - incoming_ids
    if removed_ids:
        db.execute(
            delete(Draft).where(
                Draft.user_id == user_id,
                Draft.id.in_(removed_ids),
            )
        )

    for item in drafts:
        upsert_draft(db, user_id, item)

    if active_draft_id not in incoming_ids:
        active_draft_id = drafts[0].id
    set_active_draft(db, user_id, active_draft_id)
    db.commit()


def persist_current_draft(db: Session, user_id: int, plan: ItineraryPlan) -> None:
    upsert_draft(db, user_id, plan)
    set_active_draft(db, user_id, plan.id)
    db.commit()
