"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet"
import { formatUsd, shortenAddress, cn } from "@/lib/utils"
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts"
import {
  getTraderProfileQueryKey,
  useGetTraderProfile,
} from "@/lib/api/gen/hooks/leaderboardController/useGetTraderProfile"
import { Copy, Check, X, User, UserPlus, Share2, Ellipsis, BarChart2, Trophy } from "lucide-react"
import { toast } from "@/lib/toast"
import { CopyTradeConfigModal } from "@/features/social/components/copy-trade-config-modal"
import { StatMetricCard } from "@/components/ui/stat-metric-card"
import { TableSkeleton } from "@/components/states/table-skeleton"

const CHART_PERIODS = ["1D", "1W", "1M", "ALL"] as const
type ChartPeriod = (typeof CHART_PERIODS)[number]

const API_PERIOD_MAP: Record<ChartPeriod, string> = {
  "1D": "1D",
  "1W": "7D",
  "1M": "30D",
  "ALL": "ALL",
}

function formatChartValue(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
  if (Math.abs(v) >= 1_000) return `$${Math.round(v / 1_000)}K`
  return `$${v.toLocaleString()}`
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const val = payload[0]?.value ?? 0
  const isPos = val >= 0
  return (
    <div className="bg-card border border-border rounded px-3 py-2 text-xs shadow-lg">
      <div className={cn("font-bold font-mono", isPos ? "text-success" : "text-destructive")}>
        {isPos ? "+" : ""}{formatChartValue(val)}
      </div>
      {payload[0]?.payload?.label && (
        <div className="text-muted-foreground mt-0.5">{payload[0].payload.label}</div>
      )}
    </div>
  )
}

