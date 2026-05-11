"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import type { OrderBook, OrderBookLevel } from "@/lib/types"
import { cn, formatSide } from "@/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

// Tick sizes in cents — matches Fireplace's options
export const TICK_SIZES = [0.1, 0.2, 0.5, 1, 2, 5] as const
export type TickSize = (typeof TICK_SIZES)[number]

export function tickLabel(t: TickSize) {
  return t < 1 ? `${t}¢` : `${t}¢`
}

function formatOBPrice(priceCents: number, tick: TickSize) {
  // Show enough decimals based on tick size
  const decimals = tick < 1 ? 1 : 0
  return priceCents.toFixed(decimals) + "¢"
}

function formatShares(s: number) {
  if (s >= 1_000_000) return (s / 1_000_000).toFixed(2) + "M"
  if (s >= 1000) return (s / 1000).toFixed(2) + "K"
  return s.toFixed(2)
}

function formatUsdTotal(s: number) {
  if (s >= 1_000_000) return "$" + (s / 1_000_000).toFixed(1) + "M"
  if (s >= 1000) return "$" + (s / 1000).toFixed(1) + "K"
  return "$" + s.toFixed(1)
}

/**
 * Aggregate order book levels by tick size.
 * For bids: round price DOWN to nearest tick (floor) so orders stay at or below real price.
 * For asks: round price UP to nearest tick (ceil) so orders stay at or above real price.
 */
function aggregateLevels(
  levels: OrderBookLevel[],
  tickCents: TickSize,
  side: "bid" | "ask",
): { priceCents: number; size: number; total: number }[] {
  const buckets = new Map<number, number>()

  for (const level of levels) {
    const priceCents = level.price * 100
    // Bids round down, asks round up
    const bucket =
      side === "bid"
        ? Math.floor(priceCents / tickCents) * tickCents
        : Math.ceil(priceCents / tickCents) * tickCents
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + level.size)
  }

  // Sort: bids descending, asks ascending
  const sorted = [...buckets.entries()].sort((a, b) =>
    side === "bid" ? b[0] - a[0] : a[0] - b[0],
  )

  // Compute cumulative totals
  let cumulative = 0
  return sorted.map(([priceCents, size]) => {
    cumulative += size
    return { priceCents, size, total: cumulative }
  })
}

