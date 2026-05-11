"use client"

import { useState, useMemo, useEffect } from "react"
import { keepPreviousData } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { shortenAddress, cn } from "@/lib/utils"
import { LwPnlChart, type LwPnlChartPoint } from "@/components/ui/lw-pnl-chart"
import {
  getTraderProfileQueryKey,
  useGetTraderProfile,
} from "@/lib/api/gen/hooks/leaderboardController/useGetTraderProfile"
import Link from "next/link"
import { Copy, Check, X, User, Share2, Star, Upload, ExternalLink, Calendar, ChevronRight } from "lucide-react"
import { toast } from "@/lib/toast"
import { useAuth } from "@/providers/auth-provider"
import { CopyTradeConfigModal } from "@/features/social/components/copy-trade-config-modal"
import { Skeleton } from "@/components/ui/skeleton"
import { KalshiTraderProfile } from "@/features/social/components/kalshi-trader-profile"
import { SharePnlButton, ShareTraderButton } from "@/components/pnl-card/share-pnl-button"
import { winRateTailwindFromPoints } from "@/lib/share-card/win-rate-display"
import type { PnlCardTimeframe } from "@/lib/api/pnl-card-types"

const CHART_PERIODS = ["1D", "1W", "1M", "ALL"] as const
type ChartPeriod = (typeof CHART_PERIODS)[number]

const CHART_PERIOD_LABELS: Record<ChartPeriod, string> = {
  "1D": "1D",
  "1W": "7D",
  "1M": "30D",
  "ALL": "MAX",
}

/** Leaderboard page `period` prop → chart segment keys */
const LEADERBOARD_PERIOD_TO_CHART: Partial<Record<string, ChartPeriod>> = {
  "1D": "1D",
  "7D": "1W",
  "30D": "1M",
  ALL: "ALL",
}

/** Same window as chart + `/share-card/data` TRADER timeframe */
const API_PERIOD_MAP: Record<ChartPeriod, PnlCardTimeframe> = {
  "1D": "1D",
  "1W": "7D",
  "1M": "30D",
  "ALL": "ALL",
}

