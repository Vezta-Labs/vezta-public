"use client"

import { useState, useMemo, useCallback } from "react"
import { Search, Bell, Copy, Pause, Play, Trash2, Settings } from "lucide-react"
import { cn, shortenAddress } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useGetLeaderboard } from "@/lib/api/gen/hooks/leaderboardController/useGetLeaderboard"
import { useGetCopySubscriptions, getCopySubscriptionsQueryKey } from "@/lib/api/gen/hooks/copyTradeController/useGetCopySubscriptions"
import { useUpdateCopyTrade } from "@/lib/api/gen/hooks/copyTradeController/useUpdateCopyTrade"
import { useDeleteCopyTrade } from "@/lib/api/gen/hooks/copyTradeController/useDeleteCopyTrade"
import { useGetTrackedWallets } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWallets"
import type { LeaderboardTraderDto } from "@/lib/api/gen/models/LeaderboardTraderDto"
import type { CopySubscriptionDto } from "@/lib/api/gen/models/CopySubscriptionDto"
import type { GetLeaderboardQueryParamsTraderTypeEnumKey } from "@/lib/api/gen/models/GetLeaderboard"
import { TraderListTable, type TraderListItem, type TraderSortField } from "./trader-list-table"
import { CopyTradeConfigModal } from "./copy-trade-config-modal"
import { TableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { useTrackWallet } from "@/hooks/use-track-wallet"
import Link from "next/link"

const TABS = [
  { id: "rank", label: "Rank" },
  { id: "copytrade", label: "CopyTrade" },
  { id: "snipex", label: "SnipeX" },
]

const PILLS: { label: string; value: GetLeaderboardQueryParamsTraderTypeEnumKey }[] = [
  { label: "All", value: "all" },
  { label: "Smart Money", value: "smart_money" },
  { label: "KOL", value: "kol" },
  { label: "Live", value: "live" },
  { label: "Fresh", value: "fresh" },
  { label: "Sniper", value: "sniper" },
  { label: "Top Tracked", value: "top_tracked" },
  { label: "Top Renamed", value: "top_renamed" },
  { label: "My Tracked", value: "my_tracked" },
  { label: "Top Dev", value: "top_dev" },
]

const SORT_API_MAP: Record<TraderSortField, string> = {
  pnl: "pnl",
  roi: "roi",
  winRate: "winrate",
  volume: "volume",
  avgEntry: "avgEntry",
  avgTrade: "avgTrade",
  sharpeRatio: "sharpeRatio",
  trades: "tradeCount",
}

const TIME_PERIOD_MAP: Record<string, "1D" | "7D" | "30D"> = {
  "1D": "1D",
  "7D": "7D",
  "30D": "30D",
}

interface CopyTradeTableProps {
  onTraderClick?: (trader: LeaderboardTraderDto) => void
}

function mapDtoToTraderItem(t: LeaderboardTraderDto): TraderListItem {
  return {
    rank: t.rank,
    address: t.address,
    displayName: t.displayName,
    avatarUrl: t.avatarUrl ? String(t.avatarUrl) : "",
    pnl: t.pnl,
    roi: t.roi,
    winRate: t.winRate,
    volume: t.volume,
    trades: t.tradeCount,
    avgEntry: t.avgEntry ?? 0,
    avgTrade: t.avgTrade ?? 0,
    sharpeRatio: t.sharpeRatio ?? 0,
    verified: t.verified,
  }
}

export function CopyTradeTable({ onTraderClick }: CopyTradeTableProps) {
  const [activeTab, setActiveTab] = useState("rank")
  const [activePill, setActivePill] = useState<GetLeaderboardQueryParamsTraderTypeEnumKey>("all")
  const [timeFilter, setTimeFilter] = useState("1D")
  const [sortField, setSortField] = useState<TraderSortField>("pnl")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [displayCount, setDisplayCount] = useState(20)
  const [copyTradeOpen, setCopyTradeOpen] = useState(false)
  const [copyTradeWallet, setCopyTradeWallet] = useState<string | undefined>()

  const { trackedAddresses, toggleTrack } = useTrackWallet()

  // Fetch tracked wallets for "My Tracked" pill (only when needed)
  const { data: trackedData } = useGetTrackedWallets(undefined, {
    query: { enabled: activePill === "my_tracked" },
  })
  const trackedPillAddresses = activePill === "my_tracked"
    ? trackedData?.wallets?.map((w) => w.address).join(",") || ""
    : undefined

  const { data, isLoading, error, refetch } = useGetLeaderboard({
    period: TIME_PERIOD_MAP[timeFilter],
    sort: SORT_API_MAP[sortField] as any,
    sortDirection: sortDirection as any,
    traderType: activePill === "all" ? undefined : activePill,
    ...(activePill === "my_tracked" && trackedPillAddresses ? { addresses: trackedPillAddresses } : {}),
  })

  const traders = data?.traders ?? []

  const traderItems: TraderListItem[] = useMemo(
    () => traders.map(mapDtoToTraderItem),
    [traders],
  )

  const displayedTraders = traderItems.slice(0, displayCount)
  const hasMore = traderItems.length > displayCount

  const handleSortChange = useCallback((field: TraderSortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === "desc" ? "asc" : "desc"))
        return prev
      }
      setSortDirection("desc")
      return field
    })
  }, [])

  const handleTraderClick = useCallback(
    (item: TraderListItem) => {
      // Find original DTO to pass back to parent
      const dto = traders.find((t) => t.address === item.address)
      if (dto && onTraderClick) onTraderClick(dto)
    },
    [traders, onTraderClick],
  )

  const handleCopyTradeClick = useCallback((address: string) => {
    setCopyTradeWallet(address)
    setCopyTradeOpen(true)
  }, [])

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full">
      {/* Top Row */}
      <div className="h-[52px] px-3 lg:px-4 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-1 shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-2 lg:px-3 py-1.5 rounded-md text-sm transition-colors flex items-center gap-1.5",
                activeTab === tab.id
                  ? "text-foreground font-bold"
                  : "text-muted-foreground font-medium hover:text-foreground",
              )}
            >
              {tab.id === "rank" && <span className="text-lg">Rank</span>}
              {tab.id !== "rank" && tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 lg:gap-3">
          <AlertsPopover />
          <div className="relative hidden lg:block">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search..."
              className="h-8 w-[180px] bg-background border border-border rounded-md pl-8 pr-3 text-sm focus:outline-none focus:border-primary/50"
            />
          </div>
        </div>
      </div>

      {activeTab === "rank" && (
        <>
          {/* Filter Row */}
          <div className="h-10 px-4 border-b border-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {PILLS.map((pill) => (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => {
                    setActivePill(pill.value)
                    setDisplayCount(20)
                  }}
                  className={cn(
                    "px-3 py-1 rounded text-sm whitespace-nowrap transition-colors",
                    activePill === pill.value
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-muted-foreground hover:bg-secondary",
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex items-center border border-border rounded p-0.5 shrink-0 ml-4">
              {["1D", "7D", "30D"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeFilter(t)}
                  className={cn(
                    "px-3 py-1 text-sm rounded-sm transition-colors",
                    timeFilter === t
                      ? "bg-secondary text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Table Area */}
          <div className="flex-1 overflow-auto min-h-0 p-4">
            {isLoading ? (
              <TableSkeleton rows={10} />
            ) : error ? (
              <ErrorConnection onRetry={() => refetch()} />
            ) : !traderItems.length ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
                No traders found
              </div>
            ) : (
              <TraderListTable
                traders={displayedTraders}
                sortField={sortField}
                sortDirection={sortDirection}
                onSortChange={handleSortChange}
                onTraderClick={handleTraderClick}
                onCopyTradeClick={handleCopyTradeClick}
                onFavoriteClick={(address) => {
                  const trader = traders.find((t) => t.address === address)
                  toggleTrack(address, trader?.displayName)
                }}
                favorites={trackedAddresses}
                onLoadMore={() => setDisplayCount((prev) => prev + 20)}
                hasMore={hasMore}
              />
            )}
          </div>
        </>
      )}

      {activeTab === "copytrade" && <CopyTradeSubscriptionsTab onTraderClick={(address) => {
        if (onTraderClick) {
          // Create a minimal DTO so the parent can extract the address
          onTraderClick({ address } as LeaderboardTraderDto)
        }
      }} />}

      {activeTab === "snipex" && (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          SnipeX coming soon
        </div>
      )}

      <CopyTradeConfigModal
        open={copyTradeOpen}
        onOpenChange={setCopyTradeOpen}
        prefillWallet={copyTradeWallet}
      />
    </div>
  )
}

function AlertsPopover() {
  const { data, isLoading } = useGetCopySubscriptions()
  const subscriptions = data?.subscriptions ?? []
  const activeCount = subscriptions.filter((s) => s.active).length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 border-primary text-primary hover:bg-primary/10 px-2 lg:px-3 relative">
          <Bell className="h-3.5 w-3.5 lg:mr-1.5" />
          <span className="hidden lg:inline">Alerts</span>
          {activeCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[300px] p-0 bg-card border-border">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold">Copy Trade Alerts</span>
          </div>
          <Link
            href="/settings"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="p-3 space-y-2 max-h-[280px] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground text-xs">Loading...</div>
          ) : subscriptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 gap-2">
              <Bell className="h-6 w-6 text-muted-foreground" />
              <p className="text-xs text-muted-foreground text-center">
                No active copy trade alerts.<br />
                Click the <Copy className="inline h-3 w-3" /> icon on a trader to start copying.
              </p>
            </div>
          ) : (
            subscriptions.map((sub) => {
              const pnl = parseFloat(String(sub.stats?.totalPnl ?? "0"))
              return (
                <div
                  key={sub.id}
                  className="flex items-center gap-2.5 p-2 rounded-md bg-secondary/40 border border-border/50"
                >
                  {sub.targetAvatarUrl ? (
                    <img src={String(sub.targetAvatarUrl)} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0">
                      {String(sub.targetDisplayName ?? sub.targetWalletAddress).charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold font-mono truncate">
                      {String(sub.targetDisplayName ?? shortenAddress(sub.targetWalletAddress))}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className={cn(
                        "font-mono font-semibold",
                        pnl >= 0 ? "text-success" : "text-destructive",
                      )}>
                        {pnl >= 0 ? "+" : ""}${Math.abs(pnl).toFixed(0)}
                      </span>
                      <span>·</span>
                      <span>{sub.stats?.tradesCopied ?? 0} trades</span>
                    </div>
                  </div>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0",
                    sub.active
                      ? "bg-success/15 text-success"
                      : "bg-muted text-muted-foreground",
                  )}>
                    {sub.active ? "Live" : "Paused"}
                  </span>
                </div>
              )
            })
          )}
        </div>

        {subscriptions.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border">
            <Link
              href="/settings"
              className="text-[11px] font-semibold text-primary hover:underline"
            >
              Manage notification settings →
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

function CopyTradeSubscriptionsTab({ onTraderClick }: { onTraderClick?: (address: string) => void }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error, refetch } = useGetCopySubscriptions()
  const { mutate: updateCopy } = useUpdateCopyTrade()
  const { mutate: deleteCopy } = useDeleteCopyTrade()

  const subscriptions = data?.subscriptions ?? []

  const handleToggleActive = (sub: CopySubscriptionDto) => {
    updateCopy(
      { id: sub.id, data: { active: !sub.active } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getCopySubscriptionsQueryKey() })
          toast.success(sub.active ? "Subscription paused" : "Subscription resumed")
        },
        onError: (err) => {
          toast.error(err.message || "Failed to update subscription")
        },
      },
    )
  }

  const handleDelete = (id: string) => {
    deleteCopy(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getCopySubscriptionsQueryKey() })
          toast.success("Subscription removed")
        },
        onError: (err) => {
          toast.error(err.message || "Failed to remove subscription")
        },
      },
    )
  }

  if (isLoading) {
    return (
      <div className="p-4">
        <TableSkeleton rows={5} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <ErrorConnection onRetry={() => refetch()} />
      </div>
    )
  }

  if (!subscriptions.length) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-16 gap-3">
        <Copy className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No active copy trade subscriptions</p>
        <p className="text-xs text-muted-foreground">Click &quot;Copy Trade&quot; on a trader to get started</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto min-h-0 p-4">
      <div className="border border-border rounded-md overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-border h-10">
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-left px-3 w-[30%] min-w-[180px]">Trader</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-center px-3 w-[10%]">Status</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-right px-3 w-[12%]">PnL</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-right px-3 w-[12%]">Win Rate</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-right px-3 w-[10%] hidden md:table-cell">Trades</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-right px-3 w-[14%] hidden lg:table-cell">Strategy</th>
              <th className="text-[11px] font-medium text-muted-foreground tracking-wider text-center px-3 w-[12%]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map((sub) => {
              const pnl = parseFloat(String(sub.stats?.totalPnl ?? "0"))
              const pnlPositive = pnl >= 0
              const displayName = String(sub.targetDisplayName ?? shortenAddress(sub.targetWalletAddress))
              return (
                <tr
                  key={sub.id}
                  className="border-b border-border hover:bg-secondary/40 transition-colors cursor-pointer h-[56px]"
                  onClick={() => onTraderClick?.(sub.targetWalletAddress)}
                >
                  <td className="px-3">
                    <div className="flex items-center gap-2.5">
                      {sub.targetAvatarUrl ? (
                        <img src={String(sub.targetAvatarUrl)} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-b from-primary/30 to-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-foreground truncate">
                            {displayName.length > 20 ? displayName.slice(0, 16) + "..." : displayName}
                          </span>
                          <img
                            src="/polymarket/logos/icon-blue.svg"
                            alt="Polymarket"
                            className="w-4 h-4 shrink-0"
                          />
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {shortenAddress(sub.targetWalletAddress)}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 text-center">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                      sub.active
                        ? "bg-success/15 text-success"
                        : "bg-muted text-muted-foreground",
                    )}>
                      {sub.active ? "Active" : "Paused"}
                    </span>
                  </td>

                  <td className="px-3 text-right">
                    <span className={cn("font-mono text-sm font-semibold", pnlPositive ? "text-success" : "text-destructive")}>
                      {pnlPositive ? "+" : ""}${Math.abs(pnl).toFixed(0)}
                    </span>
                  </td>

                  <td className="px-3 text-right font-mono text-sm">
                    {((sub.stats?.winRate ?? 0) * 100).toFixed(1)}%
                  </td>

                  <td className="px-3 text-right font-mono text-sm text-muted-foreground hidden md:table-cell">
                    {sub.stats?.tradesCopied ?? 0}
                  </td>

                  <td className="px-3 text-right text-xs text-muted-foreground capitalize hidden lg:table-cell">
                    {sub.sizingStrategy} · {sub.exitStrategy}
                  </td>

                  <td className="px-3">
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-full"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleToggleActive(sub)
                        }}
                      >
                        {sub.active ? (
                          <Pause className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <Play className="h-3.5 w-3.5 text-success" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-full text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(sub.id)
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
