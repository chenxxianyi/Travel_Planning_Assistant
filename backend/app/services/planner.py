import logging
from datetime import datetime, timedelta
from typing import Any

from ..config import settings
from ..mock_data import day_plans_template
from ..schemas import BudgetItem, DayActivity, DayPlan, GeneratePlanInput, ItineraryPlan
from .llm_planner import request_structured_plan

logger = logging.getLogger(__name__)


def to_date_label(value: datetime, separator: str) -> str:
    return value.strftime(f"%Y{separator}%m{separator}%d")


def get_end_date(start_date: str, days: int) -> str:
    base = datetime.strptime(start_date, "%Y-%m-%d")
    end = base + timedelta(days=max(days - 1, 0))
    return to_date_label(end, "-")


def format_date_range(start_date: str, days: int) -> str:
    base = datetime.strptime(start_date, "%Y-%m-%d")
    end = base + timedelta(days=max(days - 1, 0))
    return f"{to_date_label(base, '.')} - {to_date_label(end, '.')}"


def create_budget_summary(budget: int) -> list[BudgetItem]:
    total = max(500, round(budget))
    return [
        BudgetItem(name="Transport", value=round(total * 0.25)),
        BudgetItem(name="Stay", value=round(total * 0.4)),
        BudgetItem(name="Meals", value=round(total * 0.2)),
        BudgetItem(name="Tickets & Experiences", value=round(total * 0.15)),
    ]


def create_day_plans(destination: str, days: int) -> list[DayPlan]:
    limit = max(1, min(days, 14))
    plans: list[DayPlan] = []

    for idx in range(limit):
        day = idx + 1
        template = day_plans_template[idx % len(day_plans_template)]
        plans.append(
            DayPlan(
                id=day,
                day=day,
                title=f"Day {day}: {destination}",
                activities=[activity.model_copy(deep=True) for activity in template.activities],
            )
        )
    return plans


def _normalize_day_plans(raw_day_plans: Any, destination: str, days: int) -> list[DayPlan]:
    if not isinstance(raw_day_plans, list):
        return create_day_plans(destination, days)

    plans: list[DayPlan] = []
    for idx in range(days):
        day = idx + 1
        row = raw_day_plans[idx] if idx < len(raw_day_plans) and isinstance(raw_day_plans[idx], dict) else {}

        title = str(row.get("title", "")).strip() or f"Day {day}: {destination}"
        raw_activities = row.get("activities")
        activities: list[DayActivity] = []

        if isinstance(raw_activities, list):
            for activity_idx, item in enumerate(raw_activities, start=1):
                if not isinstance(item, dict):
                    continue
                time = str(item.get("time", "")).strip() or "09:00"
                name = str(item.get("name", "")).strip()
                location = str(item.get("location", "")).strip() or destination
                if not name:
                    continue
                activities.append(
                    DayActivity(
                        id=activity_idx,
                        time=time,
                        name=name,
                        location=location,
                    )
                )

        if not activities:
            template = day_plans_template[idx % len(day_plans_template)]
            activities = [
                DayActivity(
                    id=activity_idx + 1,
                    time=activity.time,
                    name=activity.name,
                    location=activity.location,
                )
                for activity_idx, activity in enumerate(template.activities)
            ]

        plans.append(
            DayPlan(
                id=day,
                day=day,
                title=title,
                activities=activities[:8],
            )
        )

    return plans


def _normalize_budget_summary(raw_budget_summary: Any, budget: int) -> list[BudgetItem]:
    if not isinstance(raw_budget_summary, list):
        return create_budget_summary(budget)

    items: list[BudgetItem] = []
    for item in raw_budget_summary:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name", "")).strip()
        value = item.get("value")
        if not name or not isinstance(value, (int, float)):
            continue
        items.append(BudgetItem(name=name, value=max(0, round(value))))

    if not items or all(item.value == 0 for item in items):
        return create_budget_summary(budget)

    return items[:8]


def _build_plan_from_llm(payload: GeneratePlanInput, llm_result: dict[str, Any]) -> ItineraryPlan:
    destination = str(llm_result.get("destination", payload.destination)).strip() or payload.destination.strip()
    days = max(1, min(payload.days, 14))

    day_plans = _normalize_day_plans(llm_result.get("dayPlans"), destination, days)
    budget_summary = _normalize_budget_summary(llm_result.get("budgetSummary"), payload.budget)

    return ItineraryPlan(
        id=f"draft-{int(datetime.now().timestamp() * 1000)}",
        destination=destination,
        startDate=payload.startDate,
        endDate=get_end_date(payload.startDate, days),
        pace=str(llm_result.get("pace", payload.pace)).strip() or payload.pace.strip() or "Balanced",
        dayPlans=day_plans,
        budgetSummary=budget_summary,
    )


def _generate_template_plan(payload: GeneratePlanInput) -> ItineraryPlan:
    destination = payload.destination.strip() or "Untitled itinerary"
    days = max(1, min(payload.days, 14))
    start_date = payload.startDate
    pace = payload.pace.strip() or "Balanced"

    return ItineraryPlan(
        id=f"draft-{int(datetime.now().timestamp() * 1000)}",
        destination=destination,
        startDate=start_date,
        endDate=get_end_date(start_date, days),
        pace=pace,
        dayPlans=create_day_plans(destination, days),
        budgetSummary=create_budget_summary(payload.budget),
    )


def generate_plan(payload: GeneratePlanInput) -> ItineraryPlan:
    if settings.openai_api_key:
        try:
            llm_result = request_structured_plan(
                api_key=settings.openai_api_key,
                model=settings.openai_model,
                base_url=settings.openai_base_url,
                responses_path=settings.openai_responses_path,
                reasoning_effort=settings.openai_reasoning_effort,
                disable_response_storage=settings.openai_disable_response_storage,
                timeout_sec=settings.openai_timeout_sec,
                max_retries=settings.openai_max_retries,
                retry_backoff_sec=settings.openai_retry_backoff_sec,
                destination=payload.destination,
                start_date=payload.startDate,
                days=max(1, min(payload.days, 14)),
                budget=payload.budget,
                pace=payload.pace,
            )
            return _build_plan_from_llm(payload, llm_result)
        except Exception as exc:
            logger.warning("LLM planning failed, fallback to template: %s", exc)
            if not settings.openai_fallback_to_template:
                raise ValueError(f"LLM generation failed: {exc}") from exc

    return _generate_template_plan(payload)
