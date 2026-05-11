"use client"

import { useMemo } from "react"
import type { OrderBook } from "@/lib/types"
import { cn } from "@/lib/utils"

function formatOBPrice(p: number) {
  return (p * 100).toFixed(1) + "\u00A2"
}

function formatOBSize(s: number) {
  if (s >= 1000) return (s / 1000).toFixed(1) + "K"
  return s.toLocaleString()
}

export function OrderBookTab({ orderBook }: { orderBook: OrderBook }) {
  const maxBidTotal = useMemo(
    () => Math.max(...orderBook.bids.map((l) => l.total), 1),
    [orderBook.bids]
  )
  const maxAskTotal = useMemo(
    () => Math.max(...orderBook.asks.map((l) => l.total), 1),
    [orderBook.asks]
  )

  return (
    <div className="h-full flex flex-col">
      {/* Spread */}
      <div className="flex items-center justify-center gap-4 py-2 border-b border-border text-xs">
        <span className="text-muted-foreground">
          Spread: <span className="font-[family-name:var(--font-mono)] text-foreground">{formatOBPrice(orderBook.spread)}</span>
        </span>
        <span className="text-muted-foreground">
          (<span className="font-[family-name:var(--font-mono)] text-foreground">{orderBook.spreadPercent.toFixed(2)}%</span>)
        </span>
      </div>

      {/* Columns */}
      <div className="flex-1 flex overflow-hidden">
        {/* Bids (left) */}
        <div className="flex-1 overflow-auto border-r border-border">
          <table className="w-full table-fixed text-xs">
            <thead className="sticky top-0 bg-background z-10">
              <tr>
                <th className="px-2 py-1.5 text-left font-medium text-muted-foreground uppercase tracking-wider">Price</th>
                <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider">Size</th>
                <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider">Total</th>
              </tr>
            </thead>
            <tbody>
              {orderBook.bids.map((level, i) => (
                <tr key={i} className="relative">
                  <td className="px-2 py-1 font-[family-name:var(--font-mono)] text-success relative z-10">
                    {formatOBPrice(level.price)}
                  </td>
                  <td className="px-2 py-1 text-right font-[family-name:var(--font-mono)] text-foreground relative z-10">
                    {formatOBSize(level.size)}
                  </td>
                  <td className="px-2 py-1 text-right font-[family-name:var(--font-mono)] text-muted-foreground relative z-10">
                    {formatOBSize(level.total)}
                  </td>
                  {/* Depth bar */}
                  <td className="absolute inset-0 pointer-events-none" aria-hidden>
                    <div
                      className="h-full bg-success/10 transition-all"
                      style={{ width: `${(level.total / maxBidTotal) * 100}%` }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Asks (right) */}
        <div className="flex-1 overflow-auto">
          <table className="w-full table-fixed text-xs">
            <thead className="sticky top-0 bg-background z-10">
              <tr>
                <th className="px-2 py-1.5 text-left font-medium text-muted-foreground uppercase tracking-wider">Price</th>
                <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider">Size</th>
                <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider">Total</th>
              </tr>
            </thead>
            <tbody>
              {orderBook.asks.map((level, i) => (
                <tr key={i} className="relative">
                  <td className="px-2 py-1 font-[family-name:var(--font-mono)] text-destructive relative z-10">
                    {formatOBPrice(level.price)}
                  </td>
                  <td className="px-2 py-1 text-right font-[family-name:var(--font-mono)] text-foreground relative z-10">
                    {formatOBSize(level.size)}
                  </td>
                  <td className="px-2 py-1 text-right font-[family-name:var(--font-mono)] text-muted-foreground relative z-10">
                    {formatOBSize(level.total)}
                  </td>
                  <td className="absolute inset-0 pointer-events-none" aria-hidden>
                    <div
                      className="h-full bg-destructive/10 ml-auto transition-all"
                      style={{ width: `${(level.total / maxAskTotal) * 100}%` }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
