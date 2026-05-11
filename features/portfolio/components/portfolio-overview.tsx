"use client"

import { TrendingUp, TrendingDown, DollarSign, Wallet, BarChart3, Copy, ArrowDownToLine, ArrowUpFromLine, KeyRound, RefreshCw } from "lucide-react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { useSimulatedUpdates } from "@/hooks/use-simulated-updates"
import { useGetPortfolioSummary } from "@/lib/api/gen/hooks/portfolioController"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"
import { toast } from "@/lib/toast"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
import { XIcon } from "@/components/icons/x-icon"

interface PortfolioOverviewProps {
  onShareClick: () => void
  onDepositClick: () => void
  onWithdrawClick: () => void
  onExportClick: () => void
}

export function PortfolioOverview({ onShareClick, onDepositClick, onWithdrawClick, onExportClick }: PortfolioOverviewProps) {
  const { data: summary, refetch: refetchSummary } = useGetPortfolioSummary()
  const { data: walletsData, refetch: refetchWallets } = useGetSubWallets()
  const { visible: balanceVisible } = useBalanceVisibility()

  async function handleRefresh() {
    await Promise.all([refetchSummary(), refetchWallets()])
    toast.success("Balance refreshed")
  }

  const polygon = walletsData?.polygon
  const solana = walletsData?.solana

  const baseStats = {
    totalValue: Number(summary?.totalValue ?? 0),
    availableBalance: Number(summary?.availableBalance ?? 0),
    totalPnl: Number(summary?.totalPnl ?? 0),
    totalPnlPercent: Number(summary?.totalPnlPercent ?? 0),
    todayPnl: Number(summary?.todayPnl ?? 0),
    winRate: Number(summary?.winRate ?? 0),
    totalTrades: Number(summary?.totalTrades ?? 0),
    activePositions: Number(summary?.activePositions ?? 0),
    bestTrade: Number(summary?.bestTrade ?? 0),
  }

  const stats = useSimulatedUpdates(
    baseStats,
    ['totalValue', 'availableBalance', 'totalPnl', 'totalPnlPercent', 'todayPnl'],
    3000
  )

  function copyAddress(addr: string, label: string) {
    navigator.clipboard.writeText(addr)
    toast.success(`${label} address copied`)
  }

  return (
    <div className="space-y-0">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-2">
        <h1 className="text-xl font-bold">Portfolio</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            className="h-7 px-3 text-xs border-border text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="h-3 w-3 mr-1.5" />
            Refresh
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onShareClick}
            className="h-7 px-3 text-xs border-border text-muted-foreground hover:text-foreground"
          >
            <XIcon className="h-3 w-3 mr-1.5" />
            Share
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 md:gap-3">
        <StatCard
          icon={<DollarSign className="h-3 w-3" />}
          label="Total Value"
          value={
            balanceVisible ? (
              <AnimatedNumber
                value={baseStats.totalValue}
                triggerValue={stats.totalValue}
                format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 0 }}
                className="text-lg md:text-xl font-bold"
              />
            ) : (
              <span className="text-lg md:text-xl font-bold font-mono">{HIDDEN_VALUE}</span>
            )
          }
        />
        <StatCard
          icon={<Wallet className="h-3 w-3" />}
          label="Available Balance"
          value={
            balanceVisible ? (
              <AnimatedNumber
                value={baseStats.availableBalance}
                triggerValue={stats.availableBalance}
                format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 0 }}
                className="text-lg md:text-xl font-bold"
              />
            ) : (
              <span className="text-lg md:text-xl font-bold font-mono">{HIDDEN_VALUE}</span>
            )
          }
        />
        <StatCard
          icon={baseStats.totalPnl >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          label="Total PnL"
          pnl={baseStats.totalPnl}
          value={
            balanceVisible ? (
              <AnimatedNumber
                value={baseStats.totalPnl}
                triggerValue={stats.totalPnl}
                format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 0, signDisplay: 'always' }}
                className={cn("text-lg md:text-xl font-bold", baseStats.totalPnl >= 0 ? "text-success" : "text-destructive")}
              />
            ) : (
              <span className={cn("text-lg md:text-xl font-bold font-mono", baseStats.totalPnl >= 0 ? "text-success" : "text-destructive")}>{HIDDEN_VALUE}</span>
            )
          }
          sub={
            balanceVisible ? (
              <AnimatedNumber
                value={baseStats.totalPnlPercent / 100}
                triggerValue={stats.totalPnlPercent / 100}
                format={{ style: 'percent', minimumFractionDigits: 1, signDisplay: 'always' }}
                className={cn("text-[10px] md:text-xs", baseStats.totalPnl >= 0 ? "text-success" : "text-destructive")}
              />
            ) : undefined
          }
        />
        <StatCard
          icon={<BarChart3 className="h-3 w-3" />}
          label="Today's PnL"
          pnl={baseStats.todayPnl}
          value={
            balanceVisible ? (
              <AnimatedNumber
                value={baseStats.todayPnl}
                triggerValue={stats.todayPnl}
                format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 0, signDisplay: 'always' }}
                className={cn("text-lg md:text-xl font-bold", baseStats.todayPnl >= 0 ? "text-success" : "text-destructive")}
              />
            ) : (
              <span className={cn("text-lg md:text-xl font-bold font-mono", baseStats.todayPnl >= 0 ? "text-success" : "text-destructive")}>{HIDDEN_VALUE}</span>
            )
          }
        />
      </div>

      {/* Sub-Wallets & Actions */}
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {/* Wallet address pills */}
        {polygon?.address && (
          <WalletPill
            icon={<Image src="/polygon/logo.svg" alt="Polygon" width={16} height={16} className="shrink-0 rounded-full" />}
            address={polygon.depositAddress || polygon.address}
            balance={balanceVisible ? polygon.balance?.usdc : undefined}
            onCopy={() => copyAddress(polygon.depositAddress || polygon.address!, "Polygon")}
          />
        )}
        {solana?.address && (
          <WalletPill
            icon={<Image src="/solana/logo.svg" alt="Solana" width={16} height={16} className="shrink-0" />}
            address={solana.depositAddress || solana.address}
            balance={balanceVisible ? solana.balance?.usdc : undefined}
            onCopy={() => copyAddress(solana.depositAddress || solana.address!, "Solana")}
          />
        )}

        {/* Deposit / Withdraw buttons */}
        <Button
          size="sm"
          variant="outline"
          onClick={onDepositClick}
          className="h-7 px-3 text-xs border-border text-muted-foreground hover:text-foreground w-full sm:w-auto"
        >
          <ArrowDownToLine className="h-3 w-3 mr-1.5" />
          Deposit
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onWithdrawClick}
          className="h-7 px-3 text-xs border-border text-muted-foreground hover:text-foreground w-full sm:w-auto"
        >
          <ArrowUpFromLine className="h-3 w-3 mr-1.5" />
          Withdraw
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onExportClick}
          className="h-7 px-3 text-xs border-border text-muted-foreground hover:text-foreground w-full sm:w-auto"
        >
          <KeyRound className="h-3 w-3 mr-1.5" />
          Export
        </Button>
      </div>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  sub,
  pnl,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  pnl?: number
}) {
  return (
    <div className="bg-card border border-border rounded-md p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        {value}
        {sub}
      </div>
    </div>
  )
}

function WalletPill({
  icon,
  address,
  balance,
  onCopy,
}: {
  icon: React.ReactNode
  address: string
  balance?: string
  onCopy: () => void
}) {
  return (
    <button
      onClick={onCopy}
      className="group flex items-center gap-1.5 h-7 px-2.5 bg-card border border-border rounded-md hover:border-muted-foreground/40 transition-colors w-full sm:w-auto min-w-0"
    >
      {icon}
      <code className="text-xs font-mono text-muted-foreground group-hover:text-foreground transition-colors truncate max-w-[140px] sm:max-w-none">
        {address.slice(0, 6)}...{address.slice(-4)}
      </code>
      {balance && (
        <span className="text-xs font-mono text-foreground/70 ml-0.5 truncate max-w-[70px] sm:max-w-none">
          ${balance}
        </span>
      )}
      <Copy className="h-3 w-3 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
    </button>
  )
}
