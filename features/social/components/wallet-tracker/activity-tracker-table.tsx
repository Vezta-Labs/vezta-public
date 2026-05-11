"use client"

import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ActivityEntry {
  id: string
  side: "Buy" | "Sell"
  timestamp: string
  trader: string
  traderDisplayName?: string
  market: string
  marketIcon?: string
  outcome: string
  price: number
  shares: number
  amount: number
}

function formatTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}k`
  return `$${value.toFixed(2)}`
}

function formatShares(value: number): string {
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`
  return value.toFixed(0)
}

interface ActivityTrackerTableProps {
  entries: ActivityEntry[]
  isLoading?: boolean
}

export function ActivityTrackerTable({ entries, isLoading }: ActivityTrackerTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-muted-foreground">Loading activity...</div>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-muted-foreground">No activity found</div>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px]">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Trade</th>
            <th className="text-left text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Trader</th>
            <th className="text-left text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Market</th>
            <th className="text-left text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Outcome</th>
            <th className="text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Price</th>
            <th className="text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Shares</th>
            <th className="text-right text-[11px] font-medium text-muted-foreground tracking-wider px-4 py-3">Amount</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.id}
              className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
            >
              {/* Trade: side + timestamp */}
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-medium",
                      entry.side === "Buy" ? "text-success" : "text-destructive",
                    )}
                  >
                    {entry.side}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{formatTime(entry.timestamp)}</span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </div>
              </td>

              {/* Trader */}
              <td className="px-4 py-3">
                <span className="text-sm font-mono text-foreground">
                  {entry.traderDisplayName || `${entry.trader.slice(0, 6)}..${entry.trader.slice(-4)}`}
                </span>
              </td>

              {/* Market */}
              <td className="px-4 py-3 max-w-[300px]">
                <span className="text-sm text-foreground truncate block">{entry.market}</span>
              </td>

              {/* Outcome */}
              <td className="px-4 py-3">
                <span className="text-sm px-2 py-0.5 rounded bg-secondary text-foreground">
                  {entry.outcome}
                </span>
              </td>

              {/* Price */}
              <td className="px-4 py-3 text-right">
                <span className="text-sm font-mono text-foreground">
                  {(entry.price * 100).toFixed(1)}&cent;
                </span>
              </td>

              {/* Shares */}
              <td className="px-4 py-3 text-right">
                <span className="text-sm font-mono text-foreground">{formatShares(entry.shares)}</span>
              </td>

              {/* Amount */}
              <td className="px-4 py-3 text-right">
                <span className="text-sm font-mono text-foreground">{formatCurrency(entry.amount)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
