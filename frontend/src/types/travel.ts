export type Destination = {
  id: number
  name: string
  region: string
  rating: number
  description: string
  days: number
  image: string
  tags: string[]
}

export type DayActivity = {
  id: number
  time: string
  name: string
  location: string
}

export type DayPlan = {
  id: number
  day: number
  title: string
  activities: DayActivity[]
}

export type BudgetItem = {
  name: string
  value: number
}

export type ItineraryPlan = {
  id: string
  destination: string
  startDate: string
  endDate: string
  pace: string
  dayPlans: DayPlan[]
  budgetSummary: BudgetItem[]
}

export type TripHistoryItem = {
  id: number
  destination: string
  dateRange: string
  budget: number
  status: string
  tag: string
}

export type PlanFormInput = {
  destination: string
  startDate: string
  days: number
  budget: number
  pace: string
}

export type PlanFormErrors = Partial<Record<keyof PlanFormInput, string>>

export type ActivityDraftInput = {
  time: string
  name: string
  location: string
}

export type BudgetTemplateKey = 'budget' | 'balanced' | 'comfort'
