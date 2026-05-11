import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/client"

interface FeedTag {
  label: string
  type: "source" | "level" | "category"
  icon?: string
  color?: string
}

export interface FeedItem {
  id: string
  avatar: string
  name: string
  handle: string
  badgeText: string
  badgeColor: string
  time: string
  tags: FeedTag[]
  body: string
  sourceUrl?: string
}

interface FeedResponse {
  items: FeedItem[]
  cursor?: string
}

interface UseFeedParams {
  source?: string
  level?: string
  q?: string
  limit?: number
}

export function useFeed(params: UseFeedParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.source) searchParams.set("source", params.source)
  if (params.level) searchParams.set("level", params.level)
  if (params.q) searchParams.set("q", params.q)
  if (params.limit) searchParams.set("limit", String(params.limit))

  const qs = searchParams.toString()
  const url = `/api/v1/feed${qs ? `?${qs}` : ""}`

  return useQuery<FeedResponse>({
    queryKey: ["feed", params],
    queryFn: () => api.get<FeedResponse>(url),
    staleTime: 30_000,
  })
}
