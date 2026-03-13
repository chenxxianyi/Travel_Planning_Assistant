import { budgetSummary, dayPlans, destinations, profileTags, quickFilters, tripHistory } from '../../data/mockData'
import { readJSON, writeJSON } from '../../lib/storage'
import type { ItineraryPlan, PlanFormInput, TripHistoryItem } from '../../types/travel'
import type { TravelApi } from '../travelApi.types'

const PLAN_STORAGE_KEY = 'travel_assistant_plan_v1'
const HISTORY_STORAGE_KEY = 'travel_assistant_history_v1'
const DRAFTS_STORAGE_KEY = 'travel_assistant_drafts_v1'
const ACTIVE_DRAFT_ID_KEY = 'travel_assistant_active_draft_id_v1'

const wait = async (duration = 180): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, duration)
  })

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const toDateLabel = (date: Date, separator: '-' | '.'): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return [year, month, day].join(separator)
}

const getEndDate = (startDate: string, days: number): string => {
  const start = new Date(startDate)
  const end = new Date(start)
  end.setDate(start.getDate() + Math.max(days - 1, 0))
  return toDateLabel(end, '-')
}

const formatDateRange = (startDate: string, days: number): string => {
  const start = new Date(startDate)
  const end = new Date(start)
  end.setDate(start.getDate() + Math.max(days - 1, 0))
  return `${toDateLabel(start, '.')} - ${toDateLabel(end, '.')}`
}

const createBudgetSummary = (budget: number) => {
  const total = Math.max(500, Math.round(budget))
  return [
    { name: '交通', value: Math.round(total * 0.25) },
    { name: '住宿', value: Math.round(total * 0.4) },
    { name: '餐饮', value: Math.round(total * 0.2) },
    { name: '门票与体验', value: Math.round(total * 0.15) },
  ]
}

const createDayPlans = (destination: string, days: number) => {
  const limit = Math.max(1, Math.min(days, 14))

  return Array.from({ length: limit }, (_, index) => {
    const template = dayPlans[index % dayPlans.length]
    const day = index + 1
    return {
      ...template,
      id: day,
      day,
      title: `第 ${day} 天：${destination}`,
      activities: template.activities.map((item) => ({ ...item })),
    }
  })
}

const getDefaultPlan = (): ItineraryPlan => ({
  id: 'draft-default',
  destination: '京都',
  startDate: '2026-04-06',
  endDate: '2026-04-10',
  pace: '悠闲',
  dayPlans: clone(dayPlans),
  budgetSummary: clone(budgetSummary),
})

const normalizeDrafts = (drafts: ItineraryPlan[], fallback: ItineraryPlan): ItineraryPlan[] => {
  if (!Array.isArray(drafts) || drafts.length === 0) {
    return [fallback]
  }
  return drafts
}

export const mockTravelApi: TravelApi = {
  async fetchDestinations() {
    await wait()
    return clone(destinations)
  },

  async fetchQuickFilters() {
    await wait()
    return clone(quickFilters)
  },

  async fetchDraftBundle() {
    await wait()
    const fallbackPlan = readJSON<ItineraryPlan>(PLAN_STORAGE_KEY, getDefaultPlan())
    const drafts = normalizeDrafts(readJSON<ItineraryPlan[]>(DRAFTS_STORAGE_KEY, [fallbackPlan]), fallbackPlan)
    const activeDraftId = readJSON<string>(ACTIVE_DRAFT_ID_KEY, drafts[0].id)
    const safeActiveDraftId = drafts.some((item) => item.id === activeDraftId) ? activeDraftId : drafts[0].id

    return {
      drafts: clone(drafts),
      activeDraftId: safeActiveDraftId,
    }
  },

  async fetchProfile() {
    await wait()
    return {
      tags: clone(profileTags),
      history: readJSON<TripHistoryItem[]>(HISTORY_STORAGE_KEY, clone(tripHistory)),
    }
  },

  async generatePlan(input: PlanFormInput) {
    await wait(250)
    const destination = input.destination.trim()
    const days = Math.max(1, Math.min(input.days, 14))

    return {
      id: `draft-${Date.now()}`,
      destination,
      startDate: input.startDate,
      endDate: getEndDate(input.startDate, days),
      pace: input.pace,
      dayPlans: createDayPlans(destination, days),
      budgetSummary: createBudgetSummary(input.budget),
    }
  },

  async savePlan(plan: ItineraryPlan, currentHistory: TripHistoryItem[]) {
    await wait(220)
    writeJSON(PLAN_STORAGE_KEY, plan)

    const totalBudget = plan.budgetSummary.reduce((sum, item) => sum + item.value, 0)
    const entry: TripHistoryItem = {
      id: Date.now(),
      destination: plan.destination,
      dateRange: formatDateRange(plan.startDate, plan.dayPlans.length),
      budget: totalBudget,
      status: '计划中',
      tag: '新草稿',
    }

    const deduped = currentHistory.filter((item) => item.destination !== plan.destination)
    const nextHistory = [entry, ...deduped].slice(0, 10)
    writeJSON(HISTORY_STORAGE_KEY, nextHistory)
    return nextHistory
  },

  async persistDraftBundle(drafts: ItineraryPlan[], activeDraftId: string) {
    await wait(120)
    writeJSON(DRAFTS_STORAGE_KEY, drafts)
    writeJSON(ACTIVE_DRAFT_ID_KEY, activeDraftId)

    const active = drafts.find((item) => item.id === activeDraftId)
    if (active) {
      writeJSON(PLAN_STORAGE_KEY, active)
    }
  },

  async persistDraft(plan: ItineraryPlan) {
    await wait(120)
    writeJSON(PLAN_STORAGE_KEY, plan)
  },
}
