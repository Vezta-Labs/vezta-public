"use client"

import { useMemo } from "react"
import { useQueries } from "@tanstack/react-query"
import { useGetTrackedWallets } from "@/lib/api/gen/hooks/trackerController"
import { useWalletListControllerGetUserLists } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetUserLists"
import { walletListControllerGetListDetailQueryOptions } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetListDetail"

export interface SidebarWalletItem {
  address: string
  displayName: string
  activePositions: number
  lastActivity: string
  isFavorited: boolean
}

export function useSidebarWallets(enabled = true) {
  const { data: walletsData, isLoading: favoritesLoading } = useGetTrackedWallets(
    undefined,
    { query: { enabled } },
  )

  const { data: listsData, isLoading: listsLoading } =
    useWalletListControllerGetUserLists({ query: { enabled } })

  const lists = listsData ?? []

  const allListQueries = useQueries({
    queries: lists.map((list) =>
      walletListControllerGetListDetailQueryOptions(list.id),
    ),
    combine: (results) => ({
      data: results.map((r) => r.data),
      isLoading: results.some((r) => r.isLoading),
    }),
  })

  const wallets: SidebarWalletItem[] = useMemo(() => {
    const map = new Map<string, SidebarWalletItem>()
    const favorites = walletsData?.wallets ?? []

    // Insert followed wallets first (they have richer data: activePositions, lastActivity)
    for (const w of favorites) {
      if (!w.following) continue
      map.set(w.address.toLowerCase(), {
        address: w.address,
        displayName: w.displayName,
        activePositions: w.activePositions,
        lastActivity: w.lastActivity,
        isFavorited: true,
      })
    }

    // Merge list wallets — only if not already present from favorites
    for (const detail of allListQueries.data) {
      if (!detail?.wallets) continue
      for (const w of detail.wallets) {
        const key = w.address.toLowerCase()
        if (!map.has(key)) {
          map.set(key, {
            address: w.address,
            displayName: w.displayName,
            activePositions: 0,
            lastActivity: w.addedAt,
            isFavorited: false,
          })
        }
      }
    }

    return Array.from(map.values())
  }, [walletsData, allListQueries.data])

  const favoriteAddresses: Set<string> = useMemo(() => {
    const set = new Set<string>()
    for (const w of walletsData?.wallets ?? []) {
      if (w.following) set.add(w.address.toLowerCase())
    }
    return set
  }, [walletsData])

  return {
    wallets,
    totalCount: wallets.length,
    isLoading: favoritesLoading || listsLoading || allListQueries.isLoading,
    favoriteAddresses,
  }
}
