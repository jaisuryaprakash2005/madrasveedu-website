import { getMockResponse } from './mockData'

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '')
const IS_STATIC_DEMO = !API_BASE && typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
const TOKEN_KEY = 'mv_token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage unavailable (private mode) — session simply won't persist
  }
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Query = Record<string, string | number | boolean | undefined | null>

export function toQuery(params: Query): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

/** Calls MV-Website/backend. Body may be a plain object (sent as JSON) or FormData. */
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let body: BodyInit | undefined
  if (options.body instanceof FormData) body = options.body
  else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  const method = options.method ?? 'GET'
  if (IS_STATIC_DEMO) {
    const mock = getMockResponse(path, method, options.body)
    if (mock !== undefined) return mock as T
    if (path.startsWith('/auth/')) {
      throw new ApiError(404, 'Demo mode — no backend connected')
    }
  }
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api${path}`, { method, headers, body })
  } catch {
    const mock = getMockResponse(path, method, options.body)
    if (mock !== undefined) return mock as T
    throw new ApiError(0, 'Unable to reach the server. Please check your connection.')
  }
  const data = (await res.json().catch(() => ({}))) as { message?: string }
  if (!res.ok) {
    if (res.status === 404 || res.status === 405 || res.status >= 500) {
      const mock = getMockResponse(path, method, options.body)
      if (mock !== undefined) return mock as T
    }
    if (res.status === 401) setToken(null)
    const fallback =
      res.status >= 500
        ? 'Backend server is unavailable. Please make sure MV-Website backend is running.'
        : res.status === 404 || res.status === 405
        ? 'Backend API is not connected (404). Make sure MV-Website backend is running or VITE_API_URL is set.'
        : `Request failed (${res.status})`
    throw new ApiError(res.status, data.message ?? fallback)
  }
  return data as T
}

/** Uploaded images are stored as "/uploads/…" paths served by the backend. */
export const imageUrl = (path: string) =>
  !path || path.startsWith('http') || path.startsWith('data:') ? path : `${API_BASE}${path}`
