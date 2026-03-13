import { defineStore } from 'pinia'
import { authApi } from '../api/authApi'
import { clearAuthSession, getAuthToken, getAuthUser, setAuthSession } from '../lib/authStorage'
import type { AuthUser } from '../types/auth'

type AuthState = {
  initialized: boolean
  loading: boolean
  token: string
  user: AuthUser | null
  error: string
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    initialized: false,
    loading: false,
    token: '',
    user: null,
    error: '',
  }),

  getters: {
    isAuthenticated(state): boolean {
      return Boolean(state.token && state.user)
    },
  },

  actions: {
    async initialize() {
      if (this.initialized) {
        return
      }
      this.token = getAuthToken()
      this.user = getAuthUser()

      if (!this.token || !this.user) {
        this.clearSession()
        this.initialized = true
        return
      }

      try {
        const me = await authApi.me()
        this.user = me
        setAuthSession(this.token, me)
      } catch {
        this.clearSession()
      } finally {
        this.initialized = true
      }
    },

    async register(username: string, password: string) {
      this.loading = true
      this.error = ''
      try {
        const result = await authApi.register(username, password)
        this.token = result.token
        this.user = result.user
        setAuthSession(result.token, result.user)
        return true
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Register failed'
        return false
      } finally {
        this.loading = false
      }
    },

    async login(username: string, password: string) {
      this.loading = true
      this.error = ''
      try {
        const result = await authApi.login(username, password)
        this.token = result.token
        this.user = result.user
        setAuthSession(result.token, result.user)
        return true
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Login failed'
        return false
      } finally {
        this.loading = false
      }
    },

    async logout() {
      try {
        if (this.token) {
          await authApi.logout()
        }
      } finally {
        this.clearSession()
      }
    },

    clearSession() {
      this.token = ''
      this.user = null
      this.error = ''
      clearAuthSession()
    },
  },
})
