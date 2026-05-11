"use client"

import { useCallback, useMemo } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useGetTrackedWallets, getTrackedWalletsQueryKey } from "@/lib/api/gen/hooks/trackerController"
import { useAddTrackedWallet } from "@/lib/api/gen/hooks/trackerController/useAddTrackedWallet"
import { useRemoveTrackedWallet } from "@/lib/api/gen/hooks/trackerController/useRemoveTrackedWallet"
import { toast } from "@/lib/toast"

export function useTrackWallet() {
  const queryClient = useQueryClient()
  const { data: trackerData } = useGetTrackedWallets(undefined, {
    query: { staleTime: 300_000, gcTime: 10 * 60 * 1000 },
  })

  const trackedAddresses = useMemo(() => {
    const set = new Set<string>()
    for (const w of trackerData?.wallets ?? []) {
      set.add(w.address.toLowerCase())
    }
    return set
  }, [trackerData])

  const isTracked = useCallback(
    (address: string) => trackedAddresses.has(address.toLowerCase()),
    [trackedAddresses],
  )

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getTrackedWalletsQueryKey() })
  }, [queryClient])

  const { mutate: addWallet, isPending: isAdding } = useAddTrackedWallet({
    mutation: {
      onSuccess: (_data, variables) => {
        invalidate()
        toast.success("Trader added to Trackers", { soundCategory: "wallet" })
      },
      onError: () => {
        toast.error("Failed to track trader")
      },
    },
  })

  const { mutate: removeWallet, isPending: isRemoving } = useRemoveTrackedWallet({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.success("Trader removed from Trackers", { soundCategory: "wallet" })
      },
      onError: () => {
        toast.error("Failed to untrack trader")
      },
    },
  })

  const toggleTrack = useCallback(
    (address: string, displayName?: string) => {
      if (isTracked(address)) {
        removeWallet({ address })
      } else {
        addWallet({ data: { address, displayName } })
      }
    },
    [isTracked, addWallet, removeWallet],
  )

  return {
    trackedAddresses,
    isTracked,
    toggleTrack,
    isPending: isAdding || isRemoving,
  }
}