export function OrderBookPanel({
  orderBook,
  marketId: _marketId,
  selectedOutcome = "yes",
  onPriceClick,
  isShortDuration = false,
  tick: controlledTick,
  onTickChange,
  compact = false,
}: {
  orderBook: OrderBook
  marketId?: string
  selectedOutcome?: "yes" | "no"
  onPriceClick?: (priceCents: number) => void
  isShortDuration?: boolean
  /** Controlled tick — when provided, the internal tick state and selector are bypassed. */
  tick?: TickSize
  onTickChange?: (t: TickSize) => void
  /** Compact mode: hide the top header (tick selector lives outside) and use a single-line ratio bar. */
  compact?: boolean
}) {
  const [internalTick, setInternalTick] = useState<TickSize>(0.1)
  const tick = controlledTick ?? internalTick
  const setTick = onTickChange ?? setInternalTick
  const [precisionOpen, setPrecisionOpen] = useState(false)

  // The parent already merges the live WS book with the REST snapshot and
  // inverts prices for the NO/Down outcome — just trust the prop so switching
  // Up↔Down actually flips what we render.
  const activeBook: OrderBook = orderBook

  // Aggregate bids and asks by tick size
  const aggregatedBids = useMemo(
    () => aggregateLevels(activeBook.bids, tick, "bid"),
    [activeBook.bids, tick],
  )
  const aggregatedAsks = useMemo(
    () => aggregateLevels(activeBook.asks, tick, "ask"),
    [activeBook.asks, tick],
  )

  const bidDepth = useMemo(
    () => aggregatedBids.reduce((sum, b) => sum + b.size, 0),
    [aggregatedBids],
  )
  const askDepth = useMemo(
    () => aggregatedAsks.reduce((sum, a) => sum + a.size, 0),
    [aggregatedAsks],
  )
  const totalDepth = bidDepth + askDepth
  const bidPercent = totalDepth > 0 ? Math.round((bidDepth / totalDepth) * 100) : 50
  const askPercent = 100 - bidPercent

  // Asks list auto-sticks to bottom (where the spread/real price is).
  // If the user scrolls up to inspect higher asks, we stop forcing scroll
  // until they return near the bottom.
  const asksScrollRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)

  useLayoutEffect(() => {
    const el = asksScrollRef.current
    if (el && stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [aggregatedAsks, tick])

  useEffect(() => {
    const el = asksScrollRef.current
    if (!el) return
    const onScroll = () => {
      stickToBottomRef.current =
        el.scrollHeight - el.scrollTop - el.clientHeight < 8
    }
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [])

  const maxBidTotal = useMemo(
    () => aggregatedBids.length > 0 ? Math.max(...aggregatedBids.map((l) => l.total)) : 1,
    [aggregatedBids],
  )
  const maxAskTotal = useMemo(
    () => aggregatedAsks.length > 0 ? Math.max(...aggregatedAsks.map((l) => l.total)) : 1,
    [aggregatedAsks],
  )

  const sideLabel = formatSide(selectedOutcome, isShortDuration)

  return (
    <div className={cn("h-full flex flex-col bg-background min-w-[200px]", !compact && "border-l border-border")}>
      {/* Header — hidden in compact mode (parent renders a shared one) */}
      {!compact && (
        <div className="flex items-center justify-between px-3 h-10 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Order Book</span>
            <span className="text-[10px] text-muted-foreground">({sideLabel})</span>
          </div>
          <Popover open={precisionOpen} onOpenChange={setPrecisionOpen}>
            <PopoverTrigger asChild>
              <button className="flex items-center gap-1 px-2 py-1 rounded border border-border bg-secondary text-xs font-mono text-foreground hover:border-border/80 transition-colors">
                {tickLabel(tick)}
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-24 p-1 border-border bg-card">
              {TICK_SIZES.map((t) => (
                <button
                  key={t}
                  onClick={() => { setTick(t); setPrecisionOpen(false) }}
                  className={cn(
                    "w-full px-2 py-1.5 text-xs font-mono text-left rounded transition-colors",
                    t === tick ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary",
                  )}
                >
                  {tickLabel(t)}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Bid/Ask ratio bar — in compact mode the side label sits inline on the left */}
      <div className="px-3 py-1.5 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          {compact && (
            <span
              className={cn(
                "text-[10px] font-bold uppercase tracking-wider shrink-0 w-9",
                selectedOutcome === "yes" ? "text-success" : "text-destructive",
              )}
            >
              {sideLabel}
            </span>
          )}
          <span className="text-[10px] font-mono font-bold text-success shrink-0">
            B {bidPercent}%
          </span>
          <div className="flex-1 h-1.5 rounded-full overflow-hidden flex bg-secondary">
            <div
              className="h-full bg-success/70 transition-all duration-300"
              style={{ width: `${bidPercent}%` }}
            />
            <div
              className="h-full bg-destructive/70 transition-all duration-300"
              style={{ width: `${askPercent}%` }}
            />
          </div>
          <span className="text-[10px] font-mono font-bold text-destructive shrink-0">
            S {askPercent}%
          </span>
        </div>
      </div>

      {/* Order book table */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {/* Column headers */}
        <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider border-b border-border/50 shrink-0">
          <span>Price (¢)</span>
          <span className="text-right">Shares</span>
          <span className="text-right">Total (USD)</span>
        </div>

        {/* Asks (sells) - pinned to bottom of scroll container, or placeholder when empty */}
        {aggregatedAsks.length === 0 ? (
          <div className="shrink-0 px-3 py-2 text-center text-[10px] italic text-muted-foreground/70 border-b border-border/40">
            No asks
          </div>
        ) : (
        <div ref={asksScrollRef} className="flex-1 overflow-auto min-h-0">
          <div className="min-h-full flex flex-col justify-end">
            {[...aggregatedAsks].reverse().map((level, i) => (
              <div
                key={`ask-${i}`}
                className="grid grid-cols-3 px-3 py-[3px] text-[11px] font-mono relative hover:bg-secondary/30 transition-colors cursor-pointer"
                onClick={() => onPriceClick?.(level.priceCents)}
              >
                <div
                  className="absolute inset-0 bg-destructive/15 pointer-events-none"
                  style={{ width: `${(level.total / maxAskTotal) * 100}%` }}
                />
                <span className="text-destructive relative z-10">
                  {formatOBPrice(level.priceCents, tick)}
                </span>
                <span className="text-right text-foreground/80 relative z-10">
                  {formatShares(level.size)}
                </span>
                <span className="text-right text-muted-foreground relative z-10">
                  {formatUsdTotal((level.priceCents / 100) * level.size)}
                </span>
              </div>
            ))}
          </div>
        </div>
        )}

        {/* Spread divider */}
        <div className="flex items-center justify-between px-3 py-1.5 border-y border-border/50 shrink-0 bg-secondary/20">
          <span className="text-[10px] text-muted-foreground font-medium">Spread</span>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-foreground">
              {(activeBook.spread * 100).toFixed(1)}¢
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">
              {activeBook.spreadPercent.toFixed(3)}%
            </span>
          </div>
        </div>

        {/* Bids (buys) */}
        {aggregatedBids.length === 0 ? (
          <div className="shrink-0 px-3 py-2 text-center text-[10px] italic text-muted-foreground/70">
            No bids
          </div>
        ) : (
        <div className="flex-1 overflow-auto min-h-0">
          {aggregatedBids.map((level, i) => (
            <div
              key={`bid-${i}`}
              className="grid grid-cols-3 px-3 py-[3px] text-[11px] font-mono relative hover:bg-secondary/30 transition-colors cursor-pointer"
              onClick={() => onPriceClick?.(level.priceCents)}
            >
              <div
                className="absolute inset-0 bg-success/15 pointer-events-none"
                style={{ width: `${(level.total / maxBidTotal) * 100}%` }}
              />
              <span className="text-success relative z-10">
                {formatOBPrice(level.priceCents, tick)}
              </span>
              <span className="text-right text-foreground/80 relative z-10">
                {formatShares(level.size)}
              </span>
              <span className="text-right text-muted-foreground relative z-10">
                {formatUsdTotal((level.priceCents / 100) * level.size)}
              </span>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  )
}
