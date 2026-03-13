import { runtimeConfig } from '../config/runtime'
import { getAuthToken } from '../lib/authStorage'

type HttpOptions = RequestInit & {
  timeoutMs?: number
  withAuth?: boolean
}

const joinUrl = (baseUrl: string, path: string): string => {
  if (/^https?:\/\//.test(path)) {
    return path
  }
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const normalizedPath = path.replace(/^\/+/, '')
  return `${normalizedBase}/${normalizedPath}`
}

export const requestJson = async <T>(path: string, options: HttpOptions = {}): Promise<T> => {
  const controller = new AbortController()
  const timeout = window.setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? runtimeConfig.remoteTimeoutMs,
  )
  const authToken = options.withAuth === false ? '' : getAuthToken()

  try {
    const response = await fetch(joinUrl(runtimeConfig.apiBaseUrl, path), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers ?? {}),
      },
      signal: controller.signal,
    })

    if (!response.ok) {
      const message = await response.text()
      throw new Error(`HTTP ${response.status}: ${message || '请求失败'}`)
    }

    if (response.status === 204) {
      return undefined as T
    }

    return (await response.json()) as T
  } finally {
    window.clearTimeout(timeout)
  }
}
