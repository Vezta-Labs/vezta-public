"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { useGetMarketActivity } from "@/lib/api/gen/hooks/marketsController/useGetMarketActivity"
import type { ExchangeTradeDto } from "@/lib/api/gen/models/ExchangeTradeDto"
import type { IChartApi, ISeriesApi, Logical, SeriesType } from "lightweight-charts"
import { cn, formatUsd, shortenAddress, timeAgo, formatSide } from "@/lib/utils"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"

// ── Constants ────────────────────────────────────────────────────────

/** Base bubble diameter at scale 1.0 */
const BASE_BUBBLE_SIZE = 44
const MIN_BUBBLE_SIZE = 22
const MAX_BUBBLE_SIZE = 56
/** Base gap between stacked bubbles at scale 1.0 */
const BASE_BUBBLE_GAP = 6
/** Base offset above candle top at scale 1.0 */
const BASE_ABOVE_CANDLE_OFFSET = 10
/** Max bubbles stacked above a single candle */
const MAX_STACK_DEPTH = 6
/** Number of visible bars that maps to scale 1.0 */
const BASELINE_VISIBLE_BARS = 50

// ── Helpers ──────────────────────────────────────────────────────────

function formatCompactAmount(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 100_000) return `$${(amount / 1_000).toFixed(0)}K`
  if (amount >= 10_000) return `$${(amount / 1_000).toFixed(1)}K`
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`
  return `$${Math.round(amount)}`
}

function hashColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 50%, 40%)`
}

function getTradeAgeOpacity(tradeTimestamp: string, latestTimestamp: number): number {
  const tradeTime = Math.floor(new Date(tradeTimestamp).getTime() / 1000)
  const ageSeconds = latestTimestamp - tradeTime
  const ageDays = ageSeconds / 86400

  if (ageDays <= 7) return 1.0
  if (ageDays <= 30) return 0.7
  return 0.5
}

/**
 * Binary search the series data to find the bounding indices for a given timestamp.
 * Returns { lo, hi, frac } where the target time falls between dataPoints[lo] and dataPoints[hi],
 * with frac ∈ [0,1] indicating the interpolation fraction.
 * LWC v5 logicalToCoordinate only accepts integers, so callers must interpolate manually.
 */
function findBoundingIndices(
  dataPoints: readonly { time: number }[],
  targetTime: number,
): { lo: number; hi: number; frac: number } | null {
  if (!dataPoints.length) return null

  const firstTime = dataPoints[0].time as number
  const lastTime = dataPoints[dataPoints.length - 1].time as number

  // Clamp to data range
  if (targetTime <= firstTime) return { lo: 0, hi: 0, frac: 0 }
  if (targetTime >= lastTime) {
    const last = dataPoints.length - 1
    return { lo: last, hi: last, frac: 0 }
  }

  // Binary search for the surrounding data points
  let lo = 0
  let hi = dataPoints.length - 1
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1
    const midTime = dataPoints[mid].time as number
    if (midTime <= targetTime) lo = mid
    else hi = mid
  }

  const loTime = dataPoints[lo].time as number
  const hiTime = dataPoints[hi].time as number
  if (hiTime === loTime) return { lo, hi: lo, frac: 0 }
  const frac = (targetTime - loTime) / (hiTime - loTime)
  return { lo, hi, frac }
}

// ── Types ────────────────────────────────────────────────────────────

interface BubblePosition {
  trade: ExchangeTradeDto
  x: number
  y: number
  stackIndex: number
  size: number
}

// ── Component ────────────────────────────────────────────────────────

