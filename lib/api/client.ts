import { getAccessToken, refreshAccessToken, handleSessionExpired } from "./auth"

export interface ApiError {
  statusCode: number
  message: string
  error?: string
  code?: string
  details?: Record<string, unknown>
}

export class ApiClientError extends Error {
  constructor(
    public statusCode: number,
    public code: string | undefined,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message)
    this.name = "ApiClientError"
  }
}

// [proprietary]
async function handleResponse<T>(_response: Response): Promise<T> {
  // [proprietary]
  throw new Error("Not implemented")
}

function buildHeaders(_custom?: HeadersInit): Headers {
  // [proprietary]
  return new Headers()
}

function buildUrl(_path: string, _params?: Record<string, string | number | boolean | undefined>): string {
  // [proprietary]
  return ""
}

async function request<T>(
  _method: string,
  _path: string,
  _options?: {
    body?: unknown
    params?: Record<string, string | number | boolean | undefined>
    headers?: HeadersInit
    signal?: AbortSignal
  },
): Promise<T> {
  // [proprietary]
  throw new Error("Not implemented")
}

export const api = {
  get<T>(path: string, options?: { params?: Record<string, string | number | boolean | undefined>; signal?: AbortSignal }): Promise<T> {
    return request<T>("GET", path, options)
  },
  post<T>(path: string, body?: unknown, options?: { signal?: AbortSignal }): Promise<T> {
    return request<T>("POST", path, { body, ...options })
  },
  put<T>(path: string, body?: unknown, options?: { signal?: AbortSignal }): Promise<T> {
    return request<T>("PUT", path, { body, ...options })
  },
  patch<T>(path: string, body?: unknown, options?: { signal?: AbortSignal }): Promise<T> {
    return request<T>("PATCH", path, { body, ...options })
  },
  delete<T>(path: string, options?: { signal?: AbortSignal }): Promise<T> {
    return request<T>("DELETE", path, options)
  },
}

// Suppress unused import warnings — these are used by the proprietary implementation
void getAccessToken
void refreshAccessToken
void handleSessionExpired
