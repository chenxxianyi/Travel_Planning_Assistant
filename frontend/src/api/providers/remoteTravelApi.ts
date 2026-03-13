import { requestJson } from '../httpClient'
import type { TravelApi } from '../travelApi.types'

export const remoteTravelApi: TravelApi = {
  async fetchDestinations() {
    return requestJson('/travel/destinations', {
      method: 'GET',
    })
  },

  async fetchQuickFilters() {
    return requestJson('/travel/quick-filters', {
      method: 'GET',
    })
  },

  async fetchDraftBundle() {
    return requestJson('/travel/drafts/bundle', {
      method: 'GET',
    })
  },

  async fetchProfile() {
    return requestJson('/travel/profile', {
      method: 'GET',
    })
  },

  async generatePlan(input) {
    return requestJson('/travel/plans/generate', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  async savePlan(plan, currentHistory) {
    return requestJson('/travel/plans/save', {
      method: 'POST',
      body: JSON.stringify({ plan, currentHistory }),
    })
  },

  async persistDraftBundle(drafts, activeDraftId) {
    await requestJson('/travel/drafts/bundle', {
      method: 'PUT',
      body: JSON.stringify({ drafts, activeDraftId }),
    })
  },

  async persistDraft(plan) {
    await requestJson('/travel/drafts/current', {
      method: 'PUT',
      body: JSON.stringify({ plan }),
    })
  },
}