export function TradeBubbles({
  chart,
  series,
  marketId,
  selectedOutcome = "yes",
  isShortDuration = false,
}: {
  chart: IChartApi | null
  series: ISeriesApi<SeriesType> | null
  marketId: string
  selectedOutcome?: "yes" | "no"
  isShortDuration?: boolean
}) {
  // ── Fetch trades once (no date filter — accumulate all) ──
  const { data } = useGetMarketActivity(marketId, {
    limit: 100,
    offset: 0,
    type: "large",
  })

  // ── Accumulate fetched trades in a Map (never cleared on scroll) ──
  const [tradesMap, setTradesMap] = useState<Map<string, ExchangeTradeDto>>(new Map())

  useEffect(() => {
    if (!data?.trades?.length) return
    setTradesMap((prev) => {
      let changed = false
      const next = new Map(prev)
      for (const trade of data.trades) {
        if (!next.has(trade.id)) {
          next.set(trade.id, trade)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [data])

  const [bubbles, setBubbles] = useState<BubblePosition[]>([])
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const tooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [profileAddress, setProfileAddress] = useState<string | null>(null)
  const [latestTimestamp, setLatestTimestamp] = useState<number>(0)

  const updatePositions = useCallback(() => {
    if (!chart || !series || !tradesMap.size) {
      setBubbles([])
      return
    }

    const timeScale = chart.timeScale()
    const seriesData = series.data() as readonly { time: number }[]
    if (!seriesData?.length) {
      setBubbles([])
      return
    }

    setLatestTimestamp(seriesData[seriesData.length - 1].time as number)

    const visibleLogicalRange = timeScale.getVisibleLogicalRange()
    if (!visibleLogicalRange) {
      setBubbles([])
      return
    }

    // ── Scale bubble size based on zoom level ──
    const visibleBars = (visibleLogicalRange.to as number) - (visibleLogicalRange.from as number)
    const scale = Math.max(0.4, Math.min(1.4, BASELINE_VISIBLE_BARS / Math.max(visibleBars, 1)))
    const bubbleSize = Math.round(Math.min(MAX_BUBBLE_SIZE, Math.max(MIN_BUBBLE_SIZE, BASE_BUBBLE_SIZE * scale)))
    const bubbleGap = Math.round(BASE_BUBBLE_GAP * scale)
    const aboveOffset = Math.round(BASE_ABOVE_CANDLE_OFFSET * scale)

    // ── Group trades by their parent candle/data-point index ──
    // Each trade snaps to the nearest data point (candle) so that all
    // trades in a candle share the same x and stack upward from its top.
    const candleGroups = new Map<number, ExchangeTradeDto[]>()

    for (const trade of tradesMap.values()) {
      const tradeTime = Math.floor(new Date(trade.timestamp).getTime() / 1000)
      const bounds = findBoundingIndices(seriesData, tradeTime)
      if (!bounds) continue

      // Snap to the nearest data point index
      const snapIndex = bounds.frac < 0.5 ? bounds.lo : bounds.hi

      // Skip if outside visible range
      if (snapIndex < visibleLogicalRange.from - 1 || snapIndex > visibleLogicalRange.to + 1)
        continue

      const group = candleGroups.get(snapIndex)
      if (group) {
        group.push(trade)
      } else {
        candleGroups.set(snapIndex, [trade])
      }
    }

    // ── Position bubbles per candle ──
    const positioned: BubblePosition[] = []

    for (const [dataIndex, trades] of candleGroups) {
      // Get the x pixel coordinate for this candle (centered)
      const x = timeScale.logicalToCoordinate(dataIndex as unknown as Logical)
      if (x === null) continue

      // Get the candle's high price (top of candle) for positioning above it
      const point = seriesData[dataIndex] as Record<string, unknown>
      // Candlestick: use high; Line/Area: use value
      const topPrice = (point.high ?? point.value ?? point.close ?? 0) as number
      const topY = series.priceToCoordinate(topPrice)
      if (topY === null) continue

      // Sort trades by amount descending (largest = closest to candle)
      trades.sort((a, b) => b.amount - a.amount)

      // Stack bubbles upward from just above the candle top
      for (let i = 0; i < Math.min(trades.length, MAX_STACK_DEPTH); i++) {
        const y = topY - aboveOffset - bubbleSize - i * (bubbleSize + bubbleGap)
        positioned.push({ trade: trades[i], x, y, stackIndex: i, size: bubbleSize })
      }
    }

    setBubbles(positioned)
  }, [chart, series, tradesMap])

  useEffect(() => {
    if (!chart) return

    updatePositions()

    let rafId = 0
    const handler = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updatePositions)
    }

    chart.timeScale().subscribeVisibleLogicalRangeChange(handler)
    chart.subscribeCrosshairMove(handler)

    const chartEl = chart.chartElement()
    chartEl?.addEventListener("wheel", handler, { passive: true })
    chartEl?.addEventListener("pointermove", handler)

    return () => {
      cancelAnimationFrame(rafId)
      chartEl?.removeEventListener("wheel", handler)
      chartEl?.removeEventListener("pointermove", handler)
      try {
        chart.timeScale().unsubscribeVisibleLogicalRangeChange(handler)
        chart.unsubscribeCrosshairMove(handler)
      } catch {
        /* chart may be disposed */
      }
    }
  }, [chart, updatePositions])

  const handleMouseEnter = useCallback((id: string) => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current)
      tooltipTimeoutRef.current = null
    }
    setHoveredId(id)
  }, [])

  const handleMouseLeave = useCallback(() => {
    tooltipTimeoutRef.current = setTimeout(() => setHoveredId(null), 100)
  }, [])

  // Forward wheel and mousedown events to the chart canvas so
  // zooming, scrolling, and drag-panning work through bubble overlay
  const forwardToChart = useCallback(
    (e: React.MouseEvent | React.WheelEvent) => {
      const canvas = chart?.chartElement()?.querySelector("canvas")
      if (!canvas) return
      const cloned = new (e.nativeEvent.constructor as typeof MouseEvent)(
        e.nativeEvent.type,
        e.nativeEvent,
      )
      canvas.dispatchEvent(cloned)
    },
    [chart],
  )

  if (!bubbles.length) return null

  return (
  <>
    <div className="absolute inset-0 pointer-events-none overflow-visible z-10">
      {bubbles.map(({ trade, x, y, stackIndex, size }) => {
        const isBuy = trade.type === "buy"
        const isHovered = hoveredId === trade.id

        const traderInitial = (
          trade.traderDisplayName ||
          trade.trader ||
          "?"
        )
          .charAt(0)
          .toUpperCase()
        const bgColor = hashColor(trade.trader || "unknown")
        const ageOpacity = getTradeAgeOpacity(trade.timestamp, latestTimestamp)
        const fillAlpha = 0.15 * ageOpacity

        return (
          <div
            key={trade.id}
            className="absolute pointer-events-auto cursor-pointer"
            style={{
              left: x,
              top: y,
              transform: "translateX(-50%)",
              zIndex: isHovered ? 50 : 20 - stackIndex,
            }}
            onClick={() => setProfileAddress(trade.trader)}
            onMouseEnter={() => handleMouseEnter(trade.id)}
            onMouseLeave={handleMouseLeave}
            onWheel={forwardToChart}
            onMouseDown={forwardToChart}
          >
            {/* Bubble circle — fixed size like Axiom */}
            <div
              className={cn(
                "rounded-full flex items-center justify-center overflow-hidden transition-[transform,box-shadow] duration-150",
                isHovered && "scale-[1.25] shadow-lg",
              )}
              style={{
                width: size,
                height: size,
                border: `${Math.max(1, Math.round(size / 12))}px solid ${isBuy ? `rgba(34,197,94,${ageOpacity})` : `rgba(239,68,68,${ageOpacity})`}`,
                background: isBuy
                  ? `rgba(34,197,94,${fillAlpha})`
                  : `rgba(239,68,68,${fillAlpha})`,
                boxShadow: isHovered
                  ? `0 0 10px ${isBuy ? "rgba(34,197,94,0.5)" : "rgba(239,68,68,0.5)"}`
                  : undefined,
              }}
            >
              {trade.traderAvatar ? (
                <img
                  src={trade.traderAvatar}
                  alt=""
                  className="w-full h-full rounded-full object-cover"
                  loading="lazy"
                  draggable={false}
                />
              ) : (
                <div
                  className="w-full h-full rounded-full flex items-center justify-center"
                  style={{ background: bgColor }}
                >
                  <span
                    className="font-bold text-white/90 font-mono leading-none select-none"
                    style={{ fontSize: Math.max(7, Math.round(size * 0.4)) }}
                  >
                    {traderInitial}
                  </span>
                </div>
              )}
            </div>

            {/* Hover tooltip — always below */}
            {isHovered && (
              <div className="absolute left-1/2 -translate-x-1/2 z-[100] top-full mt-1">
                <div className="bg-[#1a1a1a]/95 backdrop-blur-sm border border-[#333] rounded-lg shadow-2xl shadow-black/70 px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-2 mb-1.5">
                    {trade.traderAvatar ? (
                      <img
                        src={trade.traderAvatar}
                        className="w-4 h-4 rounded-full object-cover shrink-0"
                        alt=""
                      />
                    ) : (
                      <div
                        className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: bgColor }}
                      >
                        <span className="text-[8px] font-bold text-white/90">
                          {traderInitial}
                        </span>
                      </div>
                    )}
                    <span className="text-xs text-white/90 font-medium truncate max-w-[120px]">
                      {trade.traderDisplayName ||
                        shortenAddress(trade.trader)}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold",
                        isBuy ? "text-success" : "text-destructive",
                      )}
                    >
                      {isBuy ? "bought" : "sold"}
                    </span>
                    <span className="text-xs text-white font-bold">
                      {formatUsd(trade.amount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-[#888]">
                    <span className="font-mono">
                      {formatSide(trade.side, isShortDuration).toUpperCase()} @{" "}
                      {(trade.price * 100).toFixed(1)}¢
                    </span>
                    <span className="font-mono">
                      {trade.size.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}{" "}
                      shares
                    </span>
                    <span>{timeAgo(trade.timestamp)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>

    <TraderProfileModal
      open={!!profileAddress}
      onOpenChange={(open) => { if (!open) setProfileAddress(null) }}
      address={profileAddress ?? undefined}
    />
  </>
  )
}
