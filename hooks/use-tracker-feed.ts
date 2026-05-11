import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/client"

export interface TrackerFeedItem {
  type: string
  trader: string
  traderDisplayName: string
  marketTitle: string
  marketSlug: string
  side: string
  amount: number
  price: number
  timestamp: string
  txHash: string
}

interface TrackerFeedResponse {
  activity: TrackerFeedItem[]
}

export type TrackerFeedCategory = "whales" | "finance" | "longshots"

export function useTrackerFeed(
  category?: TrackerFeedCategory,
  options?: { limit?: number; enabled?: boolean },
) {
  return useQuery({
    queryKey: ["tracker-feed", category, options?.limit],
    queryFn: () =>
      api.get<TrackerFeedResponse>("/tracker/feed", {
        params: {
          category,
          limit: options?.limit ?? 50,
        },
      }),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
    refetchInterval: 30_000,
  })
}
