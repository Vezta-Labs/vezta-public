"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Pencil, Sparkles } from "lucide-react"
import { useGetLeaderboard } from "@/lib/api/gen/hooks/leaderboardController/useGetLeaderboard"
import type { GetLeaderboardQueryParamsCategoryEnumKey } from "@/lib/api/gen/models/GetLeaderboard"
import type { LeaderboardTrader } from "@/lib/types/leaderboard"
import { CreateListFilters, CATEGORY_OPTIONS } from "./create-list-filters"
import { CreateListPreviewTable } from "./create-list-preview-table"
import { AdvancedFiltersDialog, type AdvancedFilters } from "./advanced-filters-dialog"
import { useWalletListControllerCreateList } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerCreateList"
import { walletListControllerGetUserListsQueryKey } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerGetUserLists"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

const TIME_LABELS: Record<string, string> = {
  ALL: "All Time",
  "30D": "Last 30 Days",
  "7D": "Last 7 Days",
  "1D": "Last 24 Hours",
}

const SORT_LABELS: Record<string, string> = {
  pnl: "Total PnL Desc",
  roi: "ROI Desc",
  winrate: "Win Rate Desc",
  volume: "Volume Desc",
}

interface CreateListModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTimeRange?: string
  initialCategory?: string
  initialSort?: string
  onCreated?: () => void
}

