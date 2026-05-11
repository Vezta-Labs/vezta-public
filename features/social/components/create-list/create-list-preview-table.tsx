"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { LeaderboardTrader } from "@/lib/types/leaderboard"

function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(2)}k`
  return `$${value.toFixed(2)}`
}

function formatPnl(value: number): string {
  const prefix = value >= 0 ? "+" : ""
  return prefix + formatCurrency(value)
}

interface CreateListPreviewTableProps {
  traders: LeaderboardTrader[]
  isLoading?: boolean
}

export function CreateListPreviewTable({ traders, isLoading }: CreateListPreviewTableProps) {
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading preview...</div>
      </div>
    )
  }

  if (traders.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">No wallets match the current filters</div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden">
      <table className="w-full table-fixed">
        <thead className="sticky top-0 bg-card z-10">
          <tr className="border-b border-border">
            <th className="w-[40%] text-left text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-2.5">Name</th>
            <th className="w-[15%] text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-2.5">Win Rate</th>
            <th className="w-[12%] text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-2.5">Trades</th>
            <th className="w-[15%] text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-2.5">Volume</th>
            <th className="w-[18%] text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-2.5">PnL</th>
          </tr>
        </thead>
        <tbody>
          {traders.map((trader) => (
            <tr
              key={trader.address}
              className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarImage src={trader.avatarUrl} alt={trader.displayName} />
                    <AvatarFallback className="text-xs bg-secondary">
                      {trader.displayName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 overflow-hidden">
                    <div className="text-sm font-medium text-foreground truncate">{trader.displayName}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {trader.address.slice(0, 4)}..{trader.address.slice(-4)}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-right text-sm text-foreground">
                {trader.winRate.toFixed(1)}%
              </td>
              <td className="px-4 py-3 text-right text-sm text-foreground font-mono">
                {trader.trades.toLocaleString()}
              </td>
              <td className="px-4 py-3 text-right text-sm text-foreground font-mono">
                {formatCurrency(trader.volume)}
              </td>
              <td className="px-4 py-3 text-right text-sm font-mono">
                <span className={trader.pnl >= 0 ? "text-success" : "text-destructive"}>
                  {formatPnl(trader.pnl)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
