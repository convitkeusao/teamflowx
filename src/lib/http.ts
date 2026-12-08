import { ApiError, responseError } from "./api-error"

export { ApiError } from "./api-error"

export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const sessionEvents = new EventTarget()

export type OAuthProvider = 'github' | 'google';

export function getOAuthUrl(provider: OAuthProvider): string {
  return `${API_ORIGIN}/auth/oauth/${provider}`
}

export type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  refreshOnUnauthorized?: boolean
}

const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/login/verify-otp',
  '/auth/mfa/verify',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-token',
  '/auth/resend-token',
])

let refreshInFlight: Promise<boolean> | null = null
let sessionGeneration = 0

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_ORIGIN}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (response) => {
        if (response.ok) {
          sessionGeneration += 1
          return true
        }
        if (response.status === 401) return false
        throw responseError(response.status, await readResponse(response))
      })
      .finally(() => { refreshInFlight = null })
  }
  return refreshInFlight
}

async function readResponse(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch (cause) {
    if (!response.ok) return undefined
    throw new ApiError('Máy chủ trả dữ liệu không hợp lệ. Vui lòng thử lại.', 'PARSING_ERROR', { cause })
  }
}

export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body: payloadBody, refreshOnUnauthorized = true, ...requestOptions } = options
  const headers = new Headers(requestOptions.headers)
  let body: BodyInit | undefined
  if (payloadBody !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(payloadBody)
  }

  const request: RequestInit = {
    ...requestOptions,
    headers,
    body,
    credentials: 'include',
  }
  const generation = sessionGeneration
  try {
    let response = await fetch(`${API_ORIGIN}${path}`, request)
    if (response.status === 401 && refreshOnUnauthorized && !NO_REFRESH_PATHS.has(path.split(/[?#]/, 1)[0])) {
      request.signal?.throwIfAborted()
      if (generation !== sessionGeneration || await refreshSession()) {
        request.signal?.throwIfAborted()
        void response.body?.cancel().catch(() => undefined)
        response = await fetch(`${API_ORIGIN}${path}`, request)
      }
    }
    const payload = await readResponse(response)
    if (!response.ok) throw responseError(response.status, payload)
    if (path === '/auth/logout') sessionEvents.dispatchEvent(new Event('logout'))
    return payload as T
  } catch (error) {
    if (error instanceof ApiError || request.signal?.aborted) throw error
    throw new ApiError('Không thể kết nối với máy chủ. Vui lòng thử lại.', 'FETCH_ERROR', { cause: error })
  }
}
