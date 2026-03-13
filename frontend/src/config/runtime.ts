type ApiMode = 'mock' | 'remote'

const parseApiMode = (value: string | undefined): ApiMode => {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'remote') {
    return 'remote'
  }
  return 'mock'
}

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (!value) {
    return fallback
  }
  const normalized = value.trim().toLowerCase()
  if (normalized === 'true' || normalized === '1') {
    return true
  }
  if (normalized === 'false' || normalized === '0') {
    return false
  }
  return fallback
}

const parseNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value)
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed
  }
  return fallback
}

export const runtimeConfig = {
  apiMode: parseApiMode(import.meta.env.VITE_API_MODE as string | undefined),
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '/api',
  remoteTimeoutMs: parseNumber(import.meta.env.VITE_REMOTE_TIMEOUT_MS as string | undefined, 8000),
  remoteFallbackToMock: parseBoolean(
    import.meta.env.VITE_REMOTE_FALLBACK_TO_MOCK as string | undefined,
    true,
  ),
}
