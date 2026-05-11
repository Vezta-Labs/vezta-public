"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useAtomValue } from "jotai"
import { cryptoPriceAtomFamily } from "@/lib/ws/atoms"
import { useCryptoPriceSubscription } from "@/lib/ws/provider"
import { useGetCryptoChart } from "@/lib/api/gen/hooks/marketsController/useGetCryptoChart"
import { cn, formatUsd } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"

const LINE_COLOR = "#F7931A"
const FILL_TOP = "rgba(247, 147, 26, 0.15)"
const FILL_BOTTOM = "rgba(247, 147, 26, 0.01)"
const GRID_COLOR = "#1a1a1a"
const TARGET_COLOR = "#FFD700"
const CROSSHAIR_COLOR = "#D4FF2B"
const AXIS_COLOR = "#8C8C8C"

const MAX_POINTS = 300
const VISIBLE_SECONDS = 60
const TARGET_FPS = 60
const FRAME_INTERVAL = 1000 / TARGET_FPS
const CRUISE_DURATION = 17000
const VELOCITY_DECAY = 0.92
const EXTRAPOLATION_GAP_LIMIT = 5000

interface PricePoint {
  time: number
  price: number
}

interface TradeBubble {
  id: number
  amount: number
  isBuy: boolean
  y: number
}

interface CryptoPriceChartProps {
  symbol: string
  targetPrice: number | null
  closesAt: string
  className?: string
  compact?: boolean
}

