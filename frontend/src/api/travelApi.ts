import { runtimeConfig } from '../config/runtime'
import { mockTravelApi } from './providers/mockTravelApi'
import { remoteTravelApi } from './providers/remoteTravelApi'
import type { TravelApi } from './travelApi.types'

const warnFallback = (method: keyof TravelApi, error: unknown) => {
  const message = error instanceof Error ? error.message : 'unknown error'
  console.warn(`[travelApi] remote ${String(method)} failed, fallback to mock: ${message}`)
}

const isAuthError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false
  }
  return /HTTP 401|HTTP 403|Unauthorized|Session expired/i.test(error.message)
}

const createResilientRemoteApi = (): TravelApi => {
  const withFallback = async <K extends keyof TravelApi>(
    method: K,
    ...args: Parameters<TravelApi[K]>
  ): Promise<Awaited<ReturnType<TravelApi[K]>>> => {
    try {
      const remoteMethod = remoteTravelApi[method] as (...params: Parameters<TravelApi[K]>) => Promise<
        Awaited<ReturnType<TravelApi[K]>>
      >
      return await remoteMethod(...args)
    } catch (error) {
      if (isAuthError(error)) {
        throw error
      }
      warnFallback(method, error)
      const mockMethod = mockTravelApi[method] as (...params: Parameters<TravelApi[K]>) => Promise<
        Awaited<ReturnType<TravelApi[K]>>
      >
      return mockMethod(...args)
    }
  }

  return {
    fetchDestinations: () => withFallback('fetchDestinations'),
    fetchQuickFilters: () => withFallback('fetchQuickFilters'),
    fetchDraftBundle: () => withFallback('fetchDraftBundle'),
    fetchProfile: () => withFallback('fetchProfile'),
    generatePlan: (input) => withFallback('generatePlan', input),
    savePlan: (plan, currentHistory) => withFallback('savePlan', plan, currentHistory),
    persistDraftBundle: (drafts, activeDraftId) => withFallback('persistDraftBundle', drafts, activeDraftId),
    persistDraft: (plan) => withFallback('persistDraft', plan),
  }
}

const selectApi = (): TravelApi => {
  if (runtimeConfig.apiMode === 'mock') {
    return mockTravelApi
  }

  if (runtimeConfig.remoteFallbackToMock) {
    return createResilientRemoteApi()
  }

  return remoteTravelApi
}

export const travelApi = selectApi()
