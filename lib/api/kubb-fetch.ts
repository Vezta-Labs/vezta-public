/**
 * Custom Kubb fetch client that adds auth headers, auto-retries on 401,
 * and throws on non-2xx responses (so TanStack Query handles errors properly).
 *
 * This replaces @kubb/plugin-client/clients/fetch via a webpack/turbopack alias
 * in next.config.ts, so all generated hooks use this client automatically.
 */

import { getAccessToken, refreshAccessToken, handleSessionExpired } from "./auth"

// Global config (same shape as the original Kubb client)
let _config: Record<string, unknown> = {}

export const getConfig = () => _config

export const setConfig = (config: Record<string, unknown>) => {
  _config = config
  return getConfig()
}

export const mergeConfig = (...configs: Record<string, unknown>[]) => {
  return configs.reduce<Record<string, unknown>>((merged, config) => {
    return {
      ...merged,
      ...config,
      headers: {
        ...(Array.isArray((merged as any).headers)
          ? Object.fromEntries((merged as any).headers)
          : (merged as any).headers),
        ...(Array.isArray((config as any).headers)
          ? Object.fromEntries((config as any).headers)
          : (config as any).headers),
      },
    }
  }, {})
}

export class ApiResponseError extends Error {
  status: number
  statusText: string
  body: unknown
  code?: string
  details?: Record<string, unknown>

  constructor(status: number, statusText: string, body: unknown) {
    const parsed = (body && typeof body === "object" ? body : {}) as {
      code?: string
      message?: string
      details?: Record<string, unknown>
    }
    super(parsed.message || `API Error: ${status} ${statusText}`)
    this.name = "ApiResponseError"
    this.status = status
    this.statusText = statusText
    this.body = body
    this.code = parsed.code
    this.details = parsed.details
  }
}

async function doFetch(config: Record<string, unknown>) {
  const normalizedParams = new URLSearchParams()
  const params = config.params as Record<string, unknown> | undefined
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        normalizedParams.append(key, value === null ? "null" : String(value))
      }
    })
  }

  let targetUrl = [config.baseURL, config.url].filter(Boolean).join("")
  if (params) targetUrl += `?${normalizedParams}`

  // Inject auth header from in-memory token
  const token = getAccessToken()
  const hasBody = config.data !== undefined && config.data !== null
  const headers: Record<string, string> = {
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
    ...((config.headers as Record<string, string>) || {}),
  }
  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`
  }

  const response = await fetch(targetUrl, {
    credentials: (config.credentials as RequestCredentials) || "include",
    method: ((config.method as string) || "GET").toUpperCase(),
    body:
      config.data instanceof FormData
        ? config.data
        : config.data
          ? JSON.stringify(config.data)
          : undefined,
    signal: config.signal as AbortSignal | undefined,
    headers,
    cache: (config.cache as RequestCache | undefined) ?? "default",
  })

  return response
}

const client = async (paramsConfig: Record<string, unknown>) => {
  const config = mergeConfig(getConfig(), paramsConfig)

  let response = await doFetch(config)

  // Auto-retry on 401: refresh the access token and retry once
  if (response.status === 401) {
    let refreshedUser: Awaited<ReturnType<typeof refreshAccessToken>>
    try {
      refreshedUser = await refreshAccessToken()
    } catch (err) {
      if (err instanceof Error && err.message === "RATE_LIMITED") {
        throw new ApiResponseError(429, "Too Many Requests", { code: "RATE_LIMITED", message: "Too many requests. Please try again later." })
      }
      throw err
    }
    if (refreshedUser) {
      // Re-merge config so the new token is picked up via getAccessToken()
      const retryConfig = mergeConfig(getConfig(), paramsConfig)
      response = await doFetch(retryConfig)
    } else {
      // Refresh failed — session is broken, redirect to login.
      handleSessionExpired()
      throw new ApiResponseError(401, "Session Expired", { code: "SESSION_EXPIRED" })
    }
  }

  const isNoContent = [204, 205, 304].includes(response.status)
  const data = isNoContent || !response.body ? {} : await response.json()

  // Throw on non-2xx so TanStack Query properly handles errors
  if (!response.ok) {
    throw new ApiResponseError(response.status, response.statusText, data)
  }

  return {
    data,
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  }
}

client.getConfig = getConfig
client.setConfig = setConfig

export { client }
export default client

// Standalone type re-exports needed by generated Kubb code.
// Defined inline (not re-exported from @kubb/plugin-client) because tsconfig
// paths maps @kubb/plugin-client/clients/fetch → this file, so re-exporting
// from it would be circular.  The only difference from the upstream types is
// that RequestConfig includes the `cache` property our fetch client supports.
type RequestCredentials = "omit" | "same-origin" | "include"

export type RequestConfig<TData = unknown> = {
  baseURL?: string
  url?: string
  method?: "GET" | "PUT" | "PATCH" | "POST" | "DELETE" | "OPTIONS" | "HEAD"
  params?: unknown
  data?: TData | FormData
  responseType?: "arraybuffer" | "blob" | "document" | "json" | "text" | "stream"
  signal?: AbortSignal
  headers?: [string, string][] | Record<string, string>
  credentials?: RequestCredentials
  cache?: RequestCache
}

export type ResponseConfig<TData = unknown> = {
  data: TData
  status: number
  statusText: string
  headers: Headers
}

export type ResponseErrorConfig<TError = unknown> = TError

export type Client = <TResponseData, _TError = unknown, TRequestData = unknown>(
  config: RequestConfig<TRequestData>
) => Promise<ResponseConfig<TResponseData>>
