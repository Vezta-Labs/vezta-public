"use client"

import { useState, useMemo, Suspense } from "react"
import { TrackerPageLayout, type TrackerView } from "@/features/social/components/wallet-tracker/tracker-page-layout"
import { TrackedWalletsView } from "@/features/social/components/wallet-tracker/tracked-wallets-view"
import { ActivityTrackerView } from "@/features/social/components/wallet-tracker/activity-tracker-view"
import { AddWalletModal } from "@/features/social/components/wallet-tracker/add-wallet-modal"
import { CreateListModal } from "@/features/social/components/create-list/create-list-modal"
import { ListTypeSelector } from "@/features/social/components/create-list/list-type-selector"
import { ManualListModal } from "@/features/social/components/create-list/manual-list-modal"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import { useTrackWallet } from "@/hooks/use-track-wallet"
import { useWalletListControllerGetUserLists, walletListControllerGetUserListsQueryKey } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetUserLists"
import { useWalletListControllerGetListDetail } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetListDetail"
import { useWalletListControllerAddWalletsToList } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerAddWalletsToList"
import { useGetTrackedWallets } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWallets"
import { useQueries, useQueryClient } from "@tanstack/react-query"
import { walletListControllerGetListDetailQueryOptions } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetListDetail"
import { toast } from "sonner"
import type { WalletList, WalletListEntry } from "@/lib/types/wallet-list"
import { FAVORITES_LIST_ID } from "@/features/social/components/wallet-tracker/wallet-list-selector"

export default function TrackerPage() {
  return (
    <Suspense>
      <TrackerPageContent />
    </Suspense>
  )
}

