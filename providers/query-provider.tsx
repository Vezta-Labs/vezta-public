"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { setConfig } from "@kubb/plugin-client/clients/fetch"
import { onAuthChange } from "@/lib/api/auth"
import { ApiResponseError } from "@/lib/api/kubb-fetch"
import { ApiClientError } from "@/lib/api/client"

// Configure Kubb's generated fetch client with base URL.
// Auth headers and 401 retry are handled by the custom kubb-fetch client.
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
const baseHost = apiUrl.replace(/\/api\/v1\/?$/, "")

setConfig({ baseURL: baseHost })

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 90 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
            // Don't retry on 401/429 — the custom fetch clients handle
            // 401 auto-retry (refresh + retry once) and 429 retrying
            // immediately makes the rate limit worse.
            retry: (failureCount, error) => {
              const status =
                error instanceof ApiResponseError ? error.status :
                error instanceof ApiClientError ? error.statusCode : null
              if (status === 401 || status === 429) return false
              return failureCount < 3
            },
          },
        },
      })
  )

  // When auth state changes, only invalidate user-specific queries
  // (not public market data which doesn't change based on auth).
  const wasAuthenticated = useRef(false)
  useEffect(() => {
    return onAuthChange((authenticated) => {
      if (authenticated && !wasAuthenticated.current) {
        const userPrefixes = [
          "/api/v1/portfolio",
          "/api/v1/notifications",
          "/api/v1/user",
          "/api/v1/wallet",
          "/api/v1/account",
          "/api/v1/wallet-lists",
          "/api/v1/copy-trade",
          "/api/v1/orders",
          "/api/v1/alerts",
          "/api/v1/rewards",
        ]
        queryClient.invalidateQueries({
          predicate: (query) => {
            const key = query.queryKey[0]
            if (typeof key === "object" && key !== null && "url" in key) {
              const url = (key as { url: string }).url
              return userPrefixes.some((p) => url.startsWith(p))
            }
            return false
          },
        })
      }
      wasAuthenticated.current = authenticated
    })
  }, [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}