export function CreateListModal({
  open,
  onOpenChange,
  initialTimeRange = "ALL",
  initialCategory = "OVERALL",
  initialSort = "pnl",
  onCreated,
}: CreateListModalProps) {
  const queryClient = useQueryClient()
  const { mutate: createList, isPending } = useWalletListControllerCreateList()
  // Filter state
  const [topWallets, setTopWallets] = useState(25)
  const [timeRange, setTimeRange] = useState(initialTimeRange)
  const [sortBy, setSortBy] = useState(initialSort)
  const [category, setCategory] = useState(initialCategory)
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false)
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    avgEntryPriceRange: [0, 100],
    avgTradeSize: null,
    volume: null,
    volumeDirection: "gte",
    avgTradesPerDay: null,
    totalTrades: null,
    totalMarkets: null,
  })

  // List name — auto-updates from filters unless user has manually edited it
  const [isEditingName, setIsEditingName] = useState(false)
  const userEditedRef = useRef(false)

  const generatedName = useMemo(() => {
    const categoryLabel = CATEGORY_OPTIONS.find((c) => c.value === category)?.label
    const categoryPart = category !== "OVERALL" && categoryLabel ? ` ${categoryLabel}` : ""
    return `Top ${topWallets}${categoryPart} ${TIME_LABELS[timeRange] ?? timeRange}`
  }, [topWallets, category, timeRange])

  const [listName, setListName] = useState(generatedName)

  useEffect(() => {
    if (!userEditedRef.current) {
      setListName(generatedName)
    }
  }, [generatedName])

  // Preview data — use existing leaderboard hook
  const { data, isLoading } = useGetLeaderboard({
    period: timeRange as any,
    sort: sortBy as any,
    sortDirection: "desc" as any,
    category: category as GetLeaderboardQueryParamsCategoryEnumKey,
    limit: 100,
  } as any)

  const previewTraders: LeaderboardTrader[] = useMemo(() => {
    return (data?.traders ?? []).slice(0, topWallets).map((t) => ({
      rank: t.rank,
      address: t.address,
      displayName: t.displayName,
      avatarUrl: t.avatarUrl ? String(t.avatarUrl) : `/api/avatar/${t.address}`,
      pnl: t.pnl,
      roi: t.roi,
      winRate: t.winRate,
      volume: t.volume,
      trades: t.tradeCount,
      bestTrade: 0,
      streak: t.streak,
      sparklineData: (t.sparklineData as number[]) ?? [],
      xUsername: (t as any).xUsername ?? null,
      verified: (t as any).verified ?? false,
      avgEntry: (t as any).avgEntry ?? 0,
      avgTrade: (t as any).avgTrade ?? 0,
      sharpeRatio: (t as any).sharpeRatio ?? 0,
    }))
  }, [data, topWallets])

  const handleCreate = () => {
    if (!listName.trim()) {
      toast.error("Please enter a list name")
      return
    }

    createList(
      {
        data: {
          name: listName.trim(),
          type: "DYNAMIC",
          filterCriteria: {
            topWalletsCount: topWallets,
            timeRange,
            sortBy,
            sortDirection: "desc",
            category,
            ...(advancedFilters.avgEntryPriceRange[0] > 0 && { avgEntryMin: advancedFilters.avgEntryPriceRange[0] / 100 }),
            ...(advancedFilters.avgEntryPriceRange[1] < 100 && { avgEntryMax: advancedFilters.avgEntryPriceRange[1] / 100 }),
            ...(advancedFilters.avgTradeSize !== null && { avgTradeSizeMin: advancedFilters.avgTradeSize }),
            ...(advancedFilters.volume !== null && { volumeMin: advancedFilters.volume }),
            ...(advancedFilters.totalTrades !== null && { totalTradesMin: advancedFilters.totalTrades }),
          },
        } as any,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: walletListControllerGetUserListsQueryKey() })
          toast.success(`List "${listName}" created`)
          onCreated?.()
          onOpenChange(false)
        },
        onError: (err) => {
          toast.error(err.message || "Failed to create list")
        },
      },
    )
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[680px] bg-card border-border p-0 gap-0 max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="p-5 pb-4 border-b border-border shrink-0">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <DialogTitle className="text-base">Create List</DialogTitle>
                <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-secondary border border-border">
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                  {isEditingName ? (
                    <Input
                      value={listName}
                      onChange={(e) => {
                        setListName(e.target.value)
                        userEditedRef.current = true
                      }}
                      onBlur={() => setIsEditingName(false)}
                      onKeyDown={(e) => e.key === "Enter" && setIsEditingName(false)}
                      className="h-6 px-1 py-0 text-sm border-0 bg-transparent focus-visible:ring-0"
                      autoFocus
                    />
                  ) : (
                    <button
                      onClick={() => setIsEditingName(true)}
                      className="text-sm text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                    >
                      {listName}
                      <Pencil className="h-3 w-3 text-muted-foreground" />
                    </button>
                  )}
                </div>
              </div>
              <DialogDescription className="sr-only">
                Create a dynamic wallet list from top traders
              </DialogDescription>
            </DialogHeader>

            {/* Applied Filters badges */}
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs text-muted-foreground">Applied Filters</span>
              <Badge variant="secondary" className="text-xs font-normal">
                Time range: {TIME_LABELS[timeRange] ?? timeRange}
              </Badge>
              <Badge variant="secondary" className="text-xs font-normal">
                Sort: {SORT_LABELS[sortBy] ?? sortBy}
              </Badge>
              <button
                onClick={() => setAdvancedFiltersOpen(true)}
                className="p-1 rounded hover:bg-secondary/80 transition-colors"
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Filters row */}
          <div className="px-5 py-3 border-b border-border shrink-0">
            <CreateListFilters
              topWallets={topWallets}
              onTopWalletsChange={setTopWallets}
              category={category}
              onCategoryChange={setCategory}
            />
          </div>

          {/* Preview table */}
          <CreateListPreviewTable traders={previewTraders} isLoading={isLoading} />

          {/* Footer with Create button */}
          <div className="p-5 pt-3 border-t border-border shrink-0 flex justify-end">
            <Button onClick={handleCreate} disabled={previewTraders.length === 0 || isPending}>
              {isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AdvancedFiltersDialog
        open={advancedFiltersOpen}
        onOpenChange={setAdvancedFiltersOpen}
        filters={advancedFilters}
        onFiltersChange={setAdvancedFilters}
      />
    </>
  )
}
