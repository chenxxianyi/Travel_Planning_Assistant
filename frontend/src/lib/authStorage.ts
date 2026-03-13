import { readJSON, writeJSON } from './storage'
import type { AuthUser } from '../types/auth'

const AUTH_TOKEN_KEY = 'travel_assistant_auth_token_v1'
const AUTH_USER_KEY = 'travel_assistant_auth_user_v1'

export const getAuthToken = (): string => readJSON<string>(AUTH_TOKEN_KEY, '')

export const getAuthUser = (): AuthUser | null => readJSON<AuthUser | null>(AUTH_USER_KEY, null)

export const setAuthSession = (token: string, user: AuthUser): void => {
  writeJSON(AUTH_TOKEN_KEY, token)
  writeJSON(AUTH_USER_KEY, user)
}

export const clearAuthSession = (): void => {
  if (typeof window === 'undefined') {
    return
  }
  window.localStorage.removeItem(AUTH_TOKEN_KEY)
  window.localStorage.removeItem(AUTH_USER_KEY)
}
