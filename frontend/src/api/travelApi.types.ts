import type { Destination, ItineraryPlan, PlanFormInput, TripHistoryItem } from '../types/travel'

export type DraftBundle = {
  drafts: ItineraryPlan[]
  activeDraftId: string
}

export type ProfileBundle = {
  tags: string[]
  history: TripHistoryItem[]
}

export interface TravelApi {
  fetchDestinations: () => Promise<Destination[]>
  fetchQuickFilters: () => Promise<string[]>
  fetchDraftBundle: () => Promise<DraftBundle>
  fetchProfile: () => Promise<ProfileBundle>
  generatePlan: (input: PlanFormInput) => Promise<ItineraryPlan>
  savePlan: (plan: ItineraryPlan, currentHistory: TripHistoryItem[]) => Promise<TripHistoryItem[]>
  persistDraftBundle: (drafts: ItineraryPlan[], activeDraftId: string) => Promise<void>
  persistDraft: (plan: ItineraryPlan) => Promise<void>
}
