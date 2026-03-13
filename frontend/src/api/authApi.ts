import { runtimeConfig } from '../config/runtime'
import { clearAuthSession, getAuthToken, getAuthUser, setAuthSession } from '../lib/authStorage'
import { readJSON, writeJSON } from '../lib/storage'
import type { AuthTokenResponse, AuthUser } from '../types/auth'
import { requestJson } from './httpClient'

type AuthApi = {
  register: (username: string, password: string) => Promise<AuthTokenResponse>
  login: (username: string, password: string) => Promise<AuthTokenResponse>
  me: () => Promise<AuthUser>
  logout: () => Promise<void>
}

type MockUser = AuthUser & {
  password: string
}

const MOCK_USERS_KEY = 'travel_assistant_mock_users_v1'

const normalizeUsername = (value: string): string => value.trim().toLowerCase()

const getMockUsers = (): MockUser[] => readJSON<MockUser[]>(MOCK_USERS_KEY, [])

const saveMockUsers = (users: MockUser[]): void => {
  writeJSON(MOCK_USERS_KEY, users)
}

const createMockAuthApi = (): AuthApi => ({
  async register(username: string, password: string) {
    const normalized = normalizeUsername(username)
    const users = getMockUsers()
    if (users.some((item) => item.username === normalized)) {
      throw new Error('Username already exists')
    }

    const nextUser: MockUser = {
      id: users.reduce((max, item) => Math.max(max, item.id), 0) + 1,
      username: normalized,
      password,
    }
    users.push(nextUser)
    saveMockUsers(users)

    const token = `mock-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const safeUser: AuthUser = { id: nextUser.id, username: nextUser.username }
    setAuthSession(token, safeUser)
    return { token, user: safeUser }
  },

  async login(username: string, password: string) {
    const normalized = normalizeUsername(username)
    const users = getMockUsers()
    const matched = users.find((item) => item.username === normalized && item.password === password)
    if (!matched) {
      throw new Error('Invalid username or password')
    }

    const token = `mock-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const safeUser: AuthUser = { id: matched.id, username: matched.username }
    setAuthSession(token, safeUser)
    return { token, user: safeUser }
  },

  async me() {
    const token = getAuthToken()
    const user = getAuthUser()
    if (!token || !user) {
      throw new Error('Unauthorized')
    }
    return user
  },

  async logout() {
    clearAuthSession()
  },
})

const remoteAuthApi: AuthApi = {
  async register(username, password) {
    return requestJson<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
      withAuth: false,
    })
  },

  async login(username, password) {
    return requestJson<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
      withAuth: false,
    })
  },

  async me() {
    return requestJson<AuthUser>('/auth/me', {
      method: 'GET',
    })
  },

  async logout() {
    await requestJson<void>('/auth/logout', {
      method: 'POST',
    })
  },
}

export const authApi: AuthApi = runtimeConfig.apiMode === 'mock' ? createMockAuthApi() : remoteAuthApi
