"use client"

import { useMemo } from "react"

interface DepthLevel {
  price: number
  size: number
  total: number
}

type OrderBookSide = { price: number; size: number }[]

function buildDepth(levels: OrderBookSide, direction: "bid" | "ask", limit = 20): DepthLevel[] {
  if (!levels?.length) return []
  const sorted = [...levels].sort((a, b) => direction === "bid" ? b.price - a.price : a.price - b.price)
  const sliced = sorted.slice(0, limit)
  let total = 0
  return sliced.map((l) => {
    total += l.size
    return { price: l.price, size: l.size, total }
  })
}

export function DepthChart({
  basePrice,
  orderBook,
}: {
  basePrice: number
  orderBook?: { bids: OrderBookSide; asks: OrderBookSide }
}) {
  const bids = useMemo(() => buildDepth(orderBook?.bids ?? [], "bid"), [orderBook])
  const asks = useMemo(() => buildDepth(orderBook?.asks ?? [], "ask"), [orderBook])

  const maxTotal = Math.max(
    bids[bids.length - 1]?.total || 0,
    asks[asks.length - 1]?.total || 0
  )

  const hasData = bids.length > 0 || asks.length > 0

  return (
    <div className="w-full h-full min-h-50 relative bg-background p-6 flex flex-col">
      {!hasData ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-[10px] font-mono text-muted-foreground">No order book data</span>
        </div>
      ) : (
        <>
          <div className="flex-1 flex gap-1 items-end relative min-h-0">
            {/* Bids (Green) */}
            <div className="flex-1 h-full flex items-end justify-end gap-px">
              {bids.slice().reverse().map((level, i) => (
                <div
                  key={i}
                  className="bg-success/20 border-t border-success/40 relative group"
                  style={{
                    height: `${(level.total / maxTotal) * 100}%`,
                    width: `${100 / Math.max(bids.length, 1)}%`,
                  }}
                >
                  <div className="absolute inset-0 bg-success/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>

            {/* Mid line */}
            <div className="w-0.5 h-full bg-border relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 px-2 py-1 bg-secondary border border-border rounded-sm text-[10px] font-mono whitespace-nowrap">
                Spread: {(Math.max((asks[0]?.price ?? basePrice) - (bids[0]?.price ?? basePrice), 0) * 100).toFixed(1)}¢
              </div>
            </div>

            {/* Asks (Red) */}
            <div className="flex-1 h-full flex items-end justify-start gap-px">
              {asks.map((level, i) => (
                <div
                  key={i}
                  className="bg-destructive/20 border-t border-destructive/40 relative group"
                  style={{
                    height: `${(level.total / maxTotal) * 100}%`,
                    width: `${100 / Math.max(asks.length, 1)}%`,
                  }}
                >
                  <div className="absolute inset-0 bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>

            {/* Labels */}
            <div className="absolute bottom-1 left-0 w-full flex justify-between text-[10px] font-mono text-muted-foreground">
              <span>{(bids[bids.length - 1]?.price ?? basePrice) * 100 > 0 ? ((bids[bids.length - 1]?.price ?? basePrice) * 100).toFixed(1) : "0.0"}¢</span>
              <span>{(basePrice * 100).toFixed(1)}¢</span>
              <span>{(asks[asks.length - 1]?.price ?? basePrice) * 100 > 0 ? ((asks[asks.length - 1]?.price ?? basePrice) * 100).toFixed(1) : "0.0"}¢</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-success" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Bids: {Math.round(bids[bids.length - 1]?.total ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-destructive" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Asks: {Math.round(asks[asks.length - 1]?.total ?? 0).toLocaleString()}</span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">Liquidity: {Math.round((bids[bids.length - 1]?.total ?? 0) + (asks[asks.length - 1]?.total ?? 0)).toLocaleString()}</span>
          </div>
        </>
      )}
    </div>
  )
}