export function TraderProfileSheet({
  open,
  onOpenChange,
  address,
  period,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  address?: string
  period?: string
}) {
  const [activeTab, setActiveTab] = useState<"trades" | "categories">("trades")
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>("ALL")
  const [addressCopied, setAddressCopied] = useState(false)
  const [copyTradeOpen, setCopyTradeOpen] = useState(false)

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

  const { data: profile, isLoading } = useGetTraderProfile(
    address ?? "",
    { period: periodParam },
    {
      client: { cache: "no-store" },
      query: {
        enabled: !!(open && address),
        staleTime: 0,
        structuralSharing: false,
        ...(address
          ? { queryKey: getTraderProfileQueryKey(address, { period: periodParam }) }
          : {}),
      },
    },
  )

  // Build chart data with labels
  const chartData = (profile?.pnlChart ?? []).map((point, i, arr) => ({
    idx: i,
    pnl: point.pnl ?? 0,
    label: point.date ?? `Day ${i + 1}`,
  }))

  const isChartPositive = chartData.length > 1
    ? (chartData[chartData.length - 1].pnl ?? 0) >= (chartData[0].pnl ?? 0)
    : true
  const chartColor = isChartPositive ? "#22C55E" : "#EF4444"

  /** Net change over the selected chart range (last − first point), not the ending level */
  const headlinePnl =
    chartData.length >= 2
      ? (chartData[chartData.length - 1].pnl ?? 0) - (chartData[0].pnl ?? 0)
      : chartData.length === 0
        ? (profile?.pnl ?? 0)
        : 0
  const isHeadlinePositive = headlinePnl >= 0

  const recentTrades = profile?.recentTrades ?? []

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-[720px] p-0 gap-0 bg-card border-border overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-12 border-b border-border shrink-0">
          <span className="text-base font-semibold text-foreground">Trader Profile</span>
          <button
            onClick={() => onOpenChange(false)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-5">
              <TableSkeleton rows={5} />
            </div>
          ) : !profile ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
              Trader not found
            </div>
          ) : (
            <>
              {/* ── Profile header ── */}
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="h-16 w-16 rounded-full shrink-0 relative overflow-hidden flex items-center justify-center bg-gradient-to-b from-primary to-[#1A3A00]">
                    {profile.avatarUrl ? (
                      <img src={String(profile.avatarUrl)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-7 w-7 text-primary" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold text-foreground truncate">{profile.displayName}</h2>
                      <div className="px-2 py-0.5 rounded-[4px] bg-primary text-black text-[10px] font-bold uppercase tracking-[0.5px]">PRO</div>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground mt-0.5">
                      <span className="text-[12px] font-mono">{shortenAddress(profile.address)}</span>
                      {addressCopied ? (
                        <Check className="h-3 w-3 text-success transition-colors" />
                      ) : (
                        <Copy className="h-3 w-3 cursor-pointer hover:text-foreground transition-colors" onClick={handleCopyAddress} />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[12px]">
                      <span className="text-foreground font-semibold">#{profile.rank}</span>
                      <span className="text-muted-foreground">Rank</span>
                      <span className="text-border">·</span>
                      <span className="text-foreground font-semibold">{profile.totalTrades.toLocaleString()}</span>
                      <span className="text-muted-foreground">Predictions</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      className="h-8 bg-primary text-black hover:bg-primary/90 font-bold text-[12px] rounded-md gap-1.5 px-3"
                      onClick={() => toast.info("Follow feature coming soon")}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Follow
                    </Button>
                    <Button
                      className="h-8 border-border font-medium text-[12px] rounded-md gap-1.5 px-3"
                      onClick={() => setCopyTradeOpen(true)}
                    >
                      Copy Trade
                    </Button>
                    <button
                      className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                      onClick={async () => {
                        const url = `${window.location.origin}/top-traders?profile=${address}`
                        try {
                          await navigator.clipboard.writeText(url)
                          toast.success("Profile link copied")
                        } catch {
                          toast.error("Failed to copy link")
                        }
                      }}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      className="h-8 w-8 flex items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                      onClick={() => toast.info("More options coming soon")}
                    >
                      <Ellipsis className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-4 gap-2.5">
                  <StatMetricCard
                    label="Total PNL"
                    value={`${profile.pnl >= 0 ? "+" : "-"}${formatUsd(Math.abs(profile.pnl))}`}
                    change={`${profile.roi >= 0 ? "+" : ""}${profile.roi.toFixed(1)}%`}
                    isPositive={profile.pnl >= 0}
                  />
                  <StatMetricCard
                    label="Win Rate"
                    value={`${profile.winRate.toFixed(1)}%`}
                    change={`${profile.totalWins}W / ${profile.totalLosses}L`}
                    isPositive={profile.winRate >= 50}
                  />
                  <StatMetricCard
                    label="Total Volume"
                    value={formatUsd(profile.volume)}
                    change={`Avg $${Math.round(profile.avgTradeSize).toLocaleString()}`}
                    isPositive={true}
                  />
                  <StatMetricCard
                    label="Best Trade"
                    value={formatUsd(profile.bestTrade)}
                    change={`Streak: ${profile.streak > 0 ? "+" : ""}${profile.streak}`}
                    isPositive={profile.bestTrade >= 0}
                  />
                </div>
              </div>

              {/* ── PnL Chart (always visible) ── */}
              <div className="mx-5 mb-4 border border-border rounded-lg overflow-hidden bg-background/50">
                {/* Chart header */}
                <div className="flex items-center justify-between px-4 pt-3 pb-1">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <BarChart2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-[12px] font-medium text-muted-foreground">Profit / Loss</span>
                    </div>
                    {chartData.length > 0 && (
                      <div className={cn(
                        "text-2xl font-bold font-mono mt-0.5",
                        isHeadlinePositive ? "text-success" : "text-destructive"
                      )}>
                        {isHeadlinePositive ? "+" : ""}
                        {formatChartValue(headlinePnl)}
                      </div>
                    )}
                  </div>
                  {/* Period selector */}
                  <div className="flex items-center gap-0.5 bg-secondary rounded-md p-0.5">
                    {CHART_PERIODS.map((p) => (
                      <button
                        key={p}
                        onClick={() => setChartPeriod(p)}
                        className={cn(
                          "px-2.5 py-1 rounded text-[11px] font-medium transition-all",
                          chartPeriod === p
                            ? "bg-primary text-black font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chart */}
                {chartData.length > 1 ? (
                  <ResponsiveContainer key={periodParam} width="100%" height={140}>
                    <AreaChart data={chartData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pnlGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartColor} stopOpacity={0.15} />
                          <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="label" hide />
                      <YAxis hide domain={["auto", "auto"]} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="pnl"
                        stroke={chartColor}
                        strokeWidth={2}
                        fill="url(#pnlGradient)"
                        dot={(dotProps) => {
                          const { cx, cy, index } = dotProps
                          if (index !== chartData.length - 1 || cx == null || cy == null) return null
                          return (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={2}
                              fill={chartColor}
                              stroke="hsl(var(--background))"
                              strokeWidth={0.75}
                            />
                          )
                        }}
                        activeDot={{ r: 1.5, fill: chartColor }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[140px] flex items-center justify-center text-sm text-muted-foreground">
                    {isLoading ? "Loading chart…" : "No chart data for this period"}
                  </div>
                )}
              </div>

              {/* ── Tabs: Trade History | Categories ── */}
              <div className="flex border-b border-border px-5 gap-4">
                {[
                  { id: "trades" as const, label: "Trade History", count: recentTrades.length || undefined },
                  { id: "categories" as const, label: "Categories", icon: Trophy },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-1.5 py-3 text-[13px] transition-all relative",
                      activeTab === tab.id
                        ? "text-foreground font-bold border-b-2 border-primary"
                        : "text-muted-foreground font-medium hover:text-foreground"
                    )}
                  >
                    {tab.label}
                    {tab.count && (
                      <div className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold font-mono ml-0.5">
                        {tab.count}
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Trade History */}
              {activeTab === "trades" && (
                <div className="flex flex-col">
                  <div className="flex items-center px-5 py-2 bg-secondary/50 border-b border-border">
                    <div className="flex-1 text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px]">Market</div>
                    <div className="w-14 text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px]">Side</div>
                    <div className="w-14 text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px] text-right">Avg</div>
                    <div className="w-20 text-[11px] font-bold text-muted-foreground uppercase tracking-[0.5px] text-right">USD</div>
                  </div>
                  <div className="flex flex-col divide-y divide-border px-5 pb-4">
                    {recentTrades.map((trade, i) => {
                      const isBuy = trade.side?.toLowerCase() === "buy"
                      return (
                        <div key={i} className="flex items-center py-2.5 hover:bg-secondary/20 transition-colors">
                          <div className="flex-1 flex items-center gap-2 min-w-0">
                            <span className="text-[12px] font-medium text-foreground truncate">{trade.marketTitle}</span>
                          </div>
                          <div className="w-14">
                            <div className={cn(
                              "px-2 py-0.5 rounded-[4px] w-fit text-[10px] font-bold uppercase",
                              isBuy ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                            )}>
                              {isBuy ? "BUY" : "SELL"}
                            </div>
                          </div>
                          <div className="w-14 text-right text-[12px] font-mono text-foreground">
                            {(trade.price * 100).toFixed(0)}¢
                          </div>
                          <div className="w-20 text-right text-[12px] font-mono text-muted-foreground">
                            ${trade.amount.toLocaleString()}
                          </div>
                        </div>
                      )
                    })}
                    {!recentTrades.length && (
                      <div className="py-10 text-center text-sm text-muted-foreground">No recent trades</div>
                    )}
                  </div>
                </div>
              )}

              {/* Categories */}
              {activeTab === "categories" && (
                <div className="p-5">
                  <div className="grid grid-cols-2 gap-2.5">
                    {(profile.topCategories ?? []).map((cat, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 bg-secondary/50 rounded-md border border-border"
                      >
                        <span className="text-[13px] font-semibold capitalize">{cat.category}</span>
                        <span className="text-[12px] font-mono text-muted-foreground">{formatUsd(cat.volume)}</span>
                      </div>
                    ))}
                    {!profile.topCategories?.length && (
                      <div className="col-span-2 py-10 text-center text-sm text-muted-foreground">
                        No category data available
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
      <CopyTradeConfigModal
        open={copyTradeOpen}
        onOpenChange={setCopyTradeOpen}
        prefillWallet={address}
      />
    </Sheet>
  )
}
