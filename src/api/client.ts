const API_BASE = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? '' : 'https://api.banana404.top')

interface Envelope<T> {
  code: number
  msg?: string
  data?: T
}

export class ApiError extends Error {
  readonly code: number

  constructor(message: string, code = 0) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export function apiBaseUrl() {
  return API_BASE
}

export async function api<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}/api/v1${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal ?? AbortSignal.timeout(options.timeoutMs ?? 25_000)
    })
  } catch (error) {
    const name = (error as Error)?.name
    if (name === 'TimeoutError' || name === 'AbortError') {
      throw new ApiError('后端有点慢，稍后再试一次。')
    }
    throw new ApiError('连不上服务器，检查一下网络。')
  }

  let payload: Envelope<T> | null = null
  try {
    payload = (await response.json()) as Envelope<T>
  } catch {
    payload = null
  }

  if (!payload || payload.code !== 200) {
    throw new ApiError(payload?.msg || `请求失败（${response.status}）`, payload?.code ?? response.status)
  }

  return payload.data as T
}
