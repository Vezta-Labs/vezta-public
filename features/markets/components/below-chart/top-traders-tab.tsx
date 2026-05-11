"use client"

import { useMemo } from "react"
import { Copy, Loader2 } from "lucide-react"
import { cn, shortenAddress, formatUsd, formatUsdExact, timeAgo } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { useSort, SortHeader } from "./use-sort"
import { useGetMarketTopTraders } from "@/lib/api/gen/hooks/marketsController"

interface TopTrader {
  rank: number
  address: string
  solBalance: number
  lastActive: string
  boughtAmount: number
  boughtAvgMc: number
  boughtTxCount: number
  soldAmount: number
  soldAvgMc: number
  soldTxCount: number
  realized: number
  realizedPercent: number
  pnl: number
  pnlPercent: number
  remainingUsd: number
  remainingPercent: number
}

type SortKey = "solBalance" | "boughtAmount" | "soldAmount" | "realized" | "pnl" | "remainingUsd"

const accessor = (t: TopTrader, key: SortKey): number => t[key]

export function TopTradersTab({ marketId }: { marketId: string }) {
  const { data: tradersData, isLoading } = useGetMarketTopTraders(marketId)

  const raw: TopTrader[] = useMemo(() => {
    if (!tradersData?.traders) return []
    return tradersData.traders.map((t: any, i: number) => ({
      rank: i + 1,
      address: t.address ?? t.walletAddress ?? '',
      solBalance: 0,
      lastActive: t.lastTradeAt ? timeAgo(t.lastTradeAt) : '—',
      boughtAmount: t.totalBought ?? 0,
      boughtAvgMc: 0,
      boughtTxCount: t.buyCount ?? 0,
      soldAmount: t.totalSold ?? 0,
      soldAvgMc: 0,
      soldTxCount: t.sellCount ?? 0,
      realized: t.realizedPnl ?? 0,
      realizedPercent: t.realizedPnlPercent ?? 0,
      pnl: t.pnl ?? t.unrealizedPnl ?? 0,
      pnlPercent: t.pnlPercent ?? t.roi ?? 0,
      remainingUsd: t.shares ?? 0,
      remainingPercent: 0,
    }))
  }, [tradersData])

  const { sortKey, sortDir, toggle, sorted } = useSort<SortKey>("pnl", "desc")

  const traders = useMemo(() => {
    const s = sorted(raw, accessor)
    return s.map((t, i) => ({ ...t, rank: i + 1 }))
  }, [raw, sortKey, sortDir])

  const hp = { currentKey: sortKey, currentDir: sortDir, onSort: toggle }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (traders.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-xs text-muted-foreground">No top traders data available.</p>
      </div>
    )
  }

  return (
    <div className="overflow-auto h-full">
      <table className="w-full border-collapse text-[11px]">
        <thead className="sticky top-0 bg-background z-10">
          <tr>
            <th className="px-2 py-1.5 text-left font-medium text-muted-foreground uppercase tracking-wider w-[40px]">#</th>
            <th className="px-2 py-1.5 text-left font-medium text-muted-foreground uppercase tracking-wider min-w-[140px]">Wallet</th>
            <SortHeader label="SOL Bal" sortKey="solBalance" {...hp} />
            <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider">Last Active</th>
            <SortHeader label="Bought / Avg MC" sortKey="boughtAmount" {...hp} />
            <SortHeader label="Sold / Avg MC" sortKey="soldAmount" {...hp} />
            <SortHeader label="Realized" sortKey="realized" {...hp} />
            <SortHeader label="PnL" sortKey="pnl" {...hp} />
            <SortHeader label="Remaining USD" sortKey="remainingUsd" {...hp} />
          </tr>
        </thead>
        <tbody>
          {traders.map((trader) => (
            <tr
              key={trader.address}
              className="border-b border-border/50 hover:bg-secondary/50 transition-colors"
            >
              <td className="px-2 py-1.5 text-muted-foreground">
                {trader.rank <= 3 ? (
                  <span className={cn(
                    "inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold",
                    trader.rank === 1 && "bg-yellow-500/20 text-yellow-400",
                    trader.rank === 2 && "bg-gray-400/20 text-gray-300",
                    trader.rank === 3 && "bg-orange-600/20 text-orange-400"
                  )}>
                    {trader.rank}
                  </span>
                ) : (
                  trader.rank
                )}
              </td>
              <td className="px-2 py-1.5">
                <button
                  className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-foreground hover:text-primary transition-colors group"
                  onClick={() => {
                    navigator.clipboard.writeText(trader.address)
                    toast.success("Address copied")
                  }}
                >
                  {shortenAddress(trader.address)}
                  <Copy className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground" />
                </button>
              </td>
              <td className="px-2 py-1.5 text-right font-[family-name:var(--font-mono)] text-foreground">
                {trader.solBalance.toFixed(1)}
              </td>
              <td className="px-2 py-1.5 text-right font-[family-name:var(--font-mono)] text-muted-foreground">
                {trader.lastActive}
              </td>
              <td className="px-2 py-1.5 text-right">
                <div className="flex flex-col items-end">
                  <span className="font-[family-name:var(--font-mono)] text-foreground">
                    {formatUsd(trader.boughtAmount)}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-muted-foreground text-[10px]">
                    {formatUsd(trader.boughtAvgMc)} / {trader.boughtTxCount} TXs
                  </span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right">
                <div className="flex flex-col items-end">
                  <span className="font-[family-name:var(--font-mono)] text-foreground">
                    {formatUsd(trader.soldAmount)}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-muted-foreground text-[10px]">
                    {formatUsd(trader.soldAvgMc)} / {trader.soldTxCount} TXs
                  </span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right">
                <div className="flex flex-col items-end">
                  <span className={cn(
                    "font-[family-name:var(--font-mono)]",
                    trader.realized > 0 ? "text-success" : trader.realized < 0 ? "text-destructive" : "text-foreground"
                  )}>
                    {trader.realized > 0 ? "+" : ""}{formatUsdExact(trader.realized)}
                  </span>
                  <span className={cn(
                    "font-[family-name:var(--font-mono)] text-[10px]",
                    trader.realizedPercent > 0 ? "text-success" : trader.realizedPercent < 0 ? "text-destructive" : "text-foreground"
                  )}>
                    {trader.realizedPercent > 0 ? "+" : ""}{trader.realizedPercent.toFixed(1)}%
                  </span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right">
                <div className="flex flex-col items-end">
                  <span className={cn(
                    "font-[family-name:var(--font-mono)] font-medium",
                    trader.pnl > 0 ? "text-success" : trader.pnl < 0 ? "text-destructive" : "text-foreground"
                  )}>
                    {trader.pnl > 0 ? "+" : ""}{formatUsdExact(trader.pnl)}
                  </span>
                  <span className={cn(
                    "font-[family-name:var(--font-mono)] text-[10px]",
                    trader.pnlPercent > 0 ? "text-success" : trader.pnlPercent < 0 ? "text-destructive" : "text-foreground"
                  )}>
                    {trader.pnlPercent > 0 ? "+" : ""}{trader.pnlPercent.toFixed(1)}%
                  </span>
                </div>
              </td>
              <td className="px-2 py-1.5 text-right">
                <div className="flex flex-col items-end">
                  <span className="font-[family-name:var(--font-mono)] text-foreground">
                    {formatUsd(trader.remainingUsd)}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-muted-foreground text-[10px]">
                    {trader.remainingPercent.toFixed(1)}%
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
