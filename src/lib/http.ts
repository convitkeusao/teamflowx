import type { HttpErrorResponse } from "@/types/api-contracts"

export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const sessionEvents = new EventTarget()

export type OAuthProvider = 'github' | 'google';

export function getOAuthUrl(provider: OAuthProvider): string {
  return `${API_ORIGIN}/auth/oauth/${provider}`
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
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
      .then((response) => {
        if (response.ok) {
          sessionGeneration += 1
          return true
        }
        if (response.status === 401) return false
        throw new ApiError('Không thể làm mới phiên. Vui lòng thử lại.', response.status)
      })
      .finally(() => { refreshInFlight = null })
  }
  return refreshInFlight
}

function isHttpErrorResponse(value: unknown): value is HttpErrorResponse {
  return typeof value === "object" && value !== null
    && "statusCode" in value && typeof value.statusCode === "number"
    && "message" in value && typeof value.message === "string"
    && "error" in value && typeof value.error === "string"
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
  let response: Response
  const generation = sessionGeneration
  try {
    response = await fetch(`${API_ORIGIN}${path}`, request)
    if (response.status === 401 && refreshOnUnauthorized && !NO_REFRESH_PATHS.has(path.split(/[?#]/, 1)[0])) {
      request.signal?.throwIfAborted()
      if (generation !== sessionGeneration || await refreshSession()) {
        request.signal?.throwIfAborted()
        response = await fetch(`${API_ORIGIN}${path}`, request)
      }
    }
  } catch (error) {
    if (error instanceof ApiError || request.signal?.aborted) throw error
    throw new Error(`Không thể kết nối API tại ${API_ORIGIN}. Hãy kiểm tra backend và cấu hình VITE_API_URL.`)
  }

  const payload: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)
  if (!response.ok) {
    if (isHttpErrorResponse(payload)) throw new ApiError(payload.message, response.status)
    const data = payload && typeof payload === 'object' ? payload as { message?: unknown; error?: string } : null
    const raw = data?.message
    const message = Array.isArray(raw) ? raw.join(' ') : typeof raw === 'string' ? raw : data?.error
    throw new ApiError(message || `Yêu cầu thất bại (${response.status}).`, response.status)
  }
  if (path === '/auth/logout') sessionEvents.dispatchEvent(new Event('logout'))
  return payload as T
}
