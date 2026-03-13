from typing import List

from pydantic import BaseModel, Field


class Destination(BaseModel):
    id: int
    name: str
    region: str
    rating: float
    description: str
    days: int
    image: str
    tags: List[str]


class DayActivity(BaseModel):
    id: int
    time: str
    name: str
    location: str


class DayPlan(BaseModel):
    id: int
    day: int
    title: str
    activities: List[DayActivity]


class BudgetItem(BaseModel):
    name: str
    value: int


class ItineraryPlan(BaseModel):
    id: str
    destination: str
    startDate: str
    endDate: str
    pace: str
    dayPlans: List[DayPlan]
    budgetSummary: List[BudgetItem]


class TripHistoryItem(BaseModel):
    id: int
    destination: str
    dateRange: str
    budget: int
    status: str
    tag: str


class DraftBundle(BaseModel):
    drafts: List[ItineraryPlan]
    activeDraftId: str


class ProfileBundle(BaseModel):
    tags: List[str]
    history: List[TripHistoryItem]


class GeneratePlanInput(BaseModel):
    destination: str
    startDate: str
    days: int
    budget: int
    pace: str


class SavePlanRequest(BaseModel):
    plan: ItineraryPlan
    currentHistory: List[TripHistoryItem] = Field(default_factory=list)


class PersistDraftBundleRequest(BaseModel):
    drafts: List[ItineraryPlan]
    activeDraftId: str


class PersistCurrentDraftRequest(BaseModel):
    plan: ItineraryPlan


class AuthRegisterRequest(BaseModel):
    username: str
    password: str


class AuthLoginRequest(BaseModel):
    username: str
    password: str


class AuthUser(BaseModel):
    id: int
    username: str


class AuthTokenResponse(BaseModel):
    token: str
    user: AuthUser