function formatPrice(v: number): string {
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function generateTradeBubble(): { amount: number; isBuy: boolean } | null {
  const r = Math.random()
  if (r < 0.08) return null
  const amount = r < 0.5 ? Math.floor(Math.random() * 30) + 1 : r < 0.85 ? Math.floor(Math.random() * 200) + 30 : Math.floor(Math.random() * 800) + 200
  return { amount, isBuy: Math.random() > 0.45 }
}

function TradeBubbleItem({ bubble, onComplete }: { bubble: TradeBubble; onComplete: () => void }) {
  return (
    <motion.div
      initial={{ x: 0, opacity: 0.85 }}
      animate={{ y: -40, opacity: 0 }}
      transition={{ duration: 1.2, ease: "easeOut" }}
      onAnimationComplete={onComplete}
      className={cn(
        "absolute text-[11px] font-mono font-bold pointer-events-none whitespace-nowrap",
        bubble.isBuy ? "text-success" : "text-destructive"
      )}
      style={{ top: `${bubble.y}%` }}
    >
      + ${bubble.amount}
    </motion.div>
  )
}

export function CryptoPriceChart({ symbol, targetPrice, closesAt, className, compact = false }: CryptoPriceChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const animationRef = useRef<number>(0)
  const lastFrameRef = useRef<number>(0)
  const lastBubbleSpawnRef = useRef(0)

  const priceBufferRef = useRef<PricePoint[]>([])
  const displayPriceRef = useRef<number>(0)
  const targetPriceRef = useRef<number | null>(null)
  const velocityRef = useRef<number>(0)
  const crawlPhaseRef = useRef<number>(0)
  const mouseXRef = useRef<number>(-1)
  const mouseYRef = useRef<number>(-1)
  const hoveredPointRef = useRef<PricePoint | null>(null)
  const hoveredScreenYRef = useRef<number>(0)
  const lastCrawlTimeRef = useRef<number>(0)
  const currentPositionRef = useRef<PricePoint | null>(null)
  const lastLiveUpdateRef = useRef<number>(0)
  const lastPriceUpdateRef = useRef<number>(0)
  const zoomLevelRef = useRef(1.0)
  const mountedAtRef = useRef<number>(Date.now())

  const [bubbles, setBubbles] = useState<TradeBubble[]>([])
  const [currentPrice, setCurrentPrice] = useState<number | null>(null)
  const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(null)
  const [showTooltip, setShowTooltip] = useState(false)
  const [tooltipX, setTooltipX] = useState(0)
  const [tooltipY, setTooltipY] = useState(0)
  const [tooltipData, setTooltipData] = useState<{ time: number; price: number } | null>(null)
  const [showWaitingMessage, setShowWaitingMessage] = useState(false)
  const nextBubbleIdRef = useRef(0)

  // Ask backend for 2 minutes of history even though we only render 60s.
  // The extra minute covers worker restarts / sparse persist windows so the
  // chart can still fill the X-axis if the most recent few seconds are empty.
  const windowMinutes = 2

  useCryptoPriceSubscription(symbol)
  const livePrice = useAtomValue(cryptoPriceAtomFamily(symbol))
  const { data: chartData } = useGetCryptoChart(
    { symbol: symbol as any, minutes: windowMinutes },
    { query: { refetchInterval: 30_000 } },
  )

  targetPriceRef.current = targetPrice

  useEffect(() => {
    if (!chartData?.points?.length) return

    const pts: PricePoint[] = chartData.points.map((p) => ({
      time: new Date(p.timestamp).getTime(),
      price: p.close,
    }))

    const buffer = priceBufferRef.current
    if (buffer.length === 0) {
      // First load — set directly
      priceBufferRef.current = pts.slice(-MAX_POINTS)
    } else {
      // Merge: only append points newer than what we already have
      const lastTime = buffer[buffer.length - 1].time
      const newPts = pts.filter((p) => p.time > lastTime)
      if (newPts.length > 0) {
        buffer.push(...newPts)
        while (buffer.length > MAX_POINTS) buffer.shift()
      }
    }

    if (pts.length > 0) {
      displayPriceRef.current = pts[pts.length - 1].price
      setCurrentPrice(pts[pts.length - 1].price)
    }
  }, [chartData])

  useEffect(() => {
    if (!livePrice) return
    const now = Date.now()
    const buffer = priceBufferRef.current

    // If we got a live price but the historical chart hasn't loaded yet,
    // seed the buffer so the chart starts rendering immediately.
    if (buffer.length === 0) {
      buffer.push({ time: now, price: livePrice.price })
      displayPriceRef.current = livePrice.price
      setCurrentPrice(livePrice.price)
      lastLiveUpdateRef.current = now
      return
    }

    const last = buffer[buffer.length - 1]
    if (now - last.time > 500) {
      buffer.push({ time: now, price: livePrice.price })
      while (buffer.length > MAX_POINTS) {
        buffer.shift()
      }
    }
    lastLiveUpdateRef.current = now
  }, [livePrice])

  // Show "Waiting for price data..." message if no ticks arrive within 2s of mount,
  // OR while the buffer holds fewer than 2 points — too few to draw a line, so the
  // chart would otherwise paint a misleading single-point fragment at the right edge.
  useEffect(() => {
    mountedAtRef.current = Date.now()
    setShowWaitingMessage(false)
    const timer = window.setInterval(() => {
      const buffer = priceBufferRef.current
      if (buffer.length < 2 && Date.now() - mountedAtRef.current > 2000) {
        setShowWaitingMessage(true)
      } else if (buffer.length >= 2) {
        setShowWaitingMessage(false)
      }
    }, 500)
    return () => window.clearInterval(timer)
  }, [symbol])

  const drawChart = useCallback((
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dpr: number,
    currentTime: number,
    crawlPhase: number,
    currentPos: PricePoint | null
  ) => {
    const buffer = priceBufferRef.current
    const target = targetPriceRef.current
    const mouseX = mouseXRef.current
    const mouseY = mouseYRef.current

    if (buffer.length < 2) return

    const LEFT_MARGIN = compact ? 0 : 56
    const RIGHT_MARGIN = compact ? 0 : 92
    const TOP_MARGIN = compact ? 4 : 28
    const BOTTOM_MARGIN = compact ? 0 : 28

    const chartW = width - LEFT_MARGIN - RIGHT_MARGIN
    const chartH = height - TOP_MARGIN - BOTTOM_MARGIN

    const crawlOffset = crawlPhase * VISIBLE_SECONDS * 1000
    const visibleEnd = currentTime
    const fullVisibleStart = visibleEnd - VISIBLE_SECONDS * 1000

    let visible = buffer.filter((p) => p.time >= fullVisibleStart - 15000 && p.time <= visibleEnd)
    if (visible.length < 2) {
      visible = buffer.slice(-2)
    }

    // When the buffer only covers a few seconds (page just opened, sparse history),
    // zoom the X-axis to the available data instead of spreading 1-3 points across
    // the rightmost 3% of a 60-second axis. Falls back to the full 60s window once
    // we have enough data.
    const oldestPointTime = visible.length > 0 ? visible[0].time : fullVisibleStart
    const bufferSpanMs = visibleEnd - oldestPointTime
    const visibleStart =
      bufferSpanMs < VISIBLE_SECONDS * 1000
        ? Math.max(fullVisibleStart, oldestPointTime - 5_000)
        : fullVisibleStart
    const visibleSpanMs = visibleEnd - visibleStart

    let minP = Infinity, maxP = -Infinity
    for (const p of visible) {
      if (p.price < minP) minP = p.price
      if (p.price > maxP) maxP = p.price
    }

    if (currentPos) {
      minP = Math.min(minP, currentPos.price)
      maxP = Math.max(maxP, currentPos.price)
    }
    // Only fold the target line into the Y-range once we have enough real price
    // data (≥10s span). Otherwise a far-away target squashes the live price line
    // to the bottom edge of the panel during the first few seconds after mount.
    if (target != null && bufferSpanMs >= 10_000) {
      minP = Math.min(minP, target)
      maxP = Math.max(maxP, target)
    }

    const pad = ((maxP - minP) || 1) * 0.2 / zoomLevelRef.current
    minP -= pad
    maxP += pad

    const CHART_RIGHT_INSET = 14 // gap between line head and Y-axis labels
    const toX = (time: number) => {
      const t = (time - visibleStart) / visibleSpanMs
      return LEFT_MARGIN + t * (chartW - CHART_RIGHT_INSET)
    }

    const toY = (price: number) => {
      return TOP_MARGIN + chartH - ((price - minP) / (maxP - minP)) * chartH
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    if (!compact) {
      ctx.font = "10px 'JetBrains Mono', monospace"

      const priceStep = (maxP - minP) / 5
      for (let i = 0; i <= 5; i++) {
        const p = minP + priceStep * i
        const y = toY(p)
        ctx.strokeStyle = GRID_COLOR
        ctx.lineWidth = 1
        ctx.setLineDash([2, 3])
        ctx.beginPath()
        ctx.moveTo(LEFT_MARGIN, y)
        ctx.lineTo(LEFT_MARGIN + chartW, y)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = AXIS_COLOR
        ctx.textAlign = "left"
        ctx.textBaseline = "middle"
        ctx.fillText(formatPrice(p), LEFT_MARGIN + chartW + 8, y)
      }

      const timeStep = 10000
      const firstTime = Math.ceil(visibleStart / timeStep) * timeStep
      for (let t = firstTime; t <= visibleEnd; t += timeStep) {
        const x = toX(t)
        if (x < LEFT_MARGIN || x > LEFT_MARGIN + chartW) continue
        ctx.strokeStyle = GRID_COLOR
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, TOP_MARGIN)
        ctx.lineTo(x, TOP_MARGIN + chartH)
        ctx.stroke()
        ctx.fillStyle = AXIS_COLOR
        ctx.textAlign = "center"
        ctx.textBaseline = "top"
        const date = new Date(t)
        ctx.fillText(
          date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }),
          x,
          TOP_MARGIN + chartH + 4
        )
      }
    }

    if (target != null) {
      const ty = toY(target)
      ctx.strokeStyle = TARGET_COLOR
      ctx.lineWidth = 1
      ctx.setLineDash([6, 4])
      ctx.beginPath()
      ctx.moveTo(LEFT_MARGIN, ty)
      ctx.lineTo(LEFT_MARGIN + chartW, ty)
      ctx.stroke()
      ctx.setLineDash([])

      if (!compact) {
        ctx.fillStyle = TARGET_COLOR
        ctx.font = "10px 'JetBrains Mono', monospace"
        ctx.textAlign = "center"
        ctx.textBaseline = "bottom"
        ctx.fillText(`Target: ${formatPrice(target)}`, LEFT_MARGIN + chartW / 2, ty - 4)
      }
    }

    if (!compact) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(LEFT_MARGIN, 0, chartW, height)
      ctx.clip()
    }

    const screenPts = visible.map((p) => ({ x: toX(p.time), y: toY(p.price), point: p }))

    const lastData = screenPts[screenPts.length - 1]
    const lastDataX = lastData.x

    if (screenPts.length >= 2) {
      const gradient = ctx.createLinearGradient(0, TOP_MARGIN, 0, TOP_MARGIN + chartH)
      gradient.addColorStop(0, FILL_TOP)
      gradient.addColorStop(1, FILL_BOTTOM)

      ctx.beginPath()
      ctx.moveTo(screenPts[0].x, TOP_MARGIN + chartH)
      ctx.lineTo(screenPts[0].x, screenPts[0].y)

      for (let i = 0; i < screenPts.length - 1; i++) {
        const p0 = screenPts[Math.max(0, i - 1)]
        const p1 = screenPts[i]
        const p2 = screenPts[i + 1]
        const p3 = screenPts[Math.min(screenPts.length - 1, i + 2)]
        const t = 6
        ctx.bezierCurveTo(
          p1.x + (p2.x - p0.x) / t, p1.y + (p2.y - p0.y) / t,
          p2.x - (p3.x - p1.x) / t, p2.y - (p3.y - p1.y) / t,
          p2.x, p2.y
        )
      }

      if (currentPos && lastDataX < LEFT_MARGIN + chartW) {
        const cpX = toX(currentPos.time)
        const cpY = toY(currentPos.price)
        const lastP = screenPts[screenPts.length - 1]
        const dx = cpX - lastP.x
        const dy = cpY - lastP.y
        const cp1x = lastP.x + dx * 0.4
        const cp1y = lastP.y + dy * 0.4
        const cp2x = lastP.x + dx * 0.6
        const cp2y = lastP.y + dy * 0.6
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cpX, cpY)
        ctx.lineTo(cpX, TOP_MARGIN + chartH)
      } else {
        ctx.lineTo(screenPts[screenPts.length - 1].x, TOP_MARGIN + chartH)
      }

      ctx.closePath()
      ctx.fillStyle = gradient
      ctx.fill()

      ctx.lineWidth = 2
      ctx.lineJoin = "round"
      ctx.lineCap = "round"

      const isHovering = !compact && mouseX >= LEFT_MARGIN && mouseX <= LEFT_MARGIN + chartW - CHART_RIGHT_INSET

      // Helper: draw all bezier line segments + extrapolated segment
      const drawAllSegments = () => {
        ctx.strokeStyle = LINE_COLOR
        for (let i = 0; i < screenPts.length - 1; i++) {
          const p0 = screenPts[Math.max(0, i - 1)]
          const p1 = screenPts[i]
          const p2 = screenPts[i + 1]
          const p3 = screenPts[Math.min(screenPts.length - 1, i + 2)]
          const t = 6
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.bezierCurveTo(
            p1.x + (p2.x - p0.x) / t, p1.y + (p2.y - p0.y) / t,
            p2.x - (p3.x - p1.x) / t, p2.y - (p3.y - p1.y) / t,
            p2.x, p2.y
          )
          ctx.stroke()
        }
        if (currentPos && lastDataX < LEFT_MARGIN + chartW) {
          const cpX = toX(currentPos.time)
          const cpY = toY(currentPos.price)
          const lastP = screenPts[screenPts.length - 1]
          const dx = cpX - lastP.x
          const dy = cpY - lastP.y
          ctx.beginPath()
          ctx.moveTo(lastP.x, lastP.y)
          ctx.bezierCurveTo(lastP.x + dx * 0.4, lastP.y + dy * 0.4, lastP.x + dx * 0.6, lastP.y + dy * 0.6, cpX, cpY)
          ctx.stroke()
        }
      }

      if (isHovering) {
        // Pass 1: draw full line dimmed
        ctx.globalAlpha = 0.3
        drawAllSegments()
        // Pass 2: clip to left of hover, overdraw at full opacity
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, mouseX, height)
        ctx.clip()
        ctx.globalAlpha = 1
        drawAllSegments()
        ctx.restore()
      } else {
        ctx.globalAlpha = 1
        drawAllSegments()
      }
      ctx.globalAlpha = 1

      const dotPos = currentPos && lastDataX < LEFT_MARGIN + chartW
        ? { x: toX(currentPos.time), y: toY(currentPos.price) }
        : lastData

      ctx.beginPath()
      ctx.arc(dotPos.x, dotPos.y, 4, 0, Math.PI * 2)
      ctx.fillStyle = LINE_COLOR
      ctx.fill()

      ctx.beginPath()
      ctx.arc(dotPos.x, dotPos.y, 7, 0, Math.PI * 2)
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.4
      ctx.stroke()
      ctx.globalAlpha = 1

      if (!compact && mouseX >= LEFT_MARGIN && mouseX <= LEFT_MARGIN + chartW - CHART_RIGHT_INSET) {
        // Interpolate price at mouseX by evaluating the same bezier curves used for drawing
        const tNorm = (mouseX - LEFT_MARGIN) / (chartW - CHART_RIGHT_INSET)
        const hoverTime = visibleStart + tNorm * visibleSpanMs

        // Evaluate cubic bezier at parameter t for a single axis
        const cubicBez = (t: number, a: number, b: number, c: number, d: number) => {
          const t2 = t * t, t3 = t2 * t, mt = 1 - t, mt2 = mt * mt, mt3 = mt2 * mt
          return mt3 * a + 3 * mt2 * t * b + 3 * mt * t2 * c + t3 * d
        }

        // Find Y on the bezier curve at mouseX by searching for the t parameter
        let interpPrice: number | null = null
        let interpY: number | null = null

        // Check bezier segments between screen points (same Catmull-Rom as drawing)
        for (let i = 0; i < screenPts.length - 1; i++) {
          const p0 = screenPts[Math.max(0, i - 1)]
          const p1 = screenPts[i]
          const p2 = screenPts[i + 1]
          const p3 = screenPts[Math.min(screenPts.length - 1, i + 2)]
          const tension = 6
          const cp1x = p1.x + (p2.x - p0.x) / tension
          const cp1y = p1.y + (p2.y - p0.y) / tension
          const cp2x = p2.x - (p3.x - p1.x) / tension
          const cp2y = p2.y - (p3.y - p1.y) / tension

          if (mouseX >= p1.x && mouseX <= p2.x) {
            // Binary search for t where bezierX(t) ≈ mouseX
            let lo = 0, hi = 1
            for (let iter = 0; iter < 20; iter++) {
              const mid = (lo + hi) / 2
              const bx = cubicBez(mid, p1.x, cp1x, cp2x, p2.x)
              if (bx < mouseX) lo = mid; else hi = mid
            }
            const tParam = (lo + hi) / 2
            interpY = cubicBez(tParam, p1.y, cp1y, cp2y, p2.y)
            // Reverse the toY transform to get price from screen Y
            interpPrice = maxP - ((interpY - TOP_MARGIN) / chartH) * (maxP - minP)
            break
          }
        }

        // If past last point but before current extrapolated position, use same bezier as drawing
        if (interpPrice === null && currentPos && screenPts.length >= 1) {
          const lastP = screenPts[screenPts.length - 1]
          const cpX = toX(currentPos.time)
          const cpY = toY(currentPos.price)
          if (mouseX >= lastP.x && mouseX <= cpX) {
            const dx = cpX - lastP.x
            const dy = cpY - lastP.y
            const bcp1x = lastP.x + dx * 0.4
            const bcp1y = lastP.y + dy * 0.4
            const bcp2x = lastP.x + dx * 0.6
            const bcp2y = lastP.y + dy * 0.6
            // Binary search for t
            let lo = 0, hi = 1
            for (let iter = 0; iter < 20; iter++) {
              const mid = (lo + hi) / 2
              const bx = cubicBez(mid, lastP.x, bcp1x, bcp2x, cpX)
              if (bx < mouseX) lo = mid; else hi = mid
            }
            const tParam = (lo + hi) / 2
            interpY = cubicBez(tParam, lastP.y, bcp1y, bcp2y, cpY)
            interpPrice = maxP - ((interpY - TOP_MARGIN) / chartH) * (maxP - minP)
          }
        }

        if (interpPrice !== null && interpY !== null) {
          hoveredPointRef.current = { time: hoverTime, price: interpPrice }
          hoveredScreenYRef.current = interpY

          // Vertical crosshair only (no horizontal line — cleaner like Polymarket)
          ctx.strokeStyle = "#ffffff"
          ctx.lineWidth = 1
          ctx.setLineDash([])
          ctx.beginPath()
          ctx.moveTo(mouseX, TOP_MARGIN)
          ctx.lineTo(mouseX, TOP_MARGIN + chartH)
          ctx.stroke()

          // Dot on the line
          ctx.beginPath()
          ctx.arc(mouseX, interpY, 4, 0, Math.PI * 2)
          ctx.fillStyle = "#ffffff"
          ctx.fill()
        } else {
          hoveredPointRef.current = null
        }
      } else {
        hoveredPointRef.current = null
      }
    }

    if (!compact) ctx.restore()

    ctx.restore()
  }, [compact])

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const ctx = canvas.getContext("2d")!
    let dpr = window.devicePixelRatio || 1
    let width = container.clientWidth
    let height = container.clientHeight

    const resize = () => {
      dpr = window.devicePixelRatio || 1
      width = container.clientWidth
      height = container.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      zoomLevelRef.current = Math.min(5.0, Math.max(0.3, zoomLevelRef.current * delta))
    }
    container.addEventListener('wheel', handleWheel, { passive: false })

    let lastBubbleTime = 0

    const animate = (time: number) => {
      const delta = time - lastFrameRef.current
      if (delta >= FRAME_INTERVAL) {
        const now = Date.now()

        if (time - lastCrawlTimeRef.current >= FRAME_INTERVAL) {
          crawlPhaseRef.current = (crawlPhaseRef.current + delta / CRUISE_DURATION) % 1
          lastCrawlTimeRef.current = time
        }

        const visibleStart = now - VISIBLE_SECONDS * 1000

        const buffer = priceBufferRef.current
        while (buffer.length > 0 && buffer[0].time < visibleStart - 60000) {
          buffer.shift()
        }

        if (buffer.length >= 2) {
          const last = buffer[buffer.length - 1]
          const prev = buffer[buffer.length - 2]

          if (last.time !== prev.time) {
            const instantVelocity = (last.price - prev.price) / ((last.time - prev.time) / 1000)
            velocityRef.current = velocityRef.current * VELOCITY_DECAY + instantVelocity * (1 - VELOCITY_DECAY)
          }
        }

        let currentPos: PricePoint | null = null
        if (buffer.length >= 2) {
          const last = buffer[buffer.length - 1]
          const prev = buffer[buffer.length - 2]

          let elapsed = (now - last.time) / 1000
          elapsed = Math.min(elapsed, EXTRAPOLATION_GAP_LIMIT / 1000)

          const extrapolatedPrice = last.price + velocityRef.current * elapsed

          currentPos = {
            time: now,
            price: extrapolatedPrice
          }
          currentPositionRef.current = currentPos
          displayPriceRef.current = extrapolatedPrice

          if (now - lastPriceUpdateRef.current > 100) {
            setCurrentPrice(extrapolatedPrice)
            lastPriceUpdateRef.current = now
          }
        }

        drawChart(ctx, width, height, dpr, now, crawlPhaseRef.current, currentPos)

        if (mouseXRef.current >= 0 && hoveredPointRef.current) {
          setTooltipX(mouseXRef.current)
          setTooltipY(hoveredScreenYRef.current)
          setTooltipData({ time: hoveredPointRef.current.time, price: hoveredPointRef.current.price })
          setShowTooltip(true)
        } else {
          setShowTooltip(false)
        }

        if (!compact && buffer.length >= 2 && now - lastBubbleTime > 300) {
          const bubble = generateTradeBubble()
          if (bubble) {
            const rect = canvas.getBoundingClientRect()
            const yPercent = 30 + Math.random() * 40
            const newBubble: TradeBubble = {
              id: nextBubbleIdRef.current++,
              amount: bubble.amount,
              isBuy: bubble.isBuy,
              y: yPercent,
            }
            setBubbles((prev) => [...prev.slice(-15), newBubble])
            lastBubbleTime = now
          }
        }

        lastFrameRef.current = time
      }

      animationRef.current = requestAnimationFrame(animate)
    }

    animationRef.current = requestAnimationFrame(animate)

    // Restart animation loop when tab becomes visible again
    const handleVisibility = () => {
      if (!document.hidden) {
        lastFrameRef.current = 0
        cancelAnimationFrame(animationRef.current)
        animationRef.current = requestAnimationFrame(animate)
      }
    }
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      cancelAnimationFrame(animationRef.current)
      ro.disconnect()
      container.removeEventListener('wheel', handleWheel)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- livePrice intentionally excluded: updates go through priceBufferRef, not re-mounting the animation loop
  }, [drawChart, compact])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      mouseXRef.current = e.clientX - rect.left
      mouseYRef.current = e.clientY - rect.top
    }

    const handleMouseLeave = () => {
      mouseXRef.current = -1
      mouseYRef.current = -1
    }

    container.addEventListener("mousemove", handleMouseMove)
    container.addEventListener("mouseleave", handleMouseLeave)

    return () => {
      container.removeEventListener("mousemove", handleMouseMove)
      container.removeEventListener("mouseleave", handleMouseLeave)
    }
  }, [])

  const removeBubble = useCallback((id: number) => {
    setBubbles((prev) => prev.filter((b) => b.id !== id))
  }, [])

  const diffBadge = targetPrice != null && currentPrice != null
    ? ((currentPrice - targetPrice) / targetPrice) * 100
    : null

  return (
    <div className={cn("relative w-full", compact ? "h-[80px]" : "h-full", className)}>
      {!compact && currentPrice != null && (
        <div className="absolute top-2 left-4 z-10 flex items-center gap-4">
          <div>
            <span className="text-xs text-muted-foreground">Current Price</span>
            <div className="text-lg font-mono font-bold text-[#F7931A] tabular-nums">
              {formatPrice(currentPrice)}
            </div>
          </div>
          {targetPrice != null && (
            <div>
              <span className="text-xs text-muted-foreground">Price To Beat</span>
              <div className="text-lg font-mono font-medium text-[#FFD700] tabular-nums">
                {formatPrice(targetPrice)}
              </div>
            </div>
          )}
          {diffBadge != null && (
            <div
              className={cn(
                "px-2 py-1 rounded text-xs font-mono font-bold",
                diffBadge >= 0 ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
              )}
            >
              {diffBadge >= 0 ? "+" : ""}
              {diffBadge.toFixed(4)}%
            </div>
          )}
        </div>
      )}

      {compact && currentPrice != null && (
        <div className="absolute top-1 left-2 z-10 flex items-center gap-3">
          <span className="text-xs text-muted-foreground">{symbol.replace("USDT", "")}</span>
          <span className="text-sm font-mono font-bold text-[#F7931A] tabular-nums">
            {formatUsd(currentPrice)}
          </span>
        </div>
      )}

      <div ref={containerRef} className="absolute inset-0">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>

      {showWaitingMessage && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <span className="inline-block h-2 w-2 rounded-full bg-[#F7931A] animate-pulse" />
            Waiting for price data...
          </div>
        </div>
      )}

      {!compact && (
        <div className="absolute left-14 top-16 bottom-8 w-28 pointer-events-none overflow-hidden z-10">
          <AnimatePresence>
            {bubbles.map((bubble) => (
              <TradeBubbleItem
                key={bubble.id}
                bubble={bubble}
                onComplete={() => removeBubble(bubble.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {!compact && (
        <AnimatePresence>
          {showTooltip && tooltipData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.05 }}
              className="absolute z-20 pointer-events-none"
              style={{
                left: tooltipX,
                top: tooltipY - 32,
                transform: "translateX(-50%)",
              }}
            >
              <div className="text-xs font-mono text-muted-foreground whitespace-nowrap bg-background/90 px-1.5 py-0.5 rounded">
                <span className="font-bold text-foreground">{formatPrice(tooltipData.price)}</span>
                {" - "}
                {new Date(tooltipData.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
