"use client"

import { useEffect, useRef, useState, useMemo } from "react"
import { useAtomValue } from "jotai"
import { cryptoPriceAtomFamily, wsStatusAtom } from "@/lib/ws/atoms"
import { useCryptoPriceSubscription } from "@/lib/ws/provider"
import { useGetCryptoChart } from "@/lib/api/gen/hooks/marketsController/useGetCryptoChart"
import { useGetMarkets } from "@/lib/api/gen/hooks/marketsController/useGetMarkets"
import { formatUsd } from "@/lib/utils"

// ── Helpers ──────────────────────────────────────────────────────────

function randNormal(): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

interface PricePoint {
  time: number // ms since epoch
  price: number
}

/**
 * Smooth interpolation between historical points.
 * Inserts intermediate points with simple linear interpolation (no noise).
 * The Catmull-Rom spline renderer handles the smoothing.
 */
function interpolateHistory(raw: PricePoint[]): PricePoint[] {
  if (raw.length < 2) return raw
  const INTERP_INTERVAL = 300 // one point every 300ms

  const result: PricePoint[] = [raw[0]]

  for (let i = 0; i < raw.length - 1; i++) {
    const a = raw[i]
    const b = raw[i + 1]
    const dt = b.time - a.time

    if (dt <= INTERP_INTERVAL * 1.5) {
      result.push(b)
      continue
    }

    // Fill gap with linearly interpolated points — spline will curve them
    const steps = Math.min(Math.floor(dt / INTERP_INTERVAL), 20)
    for (let s = 1; s < steps; s++) {
      const t = s / steps
      result.push({
        time: a.time + dt * t,
        price: a.price + (b.price - a.price) * t,
      })
    }
    result.push(b)
  }

  return result
}

// ── Canvas Chart constants ───────────────────────────────────────────

const CHART_BG = "#0a0a0a"
const LINE_COLOR = "#F7931A"
const GRID_COLOR = "#1a1a1a"
const AXIS_COLOR = "#8C8C8C"
const TARGET_COLOR = "#FFD700"
const FONT = "11px 'JetBrains Mono', monospace"

/** Draw a smooth Catmull-Rom spline through screen-space points */
function drawSmooth(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
) {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)

  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y)
    ctx.stroke()
    return
  }

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]

    const tension = 6
    const cp1x = p1.x + (p2.x - p0.x) / tension
    const cp1y = p1.y + (p2.y - p0.y) / tension
    const cp2x = p2.x - (p3.x - p1.x) / tension
    const cp2y = p2.y - (p3.y - p1.y) / tension

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y)
  }
  ctx.stroke()
}

/** Draw filled area under a smooth Catmull-Rom spline */
function drawSmoothFill(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  bottomY: number,
) {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0].x, bottomY)
  ctx.lineTo(pts[0].x, pts[0].y)

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]

    const tension = 6
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / tension, p1.y + (p2.y - p0.y) / tension,
      p2.x - (p3.x - p1.x) / tension, p2.y - (p3.y - p1.y) / tension,
      p2.x, p2.y,
    )
  }
  ctx.lineTo(pts[pts.length - 1].x, bottomY)
  ctx.closePath()
  ctx.fill()
}

function formatPrice(v: number): string {
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatAxisTime(ms: number): string {
  const d = new Date(ms)
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true })
}

// ── Timeframe options ────────────────────────────────────────────────
const TIMEFRAMES = [
  { label: "1m", minutes: 1 },
  { label: "5m", minutes: 5 },
  { label: "15m", minutes: 15 },
  { label: "30m", minutes: 30 },
  { label: "1h", minutes: 60 },
  { label: "2h", minutes: 120 },
]

// ── Component ────────────────────────────────────────────────────────