function fmt(v: number): string {
  const abs = Math.abs(v)
  const sign = v < 0 ? "-" : ""
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(2)}k`
  return `${sign}$${abs.toFixed(2)}`
}

function fmtExact(v: number): string {
  const abs = Math.abs(v)
  const sign = v < 0 ? "-" : ""
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  return `${sign}$${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Compact trade count (e.g. 1k, 1.2k, 15M) */
function fmtTradeCount(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${Math.round(n / 1_000_000)}M`
  if (abs >= 1_000) {
    const k = n / 1_000
    if (k >= 10) return `${Math.round(k)}k`
    const r = Math.round(k * 10) / 10
    return `${Number.isInteger(r) ? r : r.toFixed(1)}k`
  }
  return String(n)
}

/** Share count from Polymarket-style USDC total and price (0–1). */
function tradeSharesFromUsd(amount: number, price: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(price) || price <= 0) return 0
  return amount / price
}

/** Display shares like 199.95 or 300.0K */
function fmtTradeSharesDisplay(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  const rounded = Math.round(n * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)
}

export function TraderProfileModal({
  open,
  onOpenChange,
  address,
  period,
  onToggleTrack,
  isTracked = false,
  nickname,
  platform = 'polymarket',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  address?: string
  period?: string
  onToggleTrack?: (address: string, displayName?: string) => void
  isTracked?: boolean
  /** Kalshi trader nickname — required when platform is 'kalshi' */
  nickname?: string
  /** Defaults to 'polymarket' */
  platform?: 'polymarket' | 'kalshi'
}) {
  const [activeTab, setActiveTab] = useState<"active" | "closed" | "trades" | "categories">("active")
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>("ALL")
  const [addressCopied, setAddressCopied] = useState(false)
  const [copyTradeOpen, setCopyTradeOpen] = useState(false)
  const [hideSmallPositions, setHideSmallPositions] = useState(false)
  const [tradeFeedTab, setTradeFeedTab] = useState<"orders" | "fills">("fills")
  const [tradeDays, setTradeDays] = useState<7 | 30 | 90 | "all">("all")

  const { user } = useAuth()
  const shareCardDefaultNickname = user?.displayName?.trim() || undefined

  /** Keep chart range aligned with leaderboard time filter when it changes while modal is open */
  useEffect(() => {
    if (!open || platform !== "polymarket") return
    const next = period ? LEADERBOARD_PERIOD_TO_CHART[period] : undefined
    if (next) setChartPeriod(next)
  }, [open, platform, period])

  const handleCopyAddress = async () => {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setAddressCopied(true)
      setTimeout(() => setAddressCopied(false), 2000)
    } catch {
      toast.error("Failed to copy address")
    }
  }

  const periodParam = API_PERIOD_MAP[chartPeriod]

  /** Portfolio, positions, trades, and leaderboard stats stay on ALL — chart range only swaps PnL history */
  const polymarketEnabled = !!(open && address && platform === "polymarket")

  const { data: snapshotProfile, isLoading: isSnapshotLoading } = useGetTraderProfile(
    address ?? "",
    { period: "ALL" },
    {
      query: {
        enabled: polymarketEnabled,
        ...(address && polymarketEnabled
          ? { queryKey: getTraderProfileQueryKey(address, { period: "ALL" }) }
          : {}),
      },
    },
  )

  const {
    data: chartPeriodProfile,
    isFetching: isChartFetching,
    isPlaceholderData: isChartPlaceholder,
  } = useGetTraderProfile(
    address ?? "",
    { period: periodParam },
    {
      client: { cache: "no-store" },
      query: {
        enabled: polymarketEnabled,
        staleTime: 0,
        structuralSharing: false,
        placeholderData: keepPreviousData,
        ...(address && polymarketEnabled
          ? { queryKey: getTraderProfileQueryKey(address, { period: periodParam }) }
          : {}),
      },
    },
  )

  /** Skeleton while range changes (avoid showing previous period’s curve as if it were current) */
  const showChartSkeleton =
    polymarketEnabled &&
    isChartFetching &&
    (isChartPlaceholder || chartPeriodProfile == null)

  const profile = snapshotProfile
  const isLoading = isSnapshotLoading

  const chartData: LwPnlChartPoint[] = useMemo(
    () =>
      (chartPeriodProfile?.pnlChart ?? []).map((point) => ({
        time: Math.floor(new Date(point.date).getTime() / 1000),
        value: point.pnl ?? 0,
      })),
    [chartPeriodProfile],
  )

  /**
   * Net change over the selected chart range (last − first point), not the ending level.
   * Matches Polymarket user-pnl semantics (cumulative curve in window).
   */
  const headlinePnl = useMemo(() => {
    if (chartData.length >= 2) {
      return chartData[chartData.length - 1].value - chartData[0].value
    }
    if (chartData.length === 0) {
      return chartPeriodProfile?.pnl ?? 0
    }
    return 0
  }, [chartData, chartPeriodProfile?.pnl])

  const recentTrades = profile?.recentTrades ?? []
  const filteredRecentTrades = useMemo(() => {
    if (tradeDays === "all") return recentTrades
    const cutoff = Date.now() - tradeDays * 86_400_000
    return recentTrades.filter((t) => new Date(t.timestamp).getTime() >= cutoff)
  }, [recentTrades, tradeDays])

  /** Activity tab: `walletActivity` from API, or synthesize from `recentTrades` if cache/API omitted the feed */
  const activityTableRows = useMemo(() => {
    if (!profile) return []
    const fromApi = profile.walletActivity
    if (fromApi && fromApi.length > 0) {
      return fromApi.map((r) => ({
        kind: r.kind,
        amount: r.amount,
        timestamp: r.timestamp,
        transactionHash: r.transactionHash ?? null,
        marketSlug: null as string | null,
      }))
    }
    const trades = profile.recentTrades ?? []
    return trades.map((t) => ({
      kind: t.side?.toLowerCase() === "sell" ? "SELL" : "BUY",
      amount: t.amount,
      timestamp: t.timestamp,
      transactionHash: null as string | null,
      marketSlug: (t.slug ?? null) as string | null,
    }))
  }, [profile])
  const activePositions = ((profile as any)?.activePositions ?? []).filter(
    (p: any) => !hideSmallPositions || (p.currentValue ?? 0) >= 1
  )
  const closedPositions = ((profile as any)?.closedPositions ?? []).filter(
    (p: any) => !hideSmallPositions || Math.abs(p.cashPnl ?? 0) >= 1
  )
  const portfolioValue = (profile as any)?.portfolioValue ?? 0
  const unrealizedPnl = (profile as any)?.unrealizedPnl ?? 0
  const realizedPnl = (profile as any)?.realizedPnl ?? 0
  const cashBalance = (profile as any)?.cashBalance ?? null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="!max-w-none !w-screen !h-[100dvh] !rounded-none lg:!w-[calc(100vw-80px)] lg:!h-[calc(100vh-80px)] lg:!rounded-lg p-0 gap-0 bg-card border-border overflow-hidden flex min-h-0 min-w-0 flex-col">
        {/* ── Header ── */}
        <div className="flex flex-col border-b border-border shrink-0">
          {/* Row 1: Avatar + Name + Close */}
          <div className="flex items-center gap-3 px-4 lg:px-6 py-2.5 lg:py-3 min-h-12 lg:min-h-14">
            {platform === 'kalshi' ? (
              <>
                <div className="flex flex-1 min-w-0 items-center gap-3">
                  <div className="h-9 w-9 rounded-full shrink-0 flex items-center justify-center bg-gradient-to-br from-lime-400 to-emerald-600 text-sm font-bold text-black">
                    {(nickname ?? '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-bold text-foreground truncate block">
                      @{nickname}
                    </span>
                    <span className="text-xs text-muted-foreground">Kalshi Trader</span>
                  </div>
                  {nickname && (
                    <div className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                      <Share2
                        className="h-4 w-4 cursor-pointer hover:text-foreground"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              `${window.location.origin}/top-traders?kalshi=${encodeURIComponent(nickname)}`,
                            )
                            toast.success("Profile link copied")
                          } catch {
                            toast.error("Failed to copy link")
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {nickname ? (
                    <ShareTraderButton
                      kalshiNickname={nickname}
                      timeframe={periodParam}
                      defaultNickname={shareCardDefaultNickname}
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-medium"
                      label="Card"
                    />
                  ) : null}
                  <button
                    onClick={() => onOpenChange(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Avatar + name; wallet line = [icons][address] so actions sit left of the address */}
                <div className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-primary/40 to-primary/10">
                    {profile?.avatarUrl ? (
                      <img src={String(profile.avatarUrl)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="block truncate text-sm font-bold text-foreground leading-tight">
                      {profile?.displayName ?? shortenAddress(address ?? "")}
                    </span>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-x-2">
                      <span className="min-w-0 shrink font-mono text-xs tabular-nums text-muted-foreground">
                        ({shortenAddress(address ?? "")})
                      </span>
                      <div className="flex shrink-0 items-center gap-1 text-muted-foreground sm:gap-1.5">
                        {addressCopied ? (
                          <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                        ) : (
                          <Copy
                            className="h-4 w-4 shrink-0 cursor-pointer hover:text-foreground"
                            onClick={handleCopyAddress}
                            aria-label="Copy wallet address"
                          />
                        )}
                        <Share2
                          className="h-4 w-4 shrink-0 cursor-pointer hover:text-foreground"
                          aria-label="Copy profile link"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(`${window.location.origin}/top-traders?profile=${address}`)
                              toast.success("Profile link copied")
                            } catch {
                              toast.error("Failed to copy link")
                            }
                          }}
                        />
                        <Star
                          className={cn(
                            "h-4 w-4 shrink-0 cursor-pointer hover:text-primary",
                            isTracked && "fill-primary text-primary",
                          )}
                          aria-label={isTracked ? "Untrack trader" : "Track trader"}
                          onClick={() => {
                            if (!address) return
                            onToggleTrack?.(address, profile?.displayName ?? undefined)
                          }}
                        />
                        <a
                          href={`https://polymarket.com/profile/${address}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                          aria-label="Open Polymarket profile"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <ShareTraderButton
                    subjectAddress={address}
                    timeframe={periodParam}
                    traderProfileForShareSeed={chartPeriodProfile ?? undefined}
                    defaultNickname={shareCardDefaultNickname}
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs font-medium"
                    label="Card"
                  />
                  <Button
                    size="sm"
                    className="h-7 border-border font-medium text-[11px] rounded px-2 lg:px-3 hidden sm:inline-flex"
                    onClick={() => setCopyTradeOpen(true)}
                  >
                    <span className="hidden lg:inline">Copy Trade</span>
                    <span className="lg:hidden">Copy</span>
                  </Button>
                  <button
                    onClick={() => onOpenChange(false)}
                    className="ml-0.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Scrollable body (min-w-0 so nested flex + overflow-x tables don’t blow layout at ~1200px) ── */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
          {/* Kalshi profile — entirely separate rendering path */}
          {platform === 'kalshi' && nickname ? (
            <KalshiTraderProfile nickname={nickname} />
          ) : isLoading ? (
            <TraderProfileModalBodySkeleton />
          ) : !profile ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground text-sm">
              Trader not found
            </div>
          ) : (
            <div className="w-full min-w-0">
              {/* ════ Two-column: Portfolio stats LEFT | PnL chart RIGHT ════ */}
              <div className="flex w-full min-w-0 flex-col border-b border-border lg:flex-row">
                {/* LEFT column — portfolio (stacked hero + metrics + stat cards) */}
                <div className="lg:w-[420px] shrink-0 p-4 lg:p-6 flex flex-col lg:border-r border-border">
                  {/* Portfolio value hero */}
                  <div className="pb-4 border-b border-border">
                    <div className="text-bold text-muted-foreground mb-1.5">Portfolio Value</div>
                    <div className="text-2xl sm:text-[28px] leading-none font-bold font-mono text-foreground tracking-tight">
                      {fmt(portfolioValue)}
                    </div>
                  </div>

                  {/* Cash + unrealized + realized */}
                  <div className="grid grid-cols-3 gap-3 py-4 border-b border-border">
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Cash Balance</div>
                      <div className="text-sm font-bold font-mono text-foreground tabular-nums truncate">
                        {cashBalance !== null ? fmtExact(cashBalance) : "—"}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Unrealized PnL</div>
                      <div
                        className={cn(
                          "text-sm font-bold font-mono tabular-nums",
                          unrealizedPnl >= 0 ? "text-success" : "text-destructive",
                        )}
                      >
                        {unrealizedPnl >= 0 && unrealizedPnl !== 0 ? "+" : ""}
                        {fmt(unrealizedPnl)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Realized PnL</div>
                      <div
                        className={cn(
                          "text-sm font-bold font-mono tabular-nums",
                          realizedPnl >= 0 ? "text-success" : "text-destructive",
                        )}
                      >
                        {realizedPnl >= 0 && realizedPnl !== 0 ? "+" : ""}
                        {fmt(realizedPnl)}
                      </div>
                    </div>
                  </div>

                  {/* Four stat cards */}
                  <div className="grid grid-cols-2 gap-2 pt-4">
                    <div className="rounded-lg bg-secondary/60 border border-border/70 px-3 py-3">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Total Trades</div>
                      <div className="text-[15px] font-bold tabular-nums text-foreground">
                        {fmtTradeCount(profile.totalTrades ?? 0)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-secondary/60 border border-border/70 px-3 py-3">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Win Rate</div>
                      <div
                        className={cn(
                          "text-[15px] font-bold tabular-nums",
                          winRateTailwindFromPoints(profile.winRate ?? 0),
                        )}
                      >
                        {(profile.winRate ?? 0).toFixed(1)}%
                      </div>
                    </div>
                    <div className="rounded-lg bg-secondary/60 border border-border/70 px-3 py-3">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Avg Trade Size</div>
                      <div className="text-[15px] font-bold font-mono tabular-nums text-foreground">
                        {fmt(profile.avgTradeSize)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-secondary/60 border border-border/70 px-3 py-3">
                      <div className="text-[11px] text-muted-foreground mb-1.5">Trade Volume</div>
                      <div className="text-[15px] font-bold font-mono tabular-nums text-foreground">
                        {fmt(profile.volume)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT column — PnL chart (range-only fetch; portfolio stays snapshot) */}
                <div className="flex min-h-[240px] min-w-0 flex-1 flex-col p-4 lg:min-h-[280px] lg:p-6">
                  {/* Chart header */}
                  <div className="flex items-start justify-between mb-2">
                    {showChartSkeleton ? (
                      <TraderProfileChartHeadlineSkeleton />
                    ) : (
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "text-2xl font-bold font-mono",
                            headlinePnl >= 0 ? "text-success" : "text-destructive",
                          )}
                        >
                          {headlinePnl >= 0 ? "+" : ""}
                          {fmt(headlinePnl)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-secondary text-[11px] font-bold text-muted-foreground">
                          PnL
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-0.5">
                      {CHART_PERIODS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setChartPeriod(p)}
                          className={cn(
                            "px-2.5 py-1 rounded text-[11px] font-medium transition-all",
                            chartPeriod === p
                              ? "bg-foreground text-background font-bold"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {CHART_PERIOD_LABELS[p]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="flex-1 min-h-0">
                    {showChartSkeleton ? (
                      <Skeleton className="h-full w-full min-h-[160px] rounded-md bg-secondary/40" />
                    ) : chartData.length > 1 ? (
                      <LwPnlChart key={periodParam} data={chartData} />
                    ) : (
                      <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                        No chart data for this period
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ════ Tabs bar ════ */}
              <div className="flex w-full min-w-0 items-center gap-3 overflow-x-auto border-b border-border px-4 scrollbar-none lg:gap-5 lg:px-6">
                {([
                  { id: "active" as const, label: "Active Positions", count: activePositions.length },
                  { id: "closed" as const, label: "Closed Positions", count: closedPositions.length },
                  { id: "trades" as const, label: "Trade History", count: recentTrades.length },
                  { id: "categories" as const, label: "Activity" },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative z-0 flex items-center gap-1.5 py-3 text-[15px] transition-colors whitespace-nowrap shrink-0",
                      activeTab === tab.id
                        ? "-mb-px z-[1] border-b-2 border-primary font-bold text-primary [border-bottom-color:var(--color-primary)]"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                    {"count" in tab && tab.count !== undefined && tab.count > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[12px] font-bold font-mono">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}

                {/* Right side: hide toggle + PNL summaries */}
                <div className="ml-auto hidden shrink-0 items-center gap-5 lg:flex">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-muted-foreground whitespace-nowrap">
                      Hide positions {"<"}$1
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideSmallPositions((v) => !v)}
                      className={cn(
                        "w-9 h-5 shrink-0 rounded-full transition-colors relative",
                        hideSmallPositions ? "bg-primary" : "bg-secondary border border-border"
                      )}
                    >
                      <div className={cn(
                        "w-3.5 h-3.5 rounded-full bg-white transition-transform absolute top-[3px]",
                        hideSmallPositions ? "translate-x-[18px]" : "translate-x-[3px]"
                      )} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-[12px]">
                    <span className="text-muted-foreground whitespace-nowrap">Total Unrealised PNL</span>
                    <span className={cn("font-mono font-bold text-[13px] tabular-nums", unrealizedPnl >= 0 ? "text-success" : "text-destructive")}>
                      {unrealizedPnl >= 0 ? "+" : ""}{fmt(unrealizedPnl)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[12px]">
                    <span className="text-muted-foreground whitespace-nowrap">Total Realised PNL</span>
                    <span className={cn("font-mono font-bold text-[13px] tabular-nums", realizedPnl >= 0 ? "text-success" : "text-destructive")}>
                      {realizedPnl >= 0 ? "+" : ""}{fmt(realizedPnl)}
                    </span>
                  </div>
                </div>
              </div>

              {/* ════ Tab content (full bleed width) ════ */}
              {activeTab === "active" && (
                <ActivePositionsTable
                  positions={activePositions}
                  subjectAddress={address}
                  shareCardDefaultNickname={shareCardDefaultNickname}
                />
              )}
              {activeTab === "closed" && (
                <ClosedPositionsTable
                  positions={closedPositions}
                  subjectAddress={address}
                  shareCardDefaultNickname={shareCardDefaultNickname}
                />
              )}

              {activeTab === "trades" && platform === "polymarket" && address && (
                <div className="flex w-full min-w-0 flex-col">
                  {/* Orders | Fills segmented control + time range (Polymarket-style single row) */}
                  <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 px-4 lg:px-6 py-3 border-b border-border bg-card/40">
                    <div
                      className="inline-flex h-9 shrink-0 items-center rounded-full border border-border bg-secondary/70 p-0.5"
                      role="group"
                      aria-label="Orders or fills"
                    >
                      <button
                        type="button"
                        onClick={() => setTradeFeedTab("orders")}
                        className={cn(
                          "h-8 rounded-full px-3.5 text-[12px] font-semibold transition-colors",
                          tradeFeedTab === "orders"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Orders
                      </button>
                      <button
                        type="button"
                        onClick={() => setTradeFeedTab("fills")}
                        className={cn(
                          "h-8 rounded-full px-3.5 text-[12px] font-semibold transition-colors",
                          tradeFeedTab === "fills"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Fills
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
                      {([7, 30, 90] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setTradeDays(d)}
                          className={cn(
                            "px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors",
                            tradeDays === d
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary",
                          )}
                        >
                          {d}d
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setTradeDays("all")}
                        className={cn(
                          "px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors",
                          tradeDays === "all"
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-secondary",
                        )}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => toast.info("Custom range coming soon")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Custom
                      </button>
                    </div>
                  </div>

                  {tradeFeedTab === "orders" ? (
                    <div className="py-16 text-center text-[15px] text-muted-foreground px-4">
                      No orders in this view. Switch to{" "}
                      <span className="font-semibold text-foreground">Fills</span> for individual executions.
                    </div>
                  ) : (
                    <div className="w-full min-w-0 overflow-x-auto">
                      <div className="flex w-full min-w-[980px] flex-col">
                        <div
                          className={cn(
                            "grid grid-cols-[minmax(0,1.55fr)_4.5rem_5.5rem_5.5rem_6.5rem_minmax(132px,0.95fr)_5rem] gap-x-3 items-center",
                            POSITION_TABLE_HEAD,
                          )}
                        >
                          <div>Market</div>
                          <div>Type</div>
                          <div className="text-right">Price</div>
                          <div className="text-right">Shares</div>
                          <div className="text-right whitespace-nowrap">Total ($)</div>
                          <div className="text-right whitespace-nowrap">Timestamp</div>
                          <div className="text-right whitespace-nowrap">Explorer</div>
                        </div>
                        <div className="flex flex-col">
                          {filteredRecentTrades.map((trade, i) => {
                            const isBuy = trade.side?.toLowerCase() === "buy"
                            const shares = tradeSharesFromUsd(trade.amount, trade.price)
                            const marketTitle = trade.outcome
                              ? `${trade.outcome} / ${trade.marketTitle}`
                              : trade.marketTitle
                            const href = tradeExplorerHref(trade, address)
                            return (
                              <div
                                key={`${trade.timestamp}-${i}`}
                                className={cn(
                                  "grid grid-cols-[minmax(0,1.55fr)_4.5rem_5.5rem_5.5rem_6.5rem_minmax(132px,0.95fr)_5rem] gap-x-3 items-center px-4 lg:px-6 py-3 border-b border-border last:border-b-0 hover:bg-secondary/15 transition-colors",
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0 pr-1">
                                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-70 hidden sm:block" aria-hidden />
                                  <MarketCell
                                    title={marketTitle}
                                    icon={(trade as any).icon}
                                    slug={(trade as any).slug}
                                    platform={(trade as any).platform}
                                    compact
                                    className="flex-1"
                                  />
                                </div>
                                <div
                                  className={cn(
                                    "text-[14px] font-bold uppercase tracking-wide",
                                    isBuy ? "text-success" : "text-destructive",
                                  )}
                                >
                                  {isBuy ? "BUY" : "SELL"}
                                </div>
                                <div className="text-right text-[14px] font-mono tabular-nums text-foreground">
                                  {(trade.price * 100).toFixed(2)}¢
                                </div>
                                <div className="text-right text-[14px] font-mono tabular-nums text-muted-foreground">
                                  {fmtTradeSharesDisplay(shares)}
                                </div>
                                <div className="text-right text-[14px] font-mono tabular-nums text-foreground">
                                  {fmt(trade.amount)}
                                </div>
                                <div className="text-right text-[13px] font-mono tabular-nums text-muted-foreground leading-snug">
                                  {fmtLastUpdatedDetailed(trade.timestamp)}
                                </div>
                                <div className="flex justify-end items-center self-stretch">
                                  {href ? (
                                    href.startsWith("/") ? (
                                      <Link
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        View
                                        <ExternalLink className="h-3.5 w-3.5" />
                                      </Link>
                                    ) : (
                                      <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        View
                                        <ExternalLink className="h-3.5 w-3.5" />
                                      </a>
                                    )
                                  ) : (
                                    <span className="text-[13px] text-muted-foreground">—</span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                          {!filteredRecentTrades.length && (
                            <div className="py-14 text-center text-base text-muted-foreground">
                              {recentTrades.length === 0
                                ? "No recent trades"
                                : "No trades in this time range"}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {activeTab === "trades" && !(platform === "polymarket" && address) && (
                <div className="flex w-full min-w-0 flex-col">
                  <div className="flex items-center px-4 lg:px-6 py-2.5 bg-secondary/50 border-b border-border">
                    <div className="flex-1 text-[13px] font-bold text-muted-foreground uppercase tracking-[0.45px]">Market</div>
                    <div className="w-16 shrink-0 text-[13px] font-bold text-muted-foreground uppercase tracking-[0.45px]">Side</div>
                    <div className="w-[4.5rem] shrink-0 text-[13px] font-bold text-muted-foreground uppercase tracking-[0.45px] text-right">Avg</div>
                    <div className="w-28 shrink-0 text-[13px] font-bold text-muted-foreground uppercase tracking-[0.45px] text-right">USD</div>
                  </div>
                  <div className="flex flex-col divide-y divide-border px-4 lg:px-6 pb-4">
                    {recentTrades.map((trade, i) => {
                      const isBuy = trade.side?.toLowerCase() === "buy"
                      return (
                        <div key={i} className="flex items-center py-3 hover:bg-secondary/20 transition-colors">
                          <div className="flex-1 min-w-0 pr-2">
                            <MarketCell
                              title={trade.marketTitle}
                              icon={(trade as any).icon}
                              slug={(trade as any).slug}
                              platform={(trade as any).platform}
                            />
                          </div>
                          <div className="w-16 shrink-0">
                            <div className={cn(
                              "px-2 py-0.5 rounded-[4px] w-fit text-[12px] font-bold uppercase",
                              isBuy ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                            )}>
                              {isBuy ? "BUY" : "SELL"}
                            </div>
                          </div>
                          <div className="w-[4.5rem] shrink-0 text-right text-[14px] font-mono text-foreground">
                            {(trade.price * 100).toFixed(0)}¢
                          </div>
                          <div className="w-28 shrink-0 text-right text-[14px] font-mono text-muted-foreground">
                            ${trade.amount.toLocaleString()}
                          </div>
                        </div>
                      )
                    })}
                    {!recentTrades.length && (
                      <div className="py-10 text-center text-base text-muted-foreground">No recent trades</div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "categories" && (
                <div className="w-full min-w-0 overflow-x-auto">
                  <div className="flex w-full min-w-[720px] flex-col">
                    <div className="grid grid-cols-[minmax(132px,0.9fr)_minmax(6rem,0.55fr)_minmax(5rem,0.4fr)_minmax(180px,1.1fr)] gap-x-4 items-center px-4 lg:px-6 py-2.5 bg-secondary/50 border-b border-border text-left">
                      <div className="text-[13px] font-bold text-muted-foreground">Type</div>
                      <div className="text-[13px] font-bold text-muted-foreground">Amount</div>
                      <div className="text-[13px] font-bold text-muted-foreground">Explorer</div>
                      <div className="text-[13px] font-bold text-muted-foreground">Timestamp</div>
                    </div>
                    <div className="flex flex-col">
                      {activityTableRows.map((row, i) => (
                        <div
                          key={`${row.timestamp}-${row.kind}-${i}`}
                          className="grid grid-cols-[minmax(132px,0.9fr)_minmax(6rem,0.55fr)_minmax(5rem,0.4fr)_minmax(180px,1.1fr)] gap-x-4 items-center px-4 lg:px-6 py-3 border-b border-border last:border-b-0 hover:bg-secondary/15 transition-colors text-left"
                        >
                          <div>
                            <span className="inline-flex px-2.5 py-1 rounded-md bg-secondary border border-border text-[13px] font-bold uppercase tracking-wide text-foreground">
                              {row.kind}
                            </span>
                          </div>
                          <div className="text-[14px] font-mono tabular-nums text-foreground">{fmt(row.amount)}</div>
                          <div>
                            {row.transactionHash ? (
                              <a
                                href={polygonTxExplorerUrl(row.transactionHash)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                View
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : row.marketSlug ? (
                              <Link
                                href={`/market/${row.marketSlug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                View
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            ) : platform === "polymarket" && address ? (
                              <a
                                href={`https://polymarket.com/profile/${address}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                View
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-[13px] text-muted-foreground">—</span>
                            )}
                          </div>
                          <div className="text-[13px] font-mono tabular-nums text-muted-foreground leading-snug">
                            {fmtLastUpdatedDetailed(row.timestamp)}
                          </div>
                        </div>
                      ))}
                      {!activityTableRows.length && (
                        <div className="py-14 px-4 text-center space-y-2 text-base text-muted-foreground">
                          <p>No activity data available</p>
                          <p className="text-[13px] max-w-lg mx-auto leading-relaxed">
                            This list uses Polymarket&apos;s activity feed (trades, redeems, rewards, etc.).
                            Bridge deposits may not appear there the same way as on polymarket.com. If you
                            still see trades under Trade History but not here, refresh after a cache update
                            or rely on Trade History for fills.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
      <CopyTradeConfigModal open={copyTradeOpen} onOpenChange={setCopyTradeOpen} prefillWallet={address} />
    </Dialog>
  )
}

function tradeExplorerHref(trade: { slug?: string | null }, wallet?: string): string | null {
  if (trade.slug) return `/market/${trade.slug}`
  if (wallet) return `https://polymarket.com/profile/${wallet}`
  return null
}

function polygonTxExplorerUrl(txHash: string): string {
  return `https://polygonscan.com/tx/${txHash}`
}

/* ─── Market cell (icon + title + platform badge, optionally clickable) ─── */

/** Headline row only — period pills stay interactive while chart refetches */
function TraderProfileChartHeadlineSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="h-9 w-36 bg-secondary" />
      <Skeleton className="h-6 w-11 rounded bg-secondary" />
    </div>
  )
}

/** Loading placeholder matching portfolio column + PnL chart + tabs + table strip */
function TraderProfileModalBodySkeleton() {
  return (
    <>
      <div className="flex flex-col lg:flex-row border-b border-border">
        <div className="lg:w-[420px] shrink-0 p-4 lg:p-6 flex flex-col lg:border-r border-border">
          <div className="pb-4 border-b border-border space-y-2">
            <Skeleton className="h-3.5 w-28 bg-secondary" />
            <Skeleton className="h-8 sm:h-9 w-44 max-w-full bg-secondary" />
          </div>
          <div className="grid grid-cols-3 gap-3 py-4 border-b border-border">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="min-w-0 space-y-2">
                <Skeleton className="h-3 w-20 bg-secondary" />
                <Skeleton className="h-4 w-full max-w-[96px] bg-secondary" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-lg bg-secondary/60 border border-border/70 px-3 py-3 space-y-2"
              >
                <Skeleton className="h-3 w-24 bg-secondary/80" />
                <Skeleton className="h-4 w-14 bg-secondary/80" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex-1 p-4 lg:p-6 flex flex-col min-h-[240px] lg:min-h-[280px]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-2">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-36 bg-secondary" />
              <Skeleton className="h-6 w-11 rounded bg-secondary" />
            </div>
            <div className="flex flex-wrap items-center gap-0.5 sm:justify-end">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-7 w-10 rounded bg-secondary" />
              ))}
            </div>
          </div>
          <div className="flex-1 min-h-[160px]">
            <Skeleton className="h-full w-full min-h-[160px] rounded-md bg-secondary/40" />
          </div>
        </div>
      </div>

      <div className="flex items-stretch border-b border-border px-4 lg:px-6 gap-3 lg:gap-5 overflow-hidden">
        <div className="flex items-center gap-3 lg:gap-5 py-3 shrink-0 overflow-x-auto scrollbar-none">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-5 w-[110px] sm:w-[128px] shrink-0 bg-secondary" />
          ))}
        </div>
        <div className="ml-auto hidden lg:flex items-center gap-6 py-3 shrink-0">
          <Skeleton className="h-5 w-40 bg-secondary" />
          <Skeleton className="h-5 w-36 bg-secondary" />
          <Skeleton className="h-5 w-36 bg-secondary" />
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-border bg-secondary/20">
        <Skeleton className="h-9 w-full max-w-[980px] mx-auto bg-secondary/50 rounded-sm" />
      </div>
      <div className="px-4 lg:px-6 divide-y divide-border">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="py-3 flex gap-3">
            <Skeleton className="h-9 w-9 rounded bg-secondary shrink-0" />
            <div className="flex-1 space-y-2 min-w-0">
              <Skeleton className="h-4 w-[72%] max-w-md bg-secondary" />
              <Skeleton className="h-3 w-24 bg-secondary/70" />
            </div>
            <Skeleton className="h-4 w-16 bg-secondary shrink-0 hidden sm:block" />
          </div>
        ))}
      </div>
    </>
  )
}

function MarketCell({
  title,
  icon,
  slug,
  platform,
  className,
  compact = false,
}: {
  title: string
  icon?: string | null
  slug?: string | null
  platform?: 'polymarket' | 'kalshi' | 'vezta' | null
  className?: string
  compact?: boolean
}) {
  const avatar = (
    <div className="relative shrink-0">
      <div
        className={cn(
          "rounded bg-secondary border border-border overflow-hidden flex items-center justify-center",
          compact ? "h-8 w-8" : "h-10 w-10",
        )}
      >
        {icon ? (
          <img src={icon} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className={cn("font-mono text-muted-foreground", compact ? "text-[11px]" : "text-[13px]")}>?</span>
        )}
      </div>
      {platform && platform !== 'vezta' && (
        <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-[3px] bg-card border border-border flex items-center justify-center overflow-hidden">
          <img
            src={platform === 'polymarket' ? '/polymarket/logos/icon-blue.svg' : '/kalshi/Kalshi_idXAaM9M7o_4.svg'}
            alt={platform}
            className="h-2.5 w-2.5"
          />
        </div>
      )}
    </div>
  )
  const label = (
    <span
      className={cn(
        "font-medium text-foreground leading-tight min-w-0",
        compact ? "text-[14px] line-clamp-1" : "text-[14px] line-clamp-2",
      )}
    >
      {title}
    </span>
  )

  if (slug) {
    return (
      <Link
        href={`/market/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={cn("flex items-center min-w-0 hover:text-primary transition-colors", compact ? "gap-2" : "gap-2.5", className)}
      >
        {avatar}
        {label}
      </Link>
    )
  }
  return (
    <div className={cn("flex items-center min-w-0", compact ? "gap-2" : "gap-2.5", className)}>
      {avatar}
      {label}
    </div>
  )
}

/* ─── Position tables (active vs closed use different column sets) ─── */

function fmtPositionShares(n: number): string {
  return Number(n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 })
}

function fmtLastUpdatedDetailed(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** Resolved market winner for binary Yes/No; otherwise best-effort from outcome + mark. */
function winningOutcomeLabel(pos: { outcome?: string; curPrice?: number }): string {
  const side = (pos.outcome ?? "").trim()
  const p = Number(pos.curPrice ?? 0)
  const lower = side.toLowerCase()
  if (lower === "yes") return p >= 0.5 ? "Yes" : "No"
  if (lower === "no") return p >= 0.5 ? "No" : "Yes"
  if (p >= 0.995) return side || "—"
  if (p <= 0.005) return "—"
  return side || "—"
}

const POSITION_TABLE_HEAD =
  "text-[12px] font-bold text-muted-foreground uppercase tracking-[0.4px] px-4 lg:px-6 py-2.5 bg-secondary/50 border-b border-border"

const POSITION_TABLE_ROW =
  "items-center px-4 lg:px-6 py-3 hover:bg-secondary/20 transition-colors border-b border-border last:border-b-0"

function positionShareIds(pos: any): { positionId?: string; marketId?: string } {
  return {
    positionId: pos.conditionId ?? pos.id ?? undefined,
    marketId: pos.conditionId ?? pos.marketId ?? undefined,
  }
}

const ACTIVE_GRID =
  "grid gap-x-2.5 grid-cols-[minmax(76px,0.44fr)_minmax(0,1.22fr)_minmax(80px,0.52fr)_minmax(80px,0.52fr)_minmax(58px,0.42fr)_minmax(86px,0.55fr)_minmax(58px,0.42fr)_minmax(78px,0.5fr)_minmax(118px,0.65fr)_40px]"

const CLOSED_GRID =
  "grid gap-x-2.5 grid-cols-[minmax(0,1.5fr)_minmax(80px,0.52fr)_minmax(80px,0.52fr)_minmax(58px,0.42fr)_minmax(78px,0.5fr)_minmax(92px,0.55fr)_minmax(118px,0.68fr)_40px]"

function ActivePositionsTable({
  positions,
  subjectAddress,
  shareCardDefaultNickname,
}: {
  positions: any[]
  subjectAddress?: string
  shareCardDefaultNickname?: string
}) {
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <div className="flex w-full min-w-[1040px] flex-col">
        <div className={cn(ACTIVE_GRID, POSITION_TABLE_HEAD, "items-center")}>
          <div className="whitespace-nowrap">Outcome</div>
          <div>Market</div>
          <div className="text-right">Bought</div>
          <div className="text-right">Sold</div>
          <div className="text-right whitespace-nowrap">Avg entry</div>
          <div className="text-right whitespace-nowrap">Cur. holdings</div>
          <div className="text-right whitespace-nowrap">Cur. price</div>
          <div className="text-right">PNL</div>
          <div className="text-right whitespace-nowrap">Last updated</div>
          <div />
        </div>
        <div className="flex flex-col">
          {positions.map((pos: any, i: number) => {
            const ids = positionShareIds(pos)
            return (
              <div key={i} className={cn(ACTIVE_GRID, POSITION_TABLE_ROW)}>
                <div className="min-w-0 flex items-start pt-0.5">
                  {pos.outcome ? (
                    <span
                      title={pos.outcome}
                      className={cn(
                        "max-w-full truncate px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                        pos.outcome?.toLowerCase() === "yes"
                          ? "bg-success/10 text-success"
                          : pos.outcome?.toLowerCase() === "no"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-secondary text-foreground border border-border/80",
                      )}
                    >
                      {pos.outcome}
                    </span>
                  ) : (
                    <span className="text-[12px] text-muted-foreground">—</span>
                  )}
                </div>
                <div className="min-w-0 pr-1">
                  <MarketCell
                    title={pos.title}
                    icon={pos.icon}
                    slug={pos.slug}
                    platform={pos.platform}
                  />
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-mono tabular-nums text-foreground">{fmt(pos.initialValue)}</div>
                  <div className="text-[12px] font-mono tabular-nums text-muted-foreground">
                    {fmtPositionShares(pos.size ?? 0)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-mono tabular-nums text-foreground">
                    {pos.redeemable ? fmt(pos.currentValue) : "$0"}
                  </div>
                  <div className="text-[12px] font-mono tabular-nums text-muted-foreground">
                    {pos.redeemable ? fmtPositionShares(pos.size ?? 0) : "0.00"}
                  </div>
                </div>
                <div className="text-right text-[14px] font-mono tabular-nums text-foreground whitespace-nowrap">
                  {(pos.avgPrice * 100).toFixed(1)}¢
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-mono tabular-nums text-foreground">{fmt(pos.currentValue)}</div>
                  <div className="text-[12px] font-mono tabular-nums text-muted-foreground">
                    {fmtPositionShares(pos.size ?? 0)}
                  </div>
                </div>
                <div className="text-right text-[14px] font-mono tabular-nums text-foreground whitespace-nowrap">
                  {(pos.curPrice * 100).toFixed(1)}¢
                </div>
                <div className="text-right">
                  <span
                    className={cn(
                      "text-[14px] font-mono font-semibold tabular-nums",
                      (pos.cashPnl ?? 0) >= 0 ? "text-success" : "text-destructive",
                    )}
                  >
                    {(pos.cashPnl ?? 0) >= 0 ? "+" : ""}
                    {fmt(pos.cashPnl ?? 0)}
                  </span>
                </div>
                <div className="text-right text-[13px] font-mono tabular-nums text-muted-foreground leading-snug">
                  {fmtLastUpdatedDetailed(pos.endDate)}
                </div>
                <div className="flex justify-end items-center self-stretch">
                  <SharePnlButton
                    type="POSITION"
                    positionId={ids.positionId}
                    marketId={ids.marketId}
                    subjectAddress={subjectAddress}
                    defaultNickname={shareCardDefaultNickname}
                    className="text-muted-foreground hover:text-foreground h-8 w-8 p-0"
                    title="Share position"
                    iconOnly
                  />
                </div>
              </div>
            )
          })}
          {!positions.length && (
            <div className="py-12 text-center text-base text-muted-foreground">No positions</div>
          )}
        </div>
      </div>
    </div>
  )
}

function ClosedPositionsTable({
  positions,
  subjectAddress,
  shareCardDefaultNickname,
}: {
  positions: any[]
  subjectAddress?: string
  shareCardDefaultNickname?: string
}) {
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <div className="flex w-full min-w-[880px] flex-col">
        <div className={cn(CLOSED_GRID, POSITION_TABLE_HEAD, "items-center")}>
          <div>Market</div>
          <div className="text-right">Bought</div>
          <div className="text-right">Sold</div>
          <div className="text-right whitespace-nowrap">Avg entry</div>
          <div className="text-right">PNL</div>
          <div className="text-right whitespace-nowrap">Winning outcome</div>
          <div className="text-right whitespace-nowrap">Last updated</div>
          <div />
        </div>
        <div className="flex flex-col">
          {positions.map((pos: any, i: number) => {
            const ids = positionShareIds(pos)
            const marketTitle = pos.outcome ? `${pos.outcome} / ${pos.title}` : pos.title
            return (
              <div key={i} className={cn(CLOSED_GRID, POSITION_TABLE_ROW)}>
                <div className="min-w-0 pr-1">
                  <MarketCell title={marketTitle} icon={pos.icon} slug={pos.slug} platform={pos.platform} />
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-mono tabular-nums text-foreground">{fmt(pos.initialValue)}</div>
                  <div className="text-[12px] font-mono tabular-nums text-muted-foreground">
                    {fmtPositionShares(pos.size ?? 0)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-mono tabular-nums text-foreground">
                    {pos.redeemable ? fmt(pos.currentValue) : "$0"}
                  </div>
                  <div className="text-[12px] font-mono tabular-nums text-muted-foreground">
                    {pos.redeemable ? fmtPositionShares(pos.size ?? 0) : "0.00"}
                  </div>
                </div>
                <div className="text-right text-[14px] font-mono tabular-nums text-foreground whitespace-nowrap">
                  {(pos.avgPrice * 100).toFixed(1)}¢
                </div>
                <div className="text-right">
                  <span
                    className={cn(
                      "text-[14px] font-mono font-semibold tabular-nums",
                      (pos.cashPnl ?? 0) >= 0 ? "text-success" : "text-destructive",
                    )}
                  >
                    {(pos.cashPnl ?? 0) >= 0 ? "+" : ""}
                    {fmt(pos.cashPnl ?? 0)}
                  </span>
                </div>
                <div className="text-right text-[14px] font-medium text-foreground leading-snug">
                  {winningOutcomeLabel(pos)}
                </div>
                <div className="text-right text-[13px] font-mono tabular-nums text-muted-foreground leading-snug">
                  {fmtLastUpdatedDetailed(pos.endDate)}
                </div>
                <div className="flex justify-end items-center self-stretch">
                  <SharePnlButton
                    type="POSITION"
                    positionId={ids.positionId}
                    marketId={ids.marketId}
                    subjectAddress={subjectAddress}
                    defaultNickname={shareCardDefaultNickname}
                    className="text-muted-foreground hover:text-foreground h-8 w-8 p-0"
                    title="Share position"
                    iconOnly
                  />
                </div>
              </div>
            )
          })}
          {!positions.length && (
            <div className="py-12 text-center text-base text-muted-foreground">No positions</div>
          )}
        </div>
      </div>
    </div>
  )
}
