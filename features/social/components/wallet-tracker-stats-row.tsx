"use client"

import { useMemo } from "react"
import { ArrowUpDown, Calendar, Share2, Wallet, Timer } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { useIsXlDesktop } from "@/hooks/use-media-query"
import { useGetTrackedWalletDetail } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWalletDetail"
import type { GetTrackedWalletDetailQueryParamsPeriodEnumKey } from "@/lib/api/gen/models/GetTrackedWalletDetail"
import type { TrackedWallet } from "@/lib/types/wallet-tracker"
import { LwPnlChart, type LwPnlChartPoint } from "@/components/ui/lw-pnl-chart"

type PnlPeriod = "1d" | "7d" | "30d" | "Max"

const PERIOD_TO_API: Record<PnlPeriod, GetTrackedWalletDetailQueryParamsPeriodEnumKey> = {
  "1d": "1d",
  "7d": "7d",
  "30d": "30d",
  Max: "all",
}

interface WalletTrackerStatsRowProps {
  wallet: TrackedWallet
  period?: PnlPeriod
}

function formatCompact(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`
  return `$${value.toFixed(2)}`
}

export function WalletTrackerStatsRow({ wallet, period = "Max" }: WalletTrackerStatsRowProps) {
  const isXl = useIsXlDesktop()
  const apiPeriod = PERIOD_TO_API[period]
  const { data: detail } = useGetTrackedWalletDetail(wallet.address, { period: apiPeriod })

  const portfolioValue = detail?.portfolioValue ?? 0
  const unrealizedPnl = detail?.unrealizedPnl ?? 0
  const realizedPnl = detail?.realizedPnl ?? 0
  const totalValue = portfolioValue > 0 ? portfolioValue : detail?.volume ?? wallet.volume
  const tradeableBalance = Math.max(0, totalValue - Math.abs(unrealizedPnl))
  const walletAge = detail?.streak ? `${detail.streak}d streak` : "—"

  const pnlChartData = useMemo((): LwPnlChartPoint[] => {
    if (!detail?.pnlChart?.length) return []
    return detail.pnlChart.map((pt) => ({
      time: Math.floor(new Date(pt.date).getTime() / 1000),
      value: pt.pnl,
    }))
  }, [detail?.pnlChart])

  const balanceProps = {
    totalValue,
    unrealizedPnl,
    tradeableBalance,
    roi: detail?.roi ?? wallet.roi,
    walletAge,
  }

  if (!isXl) {
    return (
      <div className="flex flex-col h-full overflow-auto">
        <div className="grid grid-cols-2 shrink-0 border-b border-border">
          <BalanceCard {...balanceProps} className="border-r border-border" />
          <PerformanceCard wallet={wallet} detail={detail ?? null} />
        </div>
        <div className="flex-1 min-h-[200px]">
          <PnlChart chartData={pnlChartData} />
        </div>
      </div>
    )
  }

  return (
    <ResizablePanelGroup orientation="horizontal" className="h-full">
      <ResizablePanel defaultSize="22%" minSize="15%" maxSize="50%">
        <BalanceCard {...balanceProps} className="border-r border-border" />
      </ResizablePanel>

      <ResizableHandle className="hover:after:bg-primary/50 transition-colors" />

      <ResizablePanel defaultSize="56%" minSize="10%" className="overflow-hidden">
        <PnlChart chartData={pnlChartData} />
      </ResizablePanel>

      <ResizableHandle className="hover:after:bg-primary/50 transition-colors" />

      <ResizablePanel defaultSize="22%" minSize="15%" maxSize="50%">
        <PerformanceCard wallet={wallet} detail={detail ?? null} className="border-l border-border" />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

function BalanceCard({
  totalValue,
  unrealizedPnl,
  tradeableBalance,
  roi,
  walletAge,
  className,
}: {
  totalValue: number
  unrealizedPnl: number
  tradeableBalance: number
  roi: number
  walletAge: string
  className?: string
}) {
  const pnlPositive = unrealizedPnl >= 0

  return (
    <div className={cn("w-full h-full overflow-hidden p-5 flex flex-col gap-3", className)}>
      {/* Top row */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold font-display">Balance</span>
        <div className="flex items-center gap-1 text-muted-foreground">
          <ArrowUpDown className="h-3 w-3" />
          <span className="text-xs font-mono font-medium">USD</span>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Portfolio Value */}
      <div>
        <span className="text-[11px] text-muted-foreground font-display font-medium">
          Portfolio Value
        </span>
        <div className="text-[28px] font-bold font-mono leading-tight">
          {formatCompact(totalValue)}
        </div>
      </div>

      {/* Unrealized PNL */}
      <div>
        <span className="text-[11px] text-muted-foreground font-display font-medium">
          Unrealized PnL
        </span>
        <div
          className={cn(
            "text-lg font-semibold font-mono",
            pnlPositive ? "text-success" : "text-destructive"
          )}
        >
          {pnlPositive ? "+" : "-"}{formatCompact(Math.abs(unrealizedPnl))}
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Bottom row */}
      <div className="flex items-end justify-between mt-auto">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] text-muted-foreground font-display font-medium">
            Tradeable Balance
          </span>
          <span className="text-base font-semibold font-mono">
            {formatCompact(tradeableBalance)}
          </span>
        </div>
        <div className="flex flex-col gap-1 items-end">
          <span className="text-[11px] text-muted-foreground font-display font-medium">
            ROI
          </span>
          <div className="flex items-center gap-2">
            <Wallet className="h-3 w-3 text-muted-foreground" />
            <span className={cn("text-xs font-mono font-medium", roi >= 0 ? "text-success" : "text-destructive")}>
              {roi >= 0 ? "+" : ""}{roi.toFixed(1)}%
            </span>
            <Timer className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs font-mono font-medium text-muted-foreground">{walletAge}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function PnlChart({ chartData }: { chartData: LwPnlChartPoint[] }) {
  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-background min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 shrink-0">
        <span className="text-sm font-semibold font-display">PNL</span>
        <Calendar className="h-4 w-4 text-muted-foreground" />
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-0 min-w-0 px-1 pb-1 overflow-hidden">
        {chartData.length > 1 ? (
          <LwPnlChart data={chartData} />
        ) : (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No chart data
          </div>
        )}
      </div>
    </div>
  )
}

function PerformanceCard({ wallet, detail, className }: { wallet: TrackedWallet; detail: import("@/lib/api/gen/models/WalletDetailResponseDto").WalletDetailResponseDto | null; period?: PnlPeriod; className?: string }) {
  const totalPnl = detail?.pnl ?? wallet.pnl
  const realizedPnl = detail?.realizedPnl ?? 0
  const totalWins = detail?.totalWins ?? 0
  const totalLosses = detail?.totalLosses ?? 0
  const totalTxns = detail?.tradeCount ?? 0
  const winRate = detail?.winRate ?? wallet.winRate
  const bestTrade = detail?.bestTrade ?? 0
  const avgTradeSize = detail?.avgTradeSize ?? 0

  const winPct = totalTxns > 0 ? Math.round(winRate) : 0
  const lossPct = 100 - winPct

  return (
    <div className={cn("w-full h-full overflow-hidden p-5 flex flex-col gap-2.5", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold font-display">Performance</span>
        <Share2 className="h-4 w-4 text-muted-foreground" />
      </div>

      {/* Stats list */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between h-6">
          <span className="text-xs text-muted-foreground font-display">Total PnL</span>
          <span className={cn("text-[13px] font-semibold font-mono", totalPnl >= 0 ? "text-success" : "text-destructive")}>
            {totalPnl >= 0 ? "+" : "-"}{formatCompact(Math.abs(totalPnl))}
          </span>
        </div>
        <div className="flex items-center justify-between h-6">
          <span className="text-xs text-muted-foreground font-display">Realized PnL</span>
          <span className={cn("text-[13px] font-semibold font-mono", realizedPnl >= 0 ? "text-success" : "text-destructive")}>
            {realizedPnl >= 0 ? "+" : "-"}{formatCompact(Math.abs(realizedPnl))}
          </span>
        </div>
        <div className="flex items-center justify-between h-6">
          <span className="text-xs text-muted-foreground font-display">Resolved</span>
          <div className="flex items-center gap-1 font-mono text-[13px]">
            <span className="text-success">{totalWins.toLocaleString()}W</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-destructive">{totalLosses.toLocaleString()}L</span>
          </div>
        </div>
        <div className="flex items-center justify-between h-6">
          <span className="text-xs text-muted-foreground font-display">Win Rate</span>
          <span className="text-[13px] font-semibold font-mono">{winRate.toFixed(1)}%</span>
        </div>
        <div className="flex items-center justify-between h-6">
          <span className="text-xs text-muted-foreground font-display">Total Trades</span>
          <span className="text-[13px] font-mono">{totalTxns.toLocaleString()}</span>
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Trade stats */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between h-5">
          <span className="text-xs text-muted-foreground font-display">Best Trade</span>
          <span className="text-xs font-mono text-success">{formatCompact(bestTrade)}</span>
        </div>
        <div className="flex items-center justify-between h-5">
          <span className="text-xs text-muted-foreground font-display">Avg Trade</span>
          <span className="text-xs font-mono">{formatCompact(avgTradeSize)}</span>
        </div>
      </div>

      {/* Win/Loss Bar */}
      <div className="flex rounded overflow-hidden h-2">
        {winPct > 0 && (
          <div style={{ width: `${winPct}%` }} className="h-full bg-success" />
        )}
        {lossPct > 0 && (
          <div style={{ width: `${lossPct}%` }} className="h-full bg-destructive" />
        )}
      </div>
    </div>
  )
}
