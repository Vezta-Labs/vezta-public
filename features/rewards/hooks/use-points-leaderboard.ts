import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/client"
import type { LeaderboardEntry } from "../components/rewards-leaderboard"
import type { RewardTier } from "@/lib/types"

interface LeaderboardResponse {
  entries: LeaderboardEntry[]
  totalCount: number
  myRank: number | null
  myPoints: number | null
}

interface LeaderboardParams {
  limit?: number
  offset?: number
  search?: string
}

export function usePointsLeaderboard(params: LeaderboardParams = {}) {
  return useQuery({
    queryKey: ["rewards", "leaderboard", params],
    queryFn: ({ signal }) =>
      api.get<LeaderboardResponse>("/rewards/leaderboard", {
        params: {
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
          ...(params.search && { search: params.search }),
        },
        signal,
      }),
  })
}