export default function BtcDebugPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<number>(0)
  const bufferRef = useRef<PricePoint[]>([])
  // Animated trade entries flowing bottom → top on the left side
  const tradeEntriesRef = useRef<{ y: number; amount: number; up: boolean }[]>([])
  const lastTradeSpawnRef = useRef(0)
  const prevPriceRef = useRef(0)

  const stateRef = useRef({
    realPrice: 0,
    displayPrice: 0,
    velocity: 0,          // momentum for smooth movement
    initialized: false,
    lastTickTime: 0,
    canvasW: 0,
    canvasH: 0,
    dpr: 1,
  })

  const [currentPrice, setCurrentPrice] = useState<number | null>(null)
  const [minutes, setMinutes] = useState(5)

  // WS
  const wsStatus = useAtomValue(wsStatusAtom)
  useCryptoPriceSubscription("BTCUSDT")
  const livePrice = useAtomValue(cryptoPriceAtomFamily("BTCUSDT"))

  // REST — clamp minutes to minimum 1 for the API (which requires min 1)
  const apiMinutes = Math.max(minutes, 1)
  const { data: chartData, isLoading, isError } = useGetCryptoChart(
    { symbol: "BTCUSDT", minutes: apiMinutes },
    { query: { refetchInterval: 5_000 } },
  )

  // Target price from active market
  const { data: marketsData } = useGetMarkets(
    { durationType: "SHORT_5M" as any, limit: 10 },
    { query: { refetchInterval: 30_000 } },
  )
  const currentMarket = useMemo(() => {
    if (!marketsData?.markets) return null
    const now = Date.now()
    return marketsData.markets
      .filter((m: any) => m.underlyingAsset === "BTC" && new Date(m.endDate).getTime() > now)
      .sort((a: any, b: any) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())[0] as any ?? null
  }, [marketsData])
  const targetPrice = currentMarket?.targetPrice ? Number(currentMarket.targetPrice) : null

  // ── Seed buffer from historical REST data ──
  const seededForMinutes = useRef<number | null>(null)
  useEffect(() => {
    if (!chartData?.points?.length) return

    const pts = chartData.points
    const lastPt = pts[pts.length - 1]

    if (seededForMinutes.current !== minutes) {
      const rawPts = pts.map((p) => ({
        time: new Date(p.timestamp).getTime(),
        price: p.close,
      }))
      bufferRef.current = interpolateHistory(rawPts)
      stateRef.current.displayPrice = lastPt.close
      stateRef.current.realPrice = lastPt.close
      stateRef.current.velocity = 0
      stateRef.current.initialized = true
      stateRef.current.lastTickTime = performance.now()
      seededForMinutes.current = minutes
    } else {
      stateRef.current.realPrice = lastPt.close
    }
  }, [chartData, minutes])

  // ── Update real price from WS ──
  useEffect(() => {
    if (!livePrice) return
    stateRef.current.realPrice = livePrice.price
  }, [livePrice])

  // ── Canvas resize ──
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      stateRef.current.canvasW = rect.width
      stateRef.current.canvasH = rect.height
      stateRef.current.dpr = dpr
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  // ── Animation loop ──
  useEffect(() => {
    // 5 pts/sec
    const TICK_INTERVAL = 200
    // Near-zero noise — just barely prevents a dead-flat line
    const NOISE_FRAC = 0.00000015
    // Smooth glide toward real price
    const CORRECTION = 0.12
    // Very high momentum for silk-smooth arcs
    const MOMENTUM = 0.96
    // Almost all momentum, tiny new impulse
    const NOISE_WEIGHT = 0.04

    const LEFT_MARGIN = 56  // px for trade amount labels
    const RIGHT_MARGIN = 80
    const BOTTOM_MARGIN = 28
    const TOP_MARGIN = 8

    const animate = (now: number) => {
      const s = stateRef.current
      const canvas = canvasRef.current
      if (!canvas || !s.initialized) {
        animRef.current = requestAnimationFrame(animate)
        return
      }

      const ctx = canvas.getContext("2d")!
      const dpr = s.dpr
      const W = s.canvasW
      const H = s.canvasH
      const chartW = W - RIGHT_MARGIN - LEFT_MARGIN
      const chartH = H - BOTTOM_MARGIN - TOP_MARGIN

      // ── Generate new points at fixed interval ──
      const elapsed = now - s.lastTickTime
      if (elapsed >= TICK_INTERVAL) {
        const steps = Math.min(Math.floor(elapsed / TICK_INTERVAL), 3)
        for (let i = 0; i < steps; i++) {
          // Smooth random walk with momentum — noise scales with price level
          const noise = randNormal() * s.displayPrice * NOISE_FRAC
          const correction = (s.realPrice - s.displayPrice) * CORRECTION
          // Blend momentum with new impulse
          s.velocity = s.velocity * MOMENTUM + (noise + correction) * NOISE_WEIGHT
          s.displayPrice += s.velocity

          bufferRef.current.push({ time: Date.now(), price: s.displayPrice })
        }
        s.lastTickTime = now
        setCurrentPrice(s.displayPrice)
      }

      // ── Determine visible window ──
      const nowMs = Date.now()
      const windowMs = minutes * 60 * 1000
      const visibleStart = nowMs - windowMs
      const visibleEnd = nowMs

      // Trim old points
      const buffer = bufferRef.current
      while (buffer.length > 0 && buffer[0].time < visibleStart - 60_000) {
        buffer.shift()
      }

      // Filter visible + downsample for performance
      const visible = buffer.filter((p) => p.time >= visibleStart && p.time <= visibleEnd)
      const maxPts = Math.min(chartW * 1.5, 2000)
      let sampled = visible
      if (visible.length > maxPts) {
        const step = visible.length / maxPts
        sampled = []
        for (let i = 0; i < visible.length; i += step) {
          sampled.push(visible[Math.floor(i)])
        }
        if (sampled[sampled.length - 1] !== visible[visible.length - 1]) {
          sampled.push(visible[visible.length - 1])
        }
      }

      if (sampled.length < 2) {
        animRef.current = requestAnimationFrame(animate)
        return
      }

      // ── Price range (auto-scale) ──
      let minP = Infinity, maxP = -Infinity
      for (const p of sampled) {
        if (p.price < minP) minP = p.price
        if (p.price > maxP) maxP = p.price
      }
      if (targetPrice != null) {
        minP = Math.min(minP, targetPrice)
        maxP = Math.max(maxP, targetPrice)
      }
      const priceRange = maxP - minP || 1
      const pad = priceRange * 0.15
      minP -= pad
      maxP += pad

      const toX = (t: number) => LEFT_MARGIN + ((t - visibleStart) / (visibleEnd - visibleStart)) * chartW
      const toY = (p: number) => TOP_MARGIN + chartH - ((p - minP) / (maxP - minP)) * chartH

      // ── Draw ──
      ctx.save()
      ctx.scale(dpr, dpr)

      // Background
      ctx.fillStyle = CHART_BG
      ctx.fillRect(0, 0, W, H)

      // Horizontal grid + price labels
      ctx.font = FONT
      ctx.textAlign = "right"
      ctx.textBaseline = "middle"
      const priceStep = niceStep((maxP - minP), 6)
      const firstGrid = Math.ceil(minP / priceStep) * priceStep
      for (let p = firstGrid; p <= maxP; p += priceStep) {
        const y = toY(p)

        // Dotted grid line
        ctx.strokeStyle = GRID_COLOR
        ctx.lineWidth = 1
        ctx.setLineDash([2, 3])
        ctx.beginPath()
        ctx.moveTo(LEFT_MARGIN, y)
        ctx.lineTo(LEFT_MARGIN + chartW, y)
        ctx.stroke()
        ctx.setLineDash([])

        // Price label (right side)
        ctx.fillStyle = AXIS_COLOR
        ctx.textAlign = "right"
        ctx.fillText(formatPrice(p), W - 4, y)
      }

      // ── Animated trade entries flowing bottom → top (left side) ──
      const entries = tradeEntriesRef.current
      const chartTop = TOP_MARGIN
      const chartBot = TOP_MARGIN + chartH

      // Spawn new entries at the bottom every ~800ms
      if (now - lastTradeSpawnRef.current > 800) {
        const r = Math.random()
        const amount = r < 0.3 ? 0 : r < 0.7 ? Math.floor(Math.random() * 50) + 1 : Math.floor(Math.random() * 450) + 50
        // Direction based on current price movement
        const up = s.displayPrice >= prevPriceRef.current
        prevPriceRef.current = s.displayPrice
        entries.push({ y: chartBot + 10, amount, up })
        lastTradeSpawnRef.current = now
      }

      // Move entries upward and draw
      const speed = 0.4 // px per frame (~24px/sec at 60fps)
      ctx.font = "bold 10px 'JetBrains Mono', monospace"
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      for (let i = entries.length - 1; i >= 0; i--) {
        entries[i].y -= speed

        if (entries[i].y < chartTop - 10) {
          entries.splice(i, 1)
          continue
        }

        const fadeTop = Math.min(1, (entries[i].y - chartTop) / 30)
        const fadeBot = Math.min(1, (chartBot - entries[i].y) / 30)
        const alpha = Math.max(0, Math.min(fadeTop, fadeBot))

        ctx.globalAlpha = alpha * 0.9
        const e = entries[i]
        ctx.fillStyle = e.up ? "#22C55E" : "#EF4444"
        const arrow = e.up ? "\u25B2" : "\u25BC"
        ctx.fillText(`${arrow} $${e.amount}`, 4, e.y)
      }
      ctx.globalAlpha = 1

      // Vertical grid + time labels
      ctx.textAlign = "center"
      ctx.textBaseline = "top"
      const timeStep = niceTimeStep(windowMs)
      const firstTime = Math.ceil(visibleStart / timeStep) * timeStep
      for (let t = firstTime; t <= visibleEnd; t += timeStep) {
        const x = toX(t)
        if (x < LEFT_MARGIN + 30 || x > LEFT_MARGIN + chartW - 30) continue
        ctx.strokeStyle = GRID_COLOR
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, TOP_MARGIN)
        ctx.lineTo(x, TOP_MARGIN + chartH)
        ctx.stroke()
        ctx.fillStyle = AXIS_COLOR
        ctx.fillText(formatAxisTime(t), x, TOP_MARGIN + chartH + 6)
      }

      // Target price dashed line
      if (targetPrice != null) {
        const ty = toY(targetPrice)
        ctx.save()
        ctx.strokeStyle = TARGET_COLOR
        ctx.lineWidth = 1
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(LEFT_MARGIN, ty)
        ctx.lineTo(LEFT_MARGIN + chartW, ty)
        ctx.stroke()
        ctx.restore()
        // "at least $XX,XXX.XX" label centered on the line
        ctx.fillStyle = TARGET_COLOR
        ctx.font = "11px 'JetBrains Mono', monospace"
        ctx.textAlign = "center"
        ctx.textBaseline = "bottom"
        ctx.fillText(`at least ${formatPrice(targetPrice)}`, LEFT_MARGIN + chartW / 2, ty - 4)
      }

      // ── Price curve ──
      const screenPts = sampled.map((p) => ({ x: toX(p.time), y: toY(p.price) }))

      // Gradient fill under curve
      const gradient = ctx.createLinearGradient(0, toY(maxP), 0, toY(minP))
      gradient.addColorStop(0, "rgba(247, 147, 26, 0.10)")
      gradient.addColorStop(1, "rgba(247, 147, 26, 0.01)")
      ctx.fillStyle = gradient
      drawSmoothFill(ctx, screenPts, TOP_MARGIN + chartH)

      // Line
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = 2
      ctx.lineJoin = "round"
      ctx.lineCap = "round"
      drawSmooth(ctx, screenPts)

      // Current price dot + glow
      const lastScreen = screenPts[screenPts.length - 1]
      ctx.beginPath()
      ctx.arc(lastScreen.x, lastScreen.y, 4, 0, Math.PI * 2)
      ctx.fillStyle = LINE_COLOR
      ctx.fill()
      ctx.beginPath()
      ctx.arc(lastScreen.x, lastScreen.y, 7, 0, Math.PI * 2)
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.4
      ctx.stroke()
      ctx.globalAlpha = 1

      // Percentage diff badge near the dot (like Kalshi's -0.0069%)
      if (targetPrice != null) {
        const diff = ((s.displayPrice - targetPrice) / targetPrice) * 100
        const diffText = `${diff >= 0 ? "+" : ""}${diff.toFixed(4)}%`
        const badgeX = lastScreen.x + 12
        const badgeY = lastScreen.y - 14
        const isNeg = diff < 0
        ctx.font = "bold 10px 'JetBrains Mono', monospace"
        const tw = ctx.measureText(diffText).width + 8
        ctx.fillStyle = isNeg ? "rgba(239,68,68,0.9)" : "rgba(34,197,94,0.9)"
        ctx.beginPath()
        ctx.roundRect(badgeX - 2, badgeY - 8, tw, 16, 3)
        ctx.fill()
        ctx.fillStyle = "#fff"
        ctx.textAlign = "left"
        ctx.textBaseline = "middle"
        ctx.fillText(diffText, badgeX + 2, badgeY)
      }

      // Current price label on right axis
      const priceY = lastScreen.y
      ctx.fillStyle = LINE_COLOR
      ctx.fillRect(LEFT_MARGIN + chartW, priceY - 10, RIGHT_MARGIN, 20)
      ctx.fillStyle = "#000"
      ctx.font = "bold 10px 'JetBrains Mono', monospace"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(formatPrice(s.displayPrice), LEFT_MARGIN + chartW + RIGHT_MARGIN / 2, priceY)

      ctx.restore()
      animRef.current = requestAnimationFrame(animate)
    }

    animRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animRef.current)
  }, [minutes, targetPrice])

  const displayPrice = currentPrice
  const priceDiff = displayPrice != null && targetPrice != null ? displayPrice - targetPrice : null
  const priceDiffPct = priceDiff != null && targetPrice ? ((priceDiff / targetPrice) * 100).toFixed(4) : null

  return (
    <div className="flex flex-col h-full w-full min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#F7931A]/20 flex items-center justify-center">
            <span className="text-lg font-bold text-[#F7931A]">B</span>
          </div>
          <div>
            <h1 className="text-lg font-display font-bold text-foreground">BTC Price</h1>
            <p className="text-xs text-muted-foreground">BTCUSDT Real-time</p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-border overflow-hidden">
          {TIMEFRAMES.map(({ label, minutes: m }) => (
            <button
              key={m}
              onClick={() => {
                seededForMinutes.current = null
                stateRef.current.initialized = false
                setMinutes(m)
              }}
              className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                minutes === m
                  ? "bg-primary text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Price bar */}
      <div className="flex items-center gap-6 px-4 py-2 border-b border-border bg-card/50">
        <div>
          <span className="text-xs text-muted-foreground">Current Price</span>
          <div className="text-2xl font-mono font-bold text-[#F7931A] tabular-nums">
            {displayPrice != null ? formatUsd(displayPrice) : isLoading ? "Loading..." : "No data"}
          </div>
        </div>

        {targetPrice != null && (
          <div>
            <span className="text-xs text-muted-foreground">Price To Beat</span>
            <div className="text-2xl font-mono font-medium text-[#FFD700] tabular-nums">
              {formatUsd(targetPrice)}
            </div>
          </div>
        )}

        {priceDiff != null && (
          <div>
            <span className="text-xs text-muted-foreground">Diff from Target</span>
            <div className={`text-lg font-mono font-bold tabular-nums ${priceDiff >= 0 ? "text-success" : "text-destructive"}`}>
              {priceDiff >= 0 ? "+" : ""}{formatUsd(Math.abs(priceDiff))} ({priceDiffPct}%)
            </div>
          </div>
        )}

        {currentMarket && (
          <div className="ml-auto text-right">
            <span className="text-xs text-muted-foreground">Active 5m Market</span>
            <div className="text-sm font-mono text-foreground">
              Closes: {new Date(currentMarket.endDate).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })}
            </div>
          </div>
        )}
      </div>

      {/* Chart */}
      <div ref={containerRef} className="flex-1 min-h-0 relative">
        {isLoading && !chartData && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-background/80">
            <span className="text-sm text-muted-foreground">Loading chart data...</span>
          </div>
        )}
        {isError && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-background/80">
            <span className="text-sm text-destructive">Failed to load chart data. Is the backend running?</span>
          </div>
        )}
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-4 px-4 py-1.5 border-t border-border bg-card/30 text-[11px] font-mono text-muted-foreground">
        <span>Binance BTCUSDT</span>
        <span className={wsStatus === "connected" ? "text-success" : ""}>
          WS: {wsStatus}
        </span>
        <span>{bufferRef.current.length} pts</span>
        <span className="ml-auto">{new Date().toLocaleTimeString()}</span>
      </div>
    </div>
  )
}

// ── Axis helpers ─────────────────────────────────────────────────────

function niceStep(range: number, ticks: number): number {
  const rough = range / ticks
  const pow = Math.pow(10, Math.floor(Math.log10(rough)))
  const norm = rough / pow
  let nice: number
  if (norm < 1.5) nice = 1
  else if (norm < 3) nice = 2
  else if (norm < 7) nice = 5
  else nice = 10
  return nice * pow
}

function niceTimeStep(windowMs: number): number {
  if (windowMs <= 60_000) return 5_000              // 5s for ≤1min
  if (windowMs <= 5 * 60_000) return 30_000          // 30s for ≤5min
  if (windowMs <= 15 * 60_000) return 60_000         // 1min for ≤15min
  if (windowMs <= 30 * 60_000) return 2 * 60_000     // 2min for ≤30min
  if (windowMs <= 60 * 60_000) return 5 * 60_000     // 5min for ≤1h
  return 10 * 60_000                                  // 10min for ≤2h
}