function TrackerPageContent() {
  const [activeView, setActiveView] = useState<TrackerView>("tracked-wallets")
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [addWalletOpen, setAddWalletOpen] = useState(false)
  const [createListOpen, setCreateListOpen] = useState(false)
  const [listTypeSelectorOpen, setListTypeSelectorOpen] = useState(false)
  const [manualListOpen, setManualListOpen] = useState(false)
  const [traderProfileOpen, setTraderProfileOpen] = useState(false)
  const [selectedTraderAddress, setSelectedTraderAddress] = useState<string | undefined>()

  const queryClient = useQueryClient()
  const { trackedAddresses, toggleTrack } = useTrackWallet()

  // Fetch user's wallet lists
  const { data: listsData, isLoading: listsLoading } = useWalletListControllerGetUserLists()

  // Fetch tracked wallets (favorites)
  const { data: trackedWalletsData, isLoading: trackedWalletsLoading } = useGetTrackedWallets()

  // Convert TrackedWalletDto[] to WalletListEntry[] for favorites
  const favoriteWallets: WalletListEntry[] = useMemo(() => {
    if (!trackedWalletsData?.wallets) return []
    return trackedWalletsData.wallets.map((tw, index) => ({
      address: tw.address,
      displayName: tw.displayName,
      rank: index + 1,
      pnl: tw.pnl,
      roi: tw.roi,
      winRate: tw.winRate,
      volume: tw.volume,
      tradeCount: 0, // Not available in TrackedWalletDto
      sparklineData: tw.pnlSparkline ?? [],
      avatarUrl: null, // Not available in TrackedWalletDto
      verified: false, // Not available in TrackedWalletDto
      avgEntry: 0, // Not available in TrackedWalletDto
      avgTrade: 0, // Not available in TrackedWalletDto
      sharpeRatio: 0, // Not available in TrackedWalletDto
      addedAt: tw.lastActivity,
    }))
  }, [trackedWalletsData])

  const lists: WalletList[] = useMemo(() => {
    return (listsData ?? []).map((l) => ({
      id: l.id,
      name: l.name,
      description: l.description ? String(l.description) : null,
      type: l.type as "STATIC" | "DYNAMIC",
      icon: l.icon ? String(l.icon) : null,
      walletCount: l.walletCount,
      filterCriteria: l.filterCriteria as any,
      lastRefreshedAt: l.lastRefreshedAt ? String(l.lastRefreshedAt) : null,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    }))
  }, [listsData])

  // Check if favorites is selected
  const isFavoritesSelected = selectedListId === FAVORITES_LIST_ID

  // Fetch selected list detail (wallets) - single list (skip if favorites selected)
  const { data: listDetail, isLoading: singleListLoading } = useWalletListControllerGetListDetail(
    selectedListId ?? "",
    undefined,
    { query: { enabled: !!selectedListId && !isFavoritesSelected } },
  )

  // Fetch ALL list details when "All" is selected (selectedListId is null)
  const allListQueries = useQueries({
    queries: lists.map((list) =>
      walletListControllerGetListDetailQueryOptions(list.id)
    ),
    combine: (results) => ({
      data: results.map((r) => r.data),
      isLoading: results.some((r) => r.isLoading),
    }),
  })

  // Only enable the combined query when "All" is selected (not favorites)
  const allListsLoading = !selectedListId && !isFavoritesSelected && allListQueries.isLoading

  // Loading state depends on which view is active
  const isLoading = isFavoritesSelected
    ? trackedWalletsLoading
    : listsLoading || singleListLoading || allListsLoading

  const wallets: WalletListEntry[] = useMemo(() => {
    // If favorites is selected, return empty (favoriteWallets handled separately)
    if (isFavoritesSelected) {
      return []
    }

    // If a specific list is selected, use single list detail
    if (selectedListId) {
      if (!listDetail?.wallets) return []
      return listDetail.wallets.map((w) => ({
        address: w.address,
        displayName: w.displayName,
        rank: w.rank ? Number(w.rank) : null,
        pnl: w.pnl,
        roi: w.roi,
        winRate: w.winRate,
        volume: w.volume,
        tradeCount: w.tradeCount,
        sparklineData: w.sparklineData ?? [],
        avatarUrl: w.avatarUrl ? String(w.avatarUrl) : null,
        verified: w.verified,
        avgEntry: w.avgEntry,
        avgTrade: w.avgTrade,
        sharpeRatio: w.sharpeRatio,
        addedAt: w.addedAt,
      }))
    }

    // "All" is selected - merge wallets from all lists + favorites, deduped by address
    const walletsMap = new Map<string, WalletListEntry>()

    // Include favorites first (tracked wallets)
    for (const fw of favoriteWallets) {
      walletsMap.set(fw.address.toLowerCase(), fw)
    }

    // Then merge list wallets (list data is richer, so overwrite favorites)
    for (const detail of allListQueries.data) {
      if (!detail?.wallets) continue
      for (const w of detail.wallets) {
        walletsMap.set(w.address.toLowerCase(), {
          address: w.address,
          displayName: w.displayName,
          rank: w.rank ? Number(w.rank) : null,
          pnl: w.pnl,
          roi: w.roi,
          winRate: w.winRate,
          volume: w.volume,
          tradeCount: w.tradeCount,
          sparklineData: w.sparklineData ?? [],
          avatarUrl: w.avatarUrl ? String(w.avatarUrl) : null,
          verified: w.verified,
          avgEntry: w.avgEntry,
          avgTrade: w.avgTrade,
          sharpeRatio: w.sharpeRatio,
          addedAt: w.addedAt,
        })
      }
    }
    return Array.from(walletsMap.values())
  }, [selectedListId, isFavoritesSelected, listDetail, allListQueries.data, favoriteWallets])

  // Mutation: add wallet to list
  const { mutate: addWalletToList } = useWalletListControllerAddWalletsToList()

  const handleWalletClick = (address: string) => {
    setSelectedTraderAddress(address)
    setTraderProfileOpen(true)
  }

  const handleAddWallet = (data: { name: string; address: string; listId: string }) => {
    addWalletToList(
      {
        id: data.listId,
        data: {
          wallets: [{ address: data.address, displayName: data.name || undefined }],
        },
      } as any,
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: walletListControllerGetUserListsQueryKey() })
          if (selectedListId) {
            queryClient.invalidateQueries({
              queryKey: [{ url: "/api/v1/wallet-lists/:id", params: { id: selectedListId } }],
            })
          }
          toggleTrack(data.address, data.name)
          toast.success("Wallet added to list")
        },
        onError: (err) => {
          toast.error(err.message || "Failed to add wallet")
        },
      },
    )
  }

  return (
    <>
      <TrackerPageLayout activeView={activeView} onViewChange={setActiveView}>
        {activeView === "tracked-wallets" ? (
          <TrackedWalletsView
            lists={lists}
            selectedListId={selectedListId}
            onSelectList={setSelectedListId}
            wallets={wallets}
            favoriteWallets={favoriteWallets}
            isLoading={isLoading}
            onCreateList={() => setListTypeSelectorOpen(true)}
            onAddWallet={() => setAddWalletOpen(true)}
            onWalletClick={handleWalletClick}
          />
        ) : (
          <ActivityTrackerView />
        )}
      </TrackerPageLayout>

      <AddWalletModal
        open={addWalletOpen}
        onOpenChange={setAddWalletOpen}
        lists={lists}
        onAddWallet={handleAddWallet}
        onCreateList={() => setCreateListOpen(true)}
      />

      <CreateListModal
        open={createListOpen}
        onOpenChange={setCreateListOpen}
      />

      <ListTypeSelector
        open={listTypeSelectorOpen}
        onOpenChange={setListTypeSelectorOpen}
        onSelectDynamic={() => setCreateListOpen(true)}
        onSelectManual={() => setManualListOpen(true)}
      />

      <ManualListModal
        open={manualListOpen}
        onOpenChange={setManualListOpen}
      />

      <TraderProfileModal
        open={traderProfileOpen}
        onOpenChange={setTraderProfileOpen}
        address={selectedTraderAddress}
        period="ALL"
        onToggleTrack={toggleTrack}
        isTracked={
          selectedTraderAddress
            ? trackedAddresses.has(selectedTraderAddress.toLowerCase())
            : false
        }
      />
    </>
  )
}
