"use client"

import { useCallback, useMemo } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import {
  useGetWatchlist,
  getWatchlistQueryKey,
  useAddToWatchlist,
  useRemoveFromWatchlist,
} from "@/lib/api/gen/hooks/portfolioController"

export function useWatchlist() {
  const queryClient = useQueryClient()
  const { data: watchlistData } = useGetWatchlist()
  const { mutateAsync: addMutation, isPending: isAdding } = useAddToWatchlist()
  const { mutateAsync: removeMutation, isPending: isRemoving } = useRemoveFromWatchlist()

  const watchlistedIds = useMemo(() => {
    const ids = new Set<string>()
    if (watchlistData?.markets) {
      for (const m of watchlistData.markets) {
        ids.add(m.id)
      }
    }
    return ids
  }, [watchlistData])

  const isWatchlisted = useCallback(
    (marketId: string) => watchlistedIds.has(marketId),
    [watchlistedIds],
  )

  const toggleWatchlist = useCallback(
    async (marketId: string) => {
      const currentlyWatchlisted = watchlistedIds.has(marketId)
      try {
        if (currentlyWatchlisted) {
          await removeMutation({ marketId })
          toast.success("Removed from watchlist")
        } else {
          await addMutation({ data: { marketId } })
          toast.success("Added to watchlist")
        }
        queryClient.invalidateQueries({ queryKey: getWatchlistQueryKey() })
      } catch {
        toast.error("Failed to update watchlist")
      }
    },
    [watchlistedIds, addMutation, removeMutation, queryClient],
  )

  return {
    isWatchlisted,
    toggleWatchlist,
    isPending: isAdding || isRemoving,
  }
}
