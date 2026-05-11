"use client"

import { useEffect, useRef, useState, useMemo, useCallback } from "react"
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type IPriceLine,
  ColorType,
  AreaSeries,
  LineSeries,
  CandlestickSeries,
  BarSeries,
  BaselineSeries,
  HistogramSeries,
  LineType,
  LineStyle,
  TickMarkType,
  type LogicalRange,
  type Time,
} from "lightweight-charts"

function formatTickLocal(time: Time, tickMarkType: TickMarkType, locale: string): string {
  let d: Date
  if (typeof time === "number") {
    d = new Date(time * 1000)
  } else if (typeof time === "string") {
    d = new Date(time)
  } else {
    d = new Date(time.year, time.month - 1, time.day)
  }
  switch (tickMarkType) {
    case TickMarkType.Year:
      return d.toLocaleDateString(locale, { year: "numeric" })
    case TickMarkType.Month:
      return d.toLocaleDateString(locale, { month: "short" })
    case TickMarkType.DayOfMonth:
      return d.toLocaleDateString(locale, { day: "numeric", month: "short" })
    case TickMarkType.Time:
      return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false })
    case TickMarkType.TimeWithSeconds:
      return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
    default:
      return ""
  }
}
/** Linear interpolation between two surrounding data points at targetTime. */
function interpolateValue(data: { time: number; value: number }[], targetTime: number): number | null {
  if (data.length === 0) return null
  if (data.length === 1) return data[0].value

  let left = data[0]
  let right = data[data.length - 1]

  for (const point of data) {
    if (point.time <= targetTime && point.time >= left.time) left = point
    if (point.time >= targetTime && point.time <= right.time) right = point
  }

  if (left.time === right.time) return left.value
  const t = (targetTime - left.time) / (right.time - left.time)
  return left.value + t * (right.value - left.value)
}

import type { Bar } from "oakscriptjs"
import { AnimatePresence, motion } from "framer-motion"
import {
  CandlestickChart,
  LineChart,
  AreaChart as AreaChartIcon,
  BarChart2,
  BarChart3,
  Activity,
  Settings2,
  ChevronDown,
  Check,
  Minus,
  Camera,
  Maximize2,
  Minimize2,
  X,
  Layers,
  Search,
  Eye,
  EyeOff,
} from "lucide-react"
import { TIMEFRAMES, TIMEFRAME_GROUPS } from "@/lib/constants"
type ChartPoint = { time: number; value: number }
type OhlcPoint = { time: number; open: number; high: number; low: number; close: number; volume?: number }
import { useGetChartData } from "@/lib/api/gen/hooks/marketsController/useGetChartData"
import { cn, shortenLabels } from "@/lib/utils"
import { DepthChart } from "./depth-chart"
import type { EventChartResponseDto } from "@/lib/api/gen/models/EventChartResponseDto"
import { DrawingToolbar, useDrawingManager } from "./chart/drawing"
import { TradeBubbles } from "./chart/trade-bubbles"
import {
  STANDARD_INDICATORS,
  getIndicatorsByCategory,
  computeIndicator,
} from "./chart/indicators"
import type { IndicatorConfig } from "./chart/indicators"

function parseOutcomeLabel(label: string): string {
  if (!label) return ""
  const cleaned = label
    .replace(/^Will\s+/i, "")
    .replace(/\?$/, "")
    .replace(/\s*happen\.?$/i, "")
    .trim()
  return cleaned || label
}

/** Build a label → short-label map by stripping shared prefix/suffix across all outcomes */
function buildShortLabels(outcomes: { label: string }[]): Map<string, string> {
  const labels = outcomes.map(o => o.label)
  const shortened = shortenLabels(labels)
  const map = new Map<string, string>()
  labels.forEach((l, i) => map.set(l, shortened[i]))
  return map
}

/* ─── Chart types ─── */

type ChartTypeId =
  | "candle"
  | "hollow_candle"
  | "bar"
  | "line"
  | "step_line"
  | "area"
  | "baseline"
  | "columns"
  | "heikin_ashi"

const CHART_TYPES: { id: ChartTypeId; label: string; icon: typeof CandlestickChart }[] = [
  { id: "bar", label: "Bars", icon: BarChart3 },
  { id: "candle", label: "Candles", icon: CandlestickChart },
  { id: "hollow_candle", label: "Hollow Candles", icon: CandlestickChart },
  { id: "line", label: "Line", icon: LineChart },
  { id: "step_line", label: "Step Line", icon: Activity },
  { id: "area", label: "Area", icon: AreaChartIcon },
  { id: "baseline", label: "Baseline", icon: Minus },
  { id: "columns", label: "Columns", icon: BarChart2 },
  { id: "heikin_ashi", label: "Heikin Ashi", icon: CandlestickChart },
]

/* ─── Prediction-market custom indicators (keep alongside standard TA) ─── */

type PMIndicatorId =
  | "obi"
  | "oi"
  | "spread"
  | "prob_momentum"
  | "convergence"
  | "whale_flow"
  | "cross_market"
  | "calibration"

const PM_INDICATORS: { id: PMIndicatorId; label: string; desc: string }[] = [
  { id: "obi", label: "Order Book Imbalance", desc: "Bid vs ask depth ratio" },
  { id: "oi", label: "Open Interest", desc: "Total outstanding contracts" },
  { id: "spread", label: "Bid-Ask Spread", desc: "Liquidity gauge" },
  { id: "prob_momentum", label: "Prob Momentum", desc: "Rate of probability change" },
  { id: "convergence", label: "Resolution Convergence", desc: "Time decay certainty cone" },
  { id: "whale_flow", label: "Whale Flow", desc: "Large trades (>$10K) direction & timing" },
  { id: "cross_market", label: "Cross-Market Coherence", desc: "Cross-platform price correlation" },
  { id: "calibration", label: "Calibration Score", desc: "Brier-based probability accuracy" },
]

/* ─── Sub-panels for PM indicators ─── */

function SubPanel({ title, height, onClose, children }: { title: string; height: number; onClose: () => void; children: React.ReactNode }) {
  return (
    <div data-panel className="border-t border-border relative shrink-0" style={{ height }}>
      <div className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono uppercase tracking-wider z-10">{title}</div>
      <button onClick={onClose} className="absolute top-1 right-2 w-4 h-4 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors z-10">
        <X className="w-3 h-3" />
      </button>
      <div className="w-full h-full">{children}</div>
    </div>
  )
}

function OBIPanel({ orderBook, onClose }: { orderBook?: { bids: { price: number; size: number }[]; asks: { price: number; size: number }[] }; onClose: () => void }) {
  const { bidDepth, askDepth, ratio, imbalance } = useMemo(() => {
    if (!orderBook?.bids?.length && !orderBook?.asks?.length) return { bidDepth: 0, askDepth: 0, ratio: 0.5, imbalance: 0 }
    const bidDepth = (orderBook?.bids ?? []).reduce((sum, b) => sum + b.size, 0)
    const askDepth = (orderBook?.asks ?? []).reduce((sum, a) => sum + a.size, 0)
    const total = bidDepth + askDepth
    const ratio = total > 0 ? bidDepth / total : 0.5
    return { bidDepth, askDepth, ratio, imbalance: (ratio - 0.5) * 2 }
  }, [orderBook])
  const hasData = orderBook && (orderBook.bids.length > 0 || orderBook.asks.length > 0)

  return (
    <SubPanel title="Order Book Imbalance" height={70} onClose={onClose}>
      {!hasData ? (
        <div className="w-full h-full flex items-center justify-center">
          <span className="text-[10px] font-mono text-muted-foreground">No orderbook data</span>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col justify-center px-3 pt-5 pb-2 gap-1.5">
          <div className="w-full h-4 bg-secondary rounded-xs overflow-hidden flex">
            <div className="h-full bg-success/60 transition-all" style={{ width: `${ratio * 100}%` }} />
            <div className="h-full bg-destructive/60 transition-all" style={{ width: `${(1 - ratio) * 100}%` }} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-success">BID {bidDepth.toLocaleString()}</span>
            <span className={cn("text-[10px] font-mono font-bold", imbalance >= 0 ? "text-success" : "text-destructive")}>
              {imbalance >= 0 ? "+" : ""}{(imbalance * 100).toFixed(1)}%
            </span>
            <span className="text-[9px] font-mono text-destructive">ASK {askDepth.toLocaleString()}</span>
          </div>
        </div>
      )}
    </SubPanel>
  )
}

function OIPanel({ onClose }: { onClose: () => void }) {
  return (
    <SubPanel title="Open Interest" height={70} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5">
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
          <path d="M 0,70 Q 50,65 100,55 T 200,45 T 300,50 T 400,40 T 500,35 T 600,30 T 700,25 T 800,28 T 900,22" fill="none" stroke="#8B5CF6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </SubPanel>
  )
}

function SpreadPanel({ onClose }: { onClose: () => void }) {
  return (
    <SubPanel title="Bid-Ask Spread" height={70} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5">
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
          <path d="M 0,30 Q 30,50 60,35 T 120,45 T 180,25 T 240,40 T 300,30 T 360,55 T 420,35 T 480,40 T 540,30 T 600,45 T 660,35 T 720,50" fill="none" stroke="#06B6D4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </SubPanel>
  )
}

function MomentumPanel({ onClose }: { onClose: () => void }) {
  const bars = useMemo(() => Array.from({ length: 60 }, () => (Math.random() - 0.45) * 20), [])
  const maxBar = Math.max(...bars.map(Math.abs))
  return (
    <SubPanel title="Probability Momentum" height={70} onClose={onClose}>
      <div className="w-full h-full flex items-end px-2 pt-5 pb-1 gap-px">
        {bars.map((v, i) => (
          <div key={i} className={cn("flex-1 min-w-0", v >= 0 ? "bg-success/60" : "bg-destructive/60")} style={{ height: `${(Math.abs(v) / maxBar) * 60}%` }} />
        ))}
      </div>
    </SubPanel>
  )
}

function ConvergencePanel({ onClose }: { onClose: () => void }) {
  return (
    <SubPanel title="Resolution Convergence" height={70} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5">
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          <path d="M 0,10 L 100,40" fill="none" stroke="#D4FF2B" strokeWidth="0.5" strokeDasharray="2,2" vectorEffect="non-scaling-stroke" opacity="0.5" />
          <path d="M 0,90 L 100,60" fill="none" stroke="#D4FF2B" strokeWidth="0.5" strokeDasharray="2,2" vectorEffect="non-scaling-stroke" opacity="0.5" />
          <path d="M 0,50 Q 25,35 50,45 T 100,48" fill="none" stroke="#D4FF2B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute right-2 bottom-2 text-[9px] font-mono text-muted-foreground">T-resolution</div>
      </div>
    </SubPanel>
  )
}

function WhaleFlowPanel({ onClose }: { onClose: () => void }) {
  const trades = useMemo(() =>
    Array.from({ length: 40 }, (_, i) => {
      const isBuy = Math.random() > 0.42
      const size = Math.random() * 80000 + 10000
      return { isBuy, size, x: (i / 39) * 100 }
    }), [])
  const maxSize = Math.max(...trades.map((t) => t.size))
  return (
    <SubPanel title="Whale Flow (>$10K)" height={80} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5 pb-1">
        <div className="absolute left-2 right-2 top-1/2 h-px bg-border" />
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {trades.map((t, i) => {
            const r = 1 + (t.size / maxSize) * 4
            const y = t.isBuy ? 50 - 10 - (t.size / maxSize) * 25 : 50 + 10 + (t.size / maxSize) * 25
            return <circle key={i} cx={t.x} cy={y} r={r} fill={t.isBuy ? "rgba(34,197,94,0.6)" : "rgba(239,68,68,0.6)"} stroke={t.isBuy ? "#22C55E" : "#EF4444"} strokeWidth="0.3" />
          })}
        </svg>
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d={trades.reduce((path, t, i) => {
              const cumFlow = trades.slice(0, i + 1).reduce((sum, tr) => sum + (tr.isBuy ? tr.size : -tr.size), 0)
              const maxFlow = maxSize * 5
              const y = 50 - (cumFlow / maxFlow) * 30
              return path + (i === 0 ? `M ${t.x},${y}` : ` L ${t.x},${y}`)
            }, "")}
            fill="none" stroke="#D4FF2B" strokeWidth="0.8" vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="absolute bottom-1 right-2 flex items-center gap-3">
          <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-success" /><span className="text-[8px] font-mono text-muted-foreground">BUY</span></div>
          <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-destructive" /><span className="text-[8px] font-mono text-muted-foreground">SELL</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-px bg-primary" /><span className="text-[8px] font-mono text-muted-foreground">NET</span></div>
        </div>
      </div>
    </SubPanel>
  )
}

function CrossMarketPanel({ onClose }: { onClose: () => void }) {
  const data = useMemo(() => {
    const points: { x: number; poly: number; kalshi: number; spread: number }[] = []
    let polyPrice = 0.55 + Math.random() * 0.1
    let kalshiPrice = polyPrice + (Math.random() - 0.5) * 0.06
    for (let i = 0; i < 60; i++) {
      polyPrice += (Math.random() - 0.5) * 0.015
      kalshiPrice += (Math.random() - 0.5) * 0.018
      polyPrice = Math.max(0.05, Math.min(0.95, polyPrice))
      kalshiPrice = Math.max(0.05, Math.min(0.95, kalshiPrice))
      kalshiPrice += (polyPrice - kalshiPrice) * 0.08
      points.push({ x: (i / 59) * 100, poly: polyPrice, kalshi: kalshiPrice, spread: Math.abs(polyPrice - kalshiPrice) })
    }
    return points
  }, [])
  const maxSpread = Math.max(...data.map((d) => d.spread))
  const avgSpread = data.reduce((s, d) => s + d.spread, 0) / data.length

  return (
    <SubPanel title="Cross-Market Coherence" height={90} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5 pb-1">
        <svg className="absolute left-2 right-2 top-5 bottom-4" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={data.map((d, i) => `${i === 0 ? "M" : "L"} ${d.x},${100 - d.poly * 100}`).join(" ")} fill="none" stroke="#8B5CF6" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <path d={data.map((d, i) => `${i === 0 ? "M" : "L"} ${d.x},${100 - d.kalshi * 100}`).join(" ")} fill="none" stroke="#F59E0B" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <path
            d={data.map((d, i) => `${i === 0 ? "M" : "L"} ${d.x},${100 - d.poly * 100}`).join(" ") + " " + [...data].reverse().map((d, i) => `${i === 0 ? "L" : "L"} ${d.x},${100 - d.kalshi * 100}`).join(" ") + " Z"}
            fill={avgSpread > 0.03 ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)"}
          />
        </svg>
        <div className="absolute bottom-1 left-2 right-2 h-3 flex items-end gap-px">
          {data.map((d, i) => (
            <div key={i} className="flex-1 min-w-0 rounded-t-xs" style={{ height: `${(d.spread / maxSpread) * 100}%`, backgroundColor: d.spread > 0.04 ? "rgba(239,68,68,0.5)" : d.spread > 0.02 ? "rgba(245,158,11,0.5)" : "rgba(34,197,94,0.5)" }} />
          ))}
        </div>
        <div className="absolute top-1 right-2 flex items-center gap-3 z-10">
          <div className="flex items-center gap-1"><div className="w-3 h-0.5 bg-[#8B5CF6] rounded-full" /><span className="text-[8px] font-mono text-muted-foreground">POLY</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-0.5 bg-[#F59E0B] rounded-full" /><span className="text-[8px] font-mono text-muted-foreground">KALSHI</span></div>
          <span className={cn("text-[8px] font-mono font-bold", avgSpread > 0.03 ? "text-destructive" : "text-success")}>Δ{(avgSpread * 100).toFixed(1)}%</span>
        </div>
      </div>
    </SubPanel>
  )
}

function CalibrationPanel({ onClose }: { onClose: () => void }) {
  const bins = useMemo(() => {
    const binData: { predicted: number; actual: number; count: number }[] = []
    for (let p = 0.05; p <= 0.95; p += 0.1) {
      const noise = (Math.random() - 0.5) * 0.08
      const bias = p > 0.5 ? (p - 0.5) * 0.12 : (0.5 - p) * -0.12
      const actual = Math.max(0, Math.min(1, p + bias + noise))
      binData.push({ predicted: p, actual, count: Math.floor(Math.random() * 200) + 50 })
    }
    return binData
  }, [])
  const brierScore = useMemo(() => {
    const totalCount = bins.reduce((s, b) => s + b.count, 0)
    return bins.reduce((s, b) => s + b.count * (b.predicted - b.actual) ** 2, 0) / totalCount
  }, [bins])

  return (
    <SubPanel title="Calibration Score" height={90} onClose={onClose}>
      <div className="w-full h-full relative px-2 pt-5 pb-1">
        <svg className="absolute left-2 right-2 top-5 bottom-1" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" y1="100" x2="100" y2="0" stroke="#8C8C8C" strokeWidth="0.5" strokeDasharray="3,3" vectorEffect="non-scaling-stroke" opacity="0.5" />
          <path d={bins.map((b, i) => `${i === 0 ? "M" : "L"} ${(b.predicted / 1) * 100},${100 - (b.actual / 1) * 100}`).join(" ")} fill="none" stroke="#D4FF2B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path
            d={bins.map((b, i) => `${i === 0 ? "M" : "L"} ${(b.predicted / 1) * 100},${100 - (b.actual / 1) * 100}`).join(" ") + " " + [...bins].reverse().map((b) => `L ${(b.predicted / 1) * 100},${100 - (b.predicted / 1) * 100}`).join(" ") + " Z"}
            fill="rgba(212,255,43,0.08)"
          />
          {bins.map((b, i) => {
            const x = (b.predicted / 1) * 100
            const y = 100 - (b.actual / 1) * 100
            const deviation = Math.abs(b.actual - b.predicted)
            return <circle key={i} cx={x} cy={y} r={1.5 + (b.count / 250) * 2} fill={deviation > 0.08 ? "rgba(239,68,68,0.7)" : deviation > 0.04 ? "rgba(245,158,11,0.7)" : "rgba(34,197,94,0.7)"} stroke={deviation > 0.08 ? "#EF4444" : deviation > 0.04 ? "#F59E0B" : "#22C55E"} strokeWidth="0.3" />
          })}
        </svg>
        <div className="absolute top-1 right-2 flex items-center gap-2 z-10">
          <span className="text-[8px] font-mono text-muted-foreground">Brier:</span>
          <span className={cn("text-[9px] font-mono font-bold", brierScore < 0.05 ? "text-success" : brierScore < 0.1 ? "text-[#F59E0B]" : "text-destructive")}>{brierScore.toFixed(3)}</span>
          <span className={cn("text-[8px] font-mono", brierScore < 0.05 ? "text-success" : brierScore < 0.1 ? "text-[#F59E0B]" : "text-destructive")}>
            {brierScore < 0.05 ? "Well Calibrated" : brierScore < 0.1 ? "Fair" : "Miscalibrated"}
          </span>
        </div>
        <div className="absolute bottom-0.5 left-3 text-[7px] font-mono text-muted-foreground/60">Predicted →</div>
        <div className="absolute top-7 left-2 text-[7px] font-mono text-muted-foreground/60 [writing-mode:vertical-lr] rotate-180">Actual →</div>
      </div>
    </SubPanel>
  )
}

/* ─── TA Indicator Sub-Panel (lightweight-charts rendered) ─── */

function TAIndicatorPanel({ indicator, bars, onClose }: { indicator: IndicatorConfig; bars: Bar[]; onClose: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartInstanceRef = useRef<IChartApi | null>(null)

  useEffect(() => {
    if (!containerRef.current || bars.length < 2) return

    const result = computeIndicator(indicator.id, bars)
    if (!result) return

    const chart = createChart(containerRef.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8C8C8C", fontFamily: "'JetBrains Mono', monospace", fontSize: 10 },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      autoSize: true,
      rightPriceScale: { borderColor: "#262626", scaleMargins: { top: 0.1, bottom: 0.1 } },
      timeScale: { visible: false },
      crosshair: { vertLine: { visible: false }, horzLine: { visible: false } },
    })

    const plotKeys = Object.keys(result.plots).sort()
    plotKeys.forEach((key, idx) => {
      const raw = result.plots[key]
      if (!raw?.length) return
      const data = raw.filter((d) => Number.isFinite(d.value))
      if (!data.length) return
      const color = result.plotColors[idx] || "#787B86"

      if (indicator.id === "macd" && idx === 2) {
        const series = chart.addSeries(HistogramSeries, { color })
        series.setData(data.map((d) => ({ time: d.time as never, value: d.value, color: d.value >= 0 ? "#26A69A80" : "#EF535080" })))
      } else {
        const series = chart.addSeries(LineSeries, { color, lineWidth: 2 })
        series.setData(data.map((d) => ({ time: d.time as never, value: d.value })))
      }
    })

    chart.timeScale().fitContent()
    chartInstanceRef.current = chart

    return () => { chart.remove(); chartInstanceRef.current = null }
  }, [indicator, bars])

  return (
    <SubPanel title={indicator.shortLabel} height={100} onClose={onClose}>
      <div ref={containerRef} className="w-full h-full pt-4" />
    </SubPanel>
  )
}

/* ─── Dropdowns ─── */

function ChartTypeDropdown({ active, onChange, open, onToggle }: { active: ChartTypeId; onChange: (id: ChartTypeId) => void; open: boolean; onToggle: () => void }) {
  const activeType = CHART_TYPES.find((t) => t.id === active)!
  const btnRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const handleToggle = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setPos({ top: rect.bottom + 4, left: rect.left })
    }
    onToggle()
  }

  return (
    <div>
      <button
        ref={btnRef}
        onClick={handleToggle}
        className={cn("flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-bold tracking-[0.3px] transition-colors", "bg-secondary border border-border hover:border-border", open && "border-primary/50")}
      >
        <activeType.icon className="w-4 h-4" />
        <span className="hidden xl:inline">{activeType.label}</span>
        <ChevronDown className={cn("w-3 h-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }} className="fixed z-50 w-50 bg-card border border-border rounded-md shadow-2xl shadow-black/60 py-1" style={{ top: pos.top, left: pos.left }}>
            {CHART_TYPES.map((ct) => (
              <button key={ct.id} onClick={() => { onChange(ct.id); onToggle() }} className={cn("w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-secondary/60 transition-colors", ct.id === active ? "text-foreground" : "text-muted-foreground")}>
                <ct.icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{ct.label}</span>
                {ct.id === active && <Check className="w-4 h-4 text-primary" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function IndicatorDropdown({ enabledTA, enabledPM, onToggleTA, onTogglePM, open, onToggleOpen }: {
  enabledTA: Set<string>; enabledPM: Set<PMIndicatorId>
  onToggleTA: (id: string) => void; onTogglePM: (id: PMIndicatorId) => void
  open: boolean; onToggleOpen: () => void
}) {
  const [search, setSearch] = useState("")
  const grouped = useMemo(() => getIndicatorsByCategory(), [])
  const totalCount = enabledTA.size + enabledPM.size

  const filteredStandard = useMemo(() => {
    if (!search) return grouped
    const q = search.toLowerCase()
    const result: Record<string, IndicatorConfig[]> = {}
    for (const [cat, inds] of Object.entries(grouped)) {
      const filtered = inds.filter((ind) => ind.label.toLowerCase().includes(q) || ind.shortLabel.toLowerCase().includes(q))
      if (filtered.length) result[cat] = filtered
    }
    return result
  }, [search, grouped])

  const filteredPM = useMemo(() => {
    if (!search) return PM_INDICATORS
    const q = search.toLowerCase()
    return PM_INDICATORS.filter((ind) => ind.label.toLowerCase().includes(q))
  }, [search])

  const CATEGORY_LABELS: Record<string, string> = {
    overlay: "Overlay",
    oscillator: "Oscillators",
    momentum: "Momentum",
    volume: "Volume",
    trend: "Trend",
    volatility: "Volatility",
  }

  const indicatorBtnRef = useRef<HTMLButtonElement>(null)
  const [indicatorPos, setIndicatorPos] = useState({ top: 0, left: 0 })

  const handleIndicatorToggle = () => {
    if (indicatorBtnRef.current) {
      const rect = indicatorBtnRef.current.getBoundingClientRect()
      setIndicatorPos({ top: rect.bottom + 4, left: rect.left })
    }
    onToggleOpen()
  }

  return (
    <div>
      <button
        ref={indicatorBtnRef}
        onClick={handleIndicatorToggle}
        className={cn("flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-bold tracking-[0.3px] transition-colors", "bg-secondary border border-border hover:border-border", totalCount > 0 && "border-primary/40 text-primary", open && "border-primary/50")}
      >
        <Settings2 className="w-4 h-4" />
        Indicators
        {totalCount > 0 && (
          <span className="ml-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{totalCount}</span>
        )}
        <ChevronDown className={cn("w-3 h-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }} className="fixed z-50 w-80 bg-card border border-border rounded-md shadow-2xl shadow-black/60 max-h-120 flex flex-col" style={{ top: indicatorPos.top, left: indicatorPos.left }}>
            <div className="px-3 pt-2.5 pb-2 border-b border-border">
              <div className="flex items-center gap-2 bg-secondary/60 rounded-md px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search indicators..."
                  className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
                  autoFocus
                />
              </div>
            </div>
            <div className="overflow-y-auto scrollbar-none py-1">
              {Object.entries(filteredStandard).map(([cat, indicators]) => (
                <div key={cat}>
                  <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground border-t border-border first:border-t-0 mt-1 first:mt-0 pt-2">
                    {CATEGORY_LABELS[cat] || cat}
                  </div>
                  {indicators.map((ind) => {
                    const active = enabledTA.has(ind.id)
                    return (
                      <button key={ind.id} onClick={() => onToggleTA(ind.id)} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-secondary/60 transition-colors">
                        <div className={cn("w-4.5 h-4.5 rounded-xs border flex items-center justify-center shrink-0 transition-colors", active ? "bg-primary border-primary" : "border-border bg-transparent")}>
                          {active && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
                        </div>
                        <div className="flex-1 text-left">
                          <div className="flex items-center gap-1.5">
                            <p className={cn("text-sm font-medium", active ? "text-foreground" : "text-muted-foreground")}>{ind.shortLabel}</p>
                            {ind.overlay && <span className="text-[9px] px-1 py-0.5 rounded bg-primary/10 text-primary font-mono">OVL</span>}
                          </div>
                          <p className="text-[11px] text-muted-foreground">{ind.label}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              ))}

              {filteredPM.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground border-t border-border mt-1 pt-2">
                    Prediction Market
                  </div>
                  {filteredPM.map((ind) => {
                    const active = enabledPM.has(ind.id)
                    return (
                      <button key={ind.id} onClick={() => onTogglePM(ind.id)} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-secondary/60 transition-colors">
                        <div className={cn("w-4.5 h-4.5 rounded-xs border flex items-center justify-center shrink-0 transition-colors", active ? "bg-primary border-primary" : "border-border bg-transparent")}>
                          {active && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
                        </div>
                        <div className="flex-1 text-left">
                          <p className={cn("text-sm font-medium", active ? "text-foreground" : "text-muted-foreground")}>{ind.label}</p>
                          <p className="text-[11px] text-muted-foreground">{ind.desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Heikin Ashi ─── */

function toHeikinAshi(ohlc: { time: number; open: number; high: number; low: number; close: number }[]) {
  const ha: typeof ohlc = []
  for (let i = 0; i < ohlc.length; i++) {
    const c = ohlc[i]
    const haClose = (c.open + c.high + c.low + c.close) / 4
    const haOpen = i === 0 ? (c.open + c.close) / 2 : (ha[i - 1].open + ha[i - 1].close) / 2
    ha.push({ time: c.time, open: haOpen, high: Math.max(c.high, haOpen, haClose), low: Math.min(c.low, haOpen, haClose), close: haClose })
  }
  return ha
}

const TIMEFRAME_MS: Record<string, number> = {
  '1m': 60_000,
  '3m': 180_000,
  '5m': 300_000,
  '15m': 900_000,
  '30m': 1_800_000,
  '1H': 3_600_000,
  '4H': 14_400_000,
  '6H': 21_600_000,
  '12H': 43_200_000,
  '24H': 86_400_000,
  '1D': 86_400_000,
}

/* ─── Main component ─── */

export function ProbabilityChart({
  baseProb,
  volatility = 0.03,
  eventChartData,
  marketId,
  orderBook,
  selectedOutcome = "yes",
  limitPriceCents,
  isShortDuration = false,
  initialChartType,
}: {
  baseProb: number
  volatility?: number
  eventChartData?: EventChartResponseDto
  marketId?: string
  orderBook?: { bids: { price: number; size: number }[]; asks: { price: number; size: number }[] }
  selectedOutcome?: "yes" | "no"
  limitPriceCents?: number | null
  isShortDuration?: boolean
  initialChartType?: ChartTypeId
}) {
  const marketContainerRef = useRef<HTMLDivElement>(null)
  const eventContainerRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const eventChartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<SeriesType> | null>(null)
  const seriesByOutcomeRef = useRef<Map<string, ISeriesApi<"Line">>>(new Map())
  const eventSeriesDataRef = useRef<Map<string, { time: number; value: number }[]>>(new Map())
  const eventOriginalDataRef = useRef<Map<string, { time: number; value: number }[]>>(new Map())
  const raf2Ref = useRef<number | null>(null)
  const endpointTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const firstSeriesRef = useRef<ISeriesApi<"Line"> | null>(null)
  const initialProbRef = useRef(baseProb)
  const savedLogicalRangeRef = useRef<LogicalRange | null>(null)

  // Track the forming (intra-bucket) candle for OHLC chart types
  const formingCandleRef = useRef<{
    bucketStart: number
    open: number
    high: number
    low: number
    close: number
    dataLength: number
  } | null>(null)
  const lastHaCandleRef = useRef<{ open: number; close: number } | null>(null)

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [containerEl, setContainerEl] = useState<HTMLElement | null>(null)
  const [chartInstance, setChartInstance] = useState<IChartApi | null>(null)
  const [seriesInstance, setSeriesInstance] = useState<ISeriesApi<SeriesType> | null>(null)
  const [eventHoverData, setEventHoverData] = useState<{
    time: number
    x: number
    y: number
    prices: { label: string; rawLabel: string; value: number; color: string }[]
  } | null>(null)
  const [eventEndpointDots, setEventEndpointDots] = useState<
    { label: string; x: number; y: number; color: string }[]
  >([])
  const [eventAxisLabels, setEventAxisLabels] = useState<{ y: number; text: string }[]>([])

  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]>(isShortDuration ? "1m" : "1H")
  const [timeframeDropdownOpen, setTimeframeDropdownOpen] = useState(false)
  const timeframeBtnRef = useRef<HTMLButtonElement>(null)
  const [timeframePos, setTimeframePos] = useState({ top: 0, left: 0 })

  const { data: chartApiData, isLoading: isChartLoading } = useGetChartData(marketId ?? "", { timeframe }, {
    query: { enabled: !!marketId },
  })

  const isNo = selectedOutcome === "no"

  const realLineData = useMemo<ChartPoint[] | null>(() => {
    if (!chartApiData?.points?.length) return null
    return chartApiData.points.map((p) => ({
      time: new Date(p.timestamp).getTime(),
      value: isNo ? 1 - p.price : p.price,
    }))
  }, [chartApiData, isNo])

  const realOhlcData = useMemo<OhlcPoint[] | null>(() => {
    if (!chartApiData?.points?.length) return null
    return chartApiData.points.map((p) => {
      const open = p.open ?? p.price
      const high = p.high ?? p.price
      const low = p.low ?? p.price
      const close = p.price
      if (isNo) {
        // Invert and swap high/low (YES high becomes NO low)
        return { time: new Date(p.timestamp).getTime(), open: 1 - open, high: 1 - low, low: 1 - high, close: 1 - close, volume: p.volume ?? 0 }
      }
      return { time: new Date(p.timestamp).getTime(), open, high, low, close, volume: p.volume ?? 0 }
    })
  }, [chartApiData, isNo])

  const bars = useMemo<Bar[]>(() => {
    if (!realOhlcData?.length) return []
    return realOhlcData.map((d) => ({
      time: Math.floor(d.time / 1000),
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
      volume: d.volume ?? 0,
    }))
  }, [realOhlcData])

  const [viewMode, setViewMode] = useState<"market" | "event" | "depth">("market")
  const [chartType, setChartType] = useState<ChartTypeId>(initialChartType ?? "area")
  const prevChartTypeRef = useRef(chartType)
  const prevTimeframeRef = useRef("1m")
  const prevMarketIdRef = useRef(marketId)
  const [enabledTA, setEnabledTA] = useState<Set<string>>(new Set())
  const [enabledPM, setEnabledPM] = useState<Set<PMIndicatorId>>(new Set())
  const [indicatorDropdownOpen, setIndicatorDropdownOpen] = useState(false)
  const [chartTypeDropdownOpen, setChartTypeDropdownOpen] = useState(false)
  const [showBubbles, setShowBubbles] = useState(true)

  const hasEventGroup = eventChartData && eventChartData.outcomes.length > 1
  const eventShortLabels = useMemo(
    () => hasEventGroup ? buildShortLabels(eventChartData.outcomes) : new Map<string, string>(),
    [hasEventGroup, eventChartData]
  )

  const { removeAll } = useDrawingManager(chartRef.current, seriesRef.current, containerEl)

  const toggleTA = useCallback((id: string) => {
    setEnabledTA((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const togglePM = useCallback((id: PMIndicatorId) => {
    setEnabledPM((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const closeAllDropdowns = useCallback(() => {
    setIndicatorDropdownOpen(false)
    setChartTypeDropdownOpen(false)
    setTimeframeDropdownOpen(false)
  }, [])

  const priceFormatter = useCallback((price: number) => `${(price * 100).toFixed(1)}%`, [])

  const handleScreenshot = useCallback(async () => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const rect = wrapper.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const out = document.createElement("canvas")
    out.width = rect.width * dpr
    out.height = rect.height * dpr
    const ctx = out.getContext("2d")
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.fillStyle = "#0a0a0a"
    ctx.fillRect(0, 0, rect.width, rect.height)
    wrapper.querySelectorAll("canvas").forEach((c) => {
      const cr = c.getBoundingClientRect()
      try { ctx.drawImage(c, cr.left - rect.left, cr.top - rect.top, cr.width, cr.height) } catch { /* */ }
    })
    wrapper.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
      const pr = panel.getBoundingClientRect()
      ctx.fillStyle = "#0a0a0a"
      ctx.fillRect(pr.left - rect.left, pr.top - rect.top, pr.width, pr.height)
      ctx.strokeStyle = "#262626"
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(pr.left - rect.left, pr.top - rect.top); ctx.lineTo(pr.left - rect.left + pr.width, pr.top - rect.top); ctx.stroke()
    })
    for (const svg of wrapper.querySelectorAll<SVGSVGElement>("[data-panel] svg")) {
      const sr = svg.getBoundingClientRect()
      if (sr.width === 0 || sr.height === 0) continue
      const svgData = new XMLSerializer().serializeToString(svg)
      const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url })
        ctx.drawImage(img, sr.left - rect.left, sr.top - rect.top, sr.width, sr.height)
      } catch { /* */ }
      URL.revokeObjectURL(url)
    }
    const link = document.createElement("a")
    link.download = `vezta-chart-${Date.now()}.png`
    link.href = out.toDataURL("image/png")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const handleFullscreen = useCallback(() => {
    if (!wrapperRef.current) return
    if (document.fullscreenElement) document.exitFullscreen()
    else wrapperRef.current.requestFullscreen()
  }, [])

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", handler)
    return () => document.removeEventListener("fullscreenchange", handler)
  }, [])

  // ─── Overlay TA indicators applied directly on the main chart ───
  const overlayIndicatorIds = useMemo(() => {
    return [...enabledTA].filter((id) => STANDARD_INDICATORS.find((i) => i.id === id)?.overlay)
  }, [enabledTA])

  // ─── Pane TA indicators rendered as sub-panels ───
  const paneIndicators = useMemo(() => {
    return [...enabledTA]
      .map((id) => STANDARD_INDICATORS.find((i) => i.id === id))
      .filter((i): i is IndicatorConfig => !!i && !i.overlay)
  }, [enabledTA])

  // ─── Market chart ───
  useEffect(() => {
    if (!marketContainerRef.current) return
    if (marketId && isChartLoading) return
    initialProbRef.current = isNo ? 1 - baseProb : baseProb

    const chart = createChart(marketContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8C8C8C", fontFamily: "'JetBrains Mono', monospace", fontSize: 11 },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      autoSize: true,
      rightPriceScale: { borderColor: "#262626", scaleMargins: { top: showBubbles ? 0.15 : 0.05, bottom: 0.05 } },
      timeScale: { borderColor: "#262626", timeVisible: true, secondsVisible: false, rightOffset: 0, tickMarkFormatter: formatTickLocal },
      crosshair: { vertLine: { visible: false }, horzLine: { visible: false } },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true },
      localization: {
        locale: 'en-US',
        timeFormatter: (time: number) => {
          const d = new Date(time * 1000)
          return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        },
      },
    })

    const pf = { type: "custom" as const, formatter: priceFormatter }
    const lineData = realLineData ?? []
    const ohlcData = realOhlcData ?? []

    if (chartType === "candle" || chartType === "hollow_candle" || chartType === "heikin_ashi") {
      const isHollow = chartType === "hollow_candle"
      const series = chart.addSeries(CandlestickSeries, {
        upColor: isHollow ? "transparent" : "#22C55E", downColor: "#EF4444",
        borderUpColor: "#22C55E", borderDownColor: "#EF4444",
        wickUpColor: "#22C55E80", wickDownColor: "#EF444480", priceFormat: pf,
      })
      if (chartType === "heikin_ashi") {
        const ha = toHeikinAshi(ohlcData.map((d) => ({ time: Math.floor(d.time / 1000), open: d.open, high: d.high, low: d.low, close: d.close })))
        series.setData(ha.map((d) => ({ time: d.time as never, open: d.open, high: d.high, low: d.low, close: d.close })))
      } else {
        series.setData(ohlcData.map((d) => ({ time: Math.floor(d.time / 1000) as never, open: d.open, high: d.high, low: d.low, close: d.close })))
      }
      seriesRef.current = series
    } else if (chartType === "bar") {
      const series = chart.addSeries(BarSeries, { upColor: "#22C55E", downColor: "#EF4444", priceFormat: pf })
      series.setData(ohlcData.map((d) => ({ time: Math.floor(d.time / 1000) as never, open: d.open, high: d.high, low: d.low, close: d.close })))
      seriesRef.current = series
    } else if (chartType === "line") {
      const series = chart.addSeries(LineSeries, { color: "#D4FF2B", lineWidth: 2, priceFormat: pf })
      series.setData(lineData.map((d) => ({ time: Math.floor(d.time / 1000) as never, value: d.value })))
      seriesRef.current = series
    } else if (chartType === "step_line") {
      const series = chart.addSeries(LineSeries, { color: "#D4FF2B", lineWidth: 2, lineType: LineType.WithSteps, priceFormat: pf })
      series.setData(lineData.map((d) => ({ time: Math.floor(d.time / 1000) as never, value: d.value })))
      seriesRef.current = series
    } else if (chartType === "baseline") {
      const series = chart.addSeries(BaselineSeries, {
        baseValue: { type: "price" as const, price: 0.5 },
        topLineColor: "#22C55E", topFillColor1: "rgba(34,197,94,0.2)", topFillColor2: "rgba(34,197,94,0.0)",
        bottomLineColor: "#EF4444", bottomFillColor1: "rgba(239,68,68,0.0)", bottomFillColor2: "rgba(239,68,68,0.2)",
        lineWidth: 2, priceFormat: pf,
      })
      series.setData(lineData.map((d) => ({ time: Math.floor(d.time / 1000) as never, value: d.value })))
      seriesRef.current = series
    } else if (chartType === "columns") {
      const series = chart.addSeries(HistogramSeries, { priceFormat: pf })
      series.setData(lineData.map((d, i) => ({
        time: Math.floor(d.time / 1000) as never, value: d.value,
        color: i > 0 && d.value >= lineData[i - 1].value ? "rgba(34,197,94,0.6)" : "rgba(239,68,68,0.6)",
      })))
      seriesRef.current = series
    } else {
      const series = chart.addSeries(AreaSeries, {
        topColor: "rgba(212, 255, 43, 0.2)", bottomColor: "rgba(212, 255, 43, 0.0)",
        lineColor: "#D4FF2B", lineWidth: 2, priceFormat: pf,
      })
      series.setData(lineData.map((d) => ({ time: Math.floor(d.time / 1000) as never, value: d.value })))
      seriesRef.current = series
    }

    // Overlay indicators from lightweight-charts-indicators
    if (bars.length > 2) {
      for (const indId of overlayIndicatorIds) {
        const result = computeIndicator(indId, bars)
        if (!result) continue
        const plotKeys = Object.keys(result.plots).sort()
        plotKeys.forEach((key, idx) => {
          const raw = result.plots[key]
          if (!raw?.length) return
          const data = raw.filter((d) => Number.isFinite(d.value))
          if (!data.length) return
          const color = result.plotColors[idx] || "#787B86"
          const s = chart.addSeries(LineSeries, { color, lineWidth: 2, priceFormat: pf })
          s.setData(data.map((d) => ({ time: d.time as never, value: d.value })))
        })
      }
    }

    // Restore viewport when only chart type or overlay changed (not timeframe/market)
    const savedRange = savedLogicalRangeRef.current
    const isViewportPreservingChange =
      prevTimeframeRef.current === timeframe &&
      prevMarketIdRef.current === marketId
    if (savedRange && isViewportPreservingChange) {
      chart.timeScale().setVisibleLogicalRange(savedRange)
    } else {
      // Show latest ~80 candles with comfortable width (users scroll back for more)
      const dataLen = (realOhlcData ?? realLineData ?? []).length
      const visibleBars = Math.min(80, dataLen)
      chart.timeScale().setVisibleLogicalRange({
        from: dataLen - visibleBars - 0.5,
        to: dataLen + 5, // small right margin
      })
    }
    savedLogicalRangeRef.current = null
    prevChartTypeRef.current = chartType
    prevTimeframeRef.current = timeframe
    prevMarketIdRef.current = marketId
    chartRef.current = chart
    setChartInstance(chart)
    setSeriesInstance(seriesRef.current)
    setContainerEl(marketContainerRef.current)

    return () => {
      // Save viewport before destroying so chart type switches preserve position
      try {
        const range = chart.timeScale().getVisibleLogicalRange()
        if (range) savedLogicalRangeRef.current = range
      } catch {
        // chart already removed
      }
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      setChartInstance(null)
      setSeriesInstance(null)
      setContainerEl(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volatility, timeframe, chartType, overlayIndicatorIds, realLineData, realOhlcData, marketId, isChartLoading, bars, isNo, showBubbles])

  // Keep last HA candle in sync so the forming HA candle can compute its open
  useEffect(() => {
    if (chartType !== "heikin_ashi" || !realOhlcData?.length) {
      lastHaCandleRef.current = null
      return
    }
    const ha = toHeikinAshi(
      realOhlcData.map((d) => ({
        time: Math.floor(d.time / 1000),
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      }))
    )
    lastHaCandleRef.current = ha.length > 0
      ? { open: ha[ha.length - 1].open, close: ha[ha.length - 1].close }
      : null
  }, [realOhlcData, chartType])

  // ─── Limit order price line ───
  const limitLineRef = useRef<IPriceLine | null>(null)
  useEffect(() => {
    const series = seriesRef.current
    if (!series) return

    // Remove existing line
    if (limitLineRef.current) {
      series.removePriceLine(limitLineRef.current)
      limitLineRef.current = null
    }

    // Create new line if limit price is set
    if (limitPriceCents != null && limitPriceCents > 0) {
      const priceValue = limitPriceCents / 100
      limitLineRef.current = series.createPriceLine({
        price: priceValue,
        color: "#3B82F6",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: `Limit order target (${limitPriceCents % 1 === 0 ? limitPriceCents.toFixed(0) : limitPriceCents.toFixed(1)}¢)`,
      })
    }
  }, [limitPriceCents])

  // ─── Event chart ───
  useEffect(() => {
    if (!eventContainerRef.current || !eventChartData?.outcomes?.length) return

    seriesByOutcomeRef.current.clear()

    const chart = createChart(eventContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8C8C8C", fontFamily: "'JetBrains Mono', monospace", fontSize: 11 },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      autoSize: true,
      rightPriceScale: { borderVisible: false, ticksVisible: false, autoScale: false, scaleMargins: { top: 0.2, bottom: 0.2 } },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 0, tickMarkFormatter: formatTickLocal },
      crosshair: { vertLine: { visible: false }, horzLine: { visible: false } },
      handleScroll: { mouseWheel: true, pressedMouseMove: false },
      handleScale: {
        mouseWheel: false,
        pinch: false,
        axisPressedMouseMove: { time: true, price: false },
        axisDoubleClickReset: { time: true, price: false },
      },
      localization: {
        locale: 'en-US',
        timeFormatter: (time: number) => {
          const d = new Date(time * 1000)
          return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        },
      },
    })

    // First pass: prepare all series data and find global time bounds
    const allPrepared: { outcome: typeof eventChartData.outcomes[number]; series: ISeriesApi<"Line">; data: { time: number; value: number }[] }[] = []
    let globalMinTime = Infinity
    let globalMaxTime = -Infinity

    eventChartData.outcomes.forEach((outcome) => {
      const series = chart.addSeries(LineSeries, {
        color: outcome.color, lineWidth: 2,
        priceFormat: { type: "custom", formatter: priceFormatter },
        lastValueVisible: false,
        priceLineVisible: false,
      })
      const sorted = outcome.data
        .map((d) => ({ time: Math.floor(new Date(d.date).getTime() / 1000), value: d.probability }))
        .sort((a, b) => a.time - b.time)
      const deduped = sorted.filter((d, i, arr) => i === 0 || d.time !== arr[i - 1].time)
      if (deduped.length > 0) {
        globalMinTime = Math.min(globalMinTime, deduped[0].time)
        globalMaxTime = Math.max(globalMaxTime, deduped[deduped.length - 1].time)
      }
      allPrepared.push({ outcome, series, data: deduped })
    })

    // Second pass: fill start/end points so all lines span the full time range
    allPrepared.forEach(({ outcome, series, data }) => {
      if (data.length === 0) return
      const augmented = [...data]
      if (data[0].time > globalMinTime) {
        const v = interpolateValue(data, globalMinTime)
        if (v != null) augmented.unshift({ time: globalMinTime, value: v })
      }
      if (data[data.length - 1].time < globalMaxTime) {
        const v = interpolateValue(data, globalMaxTime)
        if (v != null) augmented.push({ time: globalMaxTime, value: v })
      }
      series.setData(augmented as never[])
      seriesByOutcomeRef.current.set(outcome.label, series)
      eventSeriesDataRef.current.set(outcome.label, augmented)
      eventOriginalDataRef.current.set(outcome.label, data)
    })

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.point) {
        setEventHoverData(null)
        return
      }
      const prices: { label: string; rawLabel: string; value: number; color: string }[] = []
      eventChartData.outcomes.forEach((outcome) => {
        const data = eventOriginalDataRef.current.get(outcome.label)
        if (!data || data.length === 0) return
        const value = interpolateValue(data, param.time as number)
        if (value != null) {
          prices.push({ label: parseOutcomeLabel(outcome.label), rawLabel: outcome.label, value, color: outcome.color })
        }
      })
      if (prices.length > 0) {
        prices.sort((a, b) => b.value - a.value)
        setEventHoverData({
          time: param.time as number,
          x: param.point.x,
          y: param.point.y,
          prices,
        })
      } else {
        setEventHoverData(null)
      }
    })

    chart.timeScale().fitContent()
    chart.priceScale("right").setVisibleRange({ from: 0, to: 0.6 })

    // Dashed horizontal lines at 0, 15, 30, 45, 60 % (labels rendered as React elements)
    const firstSeries = seriesByOutcomeRef.current.values().next().value
    if (firstSeries) {
      firstSeriesRef.current = firstSeries
      ;[0, 0.15, 0.30, 0.45, 0.60].forEach((v) => {
        firstSeries.createPriceLine({
          price: v,
          color: "rgba(255,255,255,0.10)",
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: false,
        })
      })
    }

    eventChartRef.current = chart

    // Hide native price-scale canvases. lightweight-charts recreates them
    // every frame, so we use !important + continuous rAF + MutationObserver.
    const hidePriceCanvases = () => {
      if (!eventContainerRef.current) return
      const canvases = eventContainerRef.current.querySelectorAll('canvas')
      canvases.forEach((c: HTMLCanvasElement) => {
        if (c.width <= 60 && c.height > 100) {
          c.style.setProperty('display', 'none', 'important')
        }
      })
    }
    hidePriceCanvases()
    // rAF loop for the first 60 frames (1s) to catch recreated canvases
    let frameCount = 0
    const rafHide = () => {
      if (frameCount >= 60) return
      frameCount++
      hidePriceCanvases()
      requestAnimationFrame(rafHide)
    }
    requestAnimationFrame(rafHide)
    const canvasObserver = new MutationObserver(hidePriceCanvases)
    canvasObserver.observe(eventContainerRef.current, { childList: true, subtree: true })

    // Compute endpoint glow-dot positions for each outcome's last data point.
    // Re-run on visible range change (pan/zoom) and on container resize.
    const recomputeEndpoints = () => {
      if (!eventChartData?.outcomes?.length) {
        setEventEndpointDots([])
        setEventAxisLabels([])
        return
      }
      const dots: { label: string; x: number; y: number; color: string }[] = []
      eventChartData.outcomes.forEach((outcome) => {
        const series = seriesByOutcomeRef.current.get(outcome.label)
        if (!series || !outcome.data.length) return
        // Use augmented data so dot sits at the visual end of the line
        // (which is extended flat to globalMaxTime for chart layout consistency)
        const augmented = eventSeriesDataRef.current.get(outcome.label)
        if (!augmented || augmented.length === 0) return
        const last = augmented[augmented.length - 1]
        const x = chart.timeScale().timeToCoordinate(last.time as never)
        const y = series.priceToCoordinate(last.value)
        if (x != null && y != null) {
          dots.push({ label: outcome.label, x, y, color: outcome.color })
        }
      })
      setEventEndpointDots(dots)

      // Compute custom Y-axis label positions (0, 15, 30, 45, 60 %)
      const refSeries = firstSeriesRef.current
      if (refSeries) {
        const labels: { y: number; text: string }[] = []
        ;[0, 0.15, 0.30, 0.45, 0.60].forEach((v) => {
          const y = refSeries.priceToCoordinate(v)
          if (y != null) labels.push({ y, text: `${Math.round(v * 100)}` })
        })
        setEventAxisLabels(labels)
      }
    }

    // Defer first computation by two frames so layout is fully settled after fitContent().
    const rafId = requestAnimationFrame(() => {
      const raf2Id = requestAnimationFrame(() => {
        recomputeEndpoints()
        raf2Ref.current = null
      })
      raf2Ref.current = raf2Id
    })

    // Fallback timer to guarantee dots are computed after chart fully settles
    endpointTimerRef.current = setTimeout(recomputeEndpoints, 100)

    chart.timeScale().subscribeVisibleTimeRangeChange(() => {
      recomputeEndpoints()
      // Hover y/x go stale after pan/zoom; clear so we don't render mispositioned labels.
      setEventHoverData(null)
    })

    // Wheel on price scale — lightweight-charts doesn't expose a price-scale change event.
    // The library's canvas calls stopPropagation on wheel events, so we must listen at
    // the window level with capture to fire before the canvas ever sees the event.
    const onWheel = (e: WheelEvent) => {
      if (!eventContainerRef.current?.contains(e.target as Node)) return
      requestAnimationFrame(() => {
        recomputeEndpoints()
        setEventHoverData(null)
      })
    }
    window.addEventListener('wheel', onWheel, { passive: true, capture: true })

    const ro = new ResizeObserver(recomputeEndpoints)
    if (eventContainerRef.current) ro.observe(eventContainerRef.current)

    return () => {
      cancelAnimationFrame(rafId)
      if (raf2Ref.current != null) cancelAnimationFrame(raf2Ref.current)
      if (endpointTimerRef.current != null) clearTimeout(endpointTimerRef.current)
      window.removeEventListener('wheel', onWheel, { capture: true })
      ro.disconnect()
      canvasObserver.disconnect()
      chart.remove()
      eventChartRef.current = null
      firstSeriesRef.current = null
      seriesByOutcomeRef.current.clear()
      eventSeriesDataRef.current.clear()
      eventOriginalDataRef.current.clear()
      setEventHoverData(null)
      setEventEndpointDots([])
      setEventAxisLabels([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventChartData, priceFormatter])

  // Live tick
  useEffect(() => {
    if (!seriesRef.current || viewMode !== "market") return
    const ohlcTypes: ChartTypeId[] = ["candle", "hollow_candle", "bar", "heikin_ashi"]
    const displayProb = isNo ? 1 - baseProb : baseProb

    // Non-OHLC chart types: existing line/area live tick behavior
    if (!ohlcTypes.includes(chartType)) {
      const now = Math.floor(Date.now() / 1000) as never
      seriesRef.current.update({ time: now, value: displayProb })
      return
    }

    // OHLC forming candle — update in real-time for the current time bucket
    const bucketMs = TIMEFRAME_MS[timeframe] ?? 60_000
    const nowMs = Date.now()
    const bucketStart = Math.floor(nowMs / bucketMs) * bucketMs
    const bucketStartSec = bucketStart / 1000
    const dataLength = realOhlcData?.length ?? 0

    // Start a new forming candle when needed
    if (
      !formingCandleRef.current ||
      formingCandleRef.current.bucketStart !== bucketStartSec ||
      formingCandleRef.current.dataLength !== dataLength
    ) {
      const prevClose =
        realOhlcData && realOhlcData.length > 0
          ? realOhlcData[realOhlcData.length - 1].close
          : displayProb
      formingCandleRef.current = {
        bucketStart: bucketStartSec,
        open: prevClose,
        high: Math.max(prevClose, displayProb),
        low: Math.min(prevClose, displayProb),
        close: displayProb,
        dataLength,
      }
    } else {
      // Update existing forming candle in-place
      const fc = formingCandleRef.current
      fc.high = Math.max(fc.high, displayProb)
      fc.low = Math.min(fc.low, displayProb)
      fc.close = displayProb
    }

    const fc = formingCandleRef.current
    let bar: { time: number; open: number; high: number; low: number; close: number }

    if (chartType === "heikin_ashi" && lastHaCandleRef.current) {
      const haClose = (fc.open + fc.high + fc.low + fc.close) / 4
      const haOpen = (lastHaCandleRef.current.open + lastHaCandleRef.current.close) / 2
      bar = {
        time: fc.bucketStart,
        open: haOpen,
        high: Math.max(fc.high, haOpen, haClose),
        low: Math.min(fc.low, haOpen, haClose),
        close: haClose,
      }
    } else {
      bar = {
        time: fc.bucketStart,
        open: fc.open,
        high: fc.high,
        low: fc.low,
        close: fc.close,
      }
    }

    seriesRef.current.update(bar as never)
  }, [baseProb, chartType, viewMode, isNo, timeframe, realOhlcData])

  return (
    <div ref={wrapperRef} className="flex flex-col h-full w-full min-w-0 bg-background" onClick={closeAllDropdowns}>
      {/* Toolbar */}
      <div className="flex items-center h-10 border-b border-border bg-background shrink-0" onClick={(e) => e.stopPropagation()}>
        <div className="flex-1 min-w-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1 px-3 w-max">
            <div className="flex items-center bg-secondary rounded-md border border-border p-0.5 mr-1.5 shrink-0">
              <button onClick={() => setViewMode("market")} className={cn("px-3 py-1 rounded text-xs font-bold tracking-[0.3px] uppercase transition-all whitespace-nowrap", viewMode === "market" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>Market</button>
              {hasEventGroup && (
                <button onClick={() => setViewMode("event")} className={cn("px-3 py-1 rounded text-xs font-bold tracking-[0.3px] uppercase transition-all flex items-center gap-1 whitespace-nowrap", viewMode === "event" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <Layers className="w-3.5 h-3.5" />Event
                </button>
              )}
              <button onClick={() => setViewMode("depth")} className={cn("px-3 py-1 rounded text-xs font-bold tracking-[0.3px] uppercase transition-all flex items-center gap-1 whitespace-nowrap", viewMode === "depth" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                <BarChart2 className="w-3.5 h-3.5" />Depth
              </button>
            </div>
            {!isShortDuration && (
              <>
                <div className="w-px h-5 bg-border shrink-0" />
                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    ref={timeframeBtnRef}
                    onClick={() => {
                      if (timeframeBtnRef.current) {
                        const rect = timeframeBtnRef.current.getBoundingClientRect()
                        setTimeframePos({ top: rect.bottom + 4, left: rect.left })
                      }
                      setTimeframeDropdownOpen((v) => !v); setChartTypeDropdownOpen(false); setIndicatorDropdownOpen(false)
                    }}
                    className={cn(
                      "flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold tracking-[0.3px] uppercase transition-colors whitespace-nowrap",
                      viewMode !== "depth" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {timeframe}
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  <AnimatePresence>
                    {timeframeDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                        className="fixed z-50 bg-card border border-border rounded-lg shadow-xl p-2 min-w-35"
                        style={{ top: timeframePos.top, left: timeframePos.left }}
                      >
                        {TIMEFRAME_GROUPS.map((group) => (
                          <div key={group.label}>
                            <div className="px-2 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">{group.label}</div>
                            {group.items.map((tf) => (
                              <button
                                key={tf}
                                onClick={() => { setTimeframe(tf); setTimeframeDropdownOpen(false) }}
                                className={cn(
                                  "w-full flex items-center justify-between px-2 py-1.5 rounded text-xs font-medium transition-colors",
                                  tf === timeframe ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                                )}
                              >
                                <span>{tf}</span>
                                {tf === timeframe && <Check className="w-3 h-3 text-primary" />}
                              </button>
                            ))}
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}

            {viewMode === "market" && (
              <>
                <div className="w-px h-5 bg-border shrink-0" />
                <div className="flex items-center gap-1.5 shrink-0">
                  <ChartTypeDropdown
                    active={chartType} onChange={setChartType} open={chartTypeDropdownOpen}
                    onToggle={() => { setChartTypeDropdownOpen((v) => !v); setIndicatorDropdownOpen(false) }}
                  />
                  <IndicatorDropdown
                    enabledTA={enabledTA} enabledPM={enabledPM}
                    onToggleTA={toggleTA} onTogglePM={togglePM}
                    open={indicatorDropdownOpen}
                    onToggleOpen={() => { setIndicatorDropdownOpen((v) => !v); setChartTypeDropdownOpen(false) }}
                  />
                  <button
                    onClick={() => setShowBubbles((v) => !v)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-bold tracking-[0.3px] transition-colors whitespace-nowrap",
                      "bg-secondary border border-border hover:border-border",
                      showBubbles && "border-primary/40 text-primary",
                    )}
                    title={showBubbles ? "Hide trade bubbles" : "Show trade bubbles"}
                  >
                    {showBubbles ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span className="hidden xl:inline">Bubbles</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 px-2 shrink-0">
          <button onClick={handleScreenshot} className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" title="Screenshot">
            <Camera className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleFullscreen} className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Event legend */}
      {viewMode === "event" && hasEventGroup && (
        <div className="flex items-center gap-3 px-3 h-7 border-b border-border bg-background shrink-0 overflow-x-auto scrollbar-none">
          {eventChartData!.outcomes.map((outcome) => {
            const lastPoint = outcome.data[outcome.data.length - 1]
            const shortLabel = eventShortLabels.get(outcome.label) ?? parseOutcomeLabel(outcome.label)
            return (
              <div key={outcome.label} className="flex items-center gap-1.5 shrink-0">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: outcome.color }} />
                <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">{shortLabel.length > 40 ? shortLabel.slice(0, 40) + "…" : shortLabel}</span>
                <span className="text-[10px] font-mono text-foreground">{lastPoint ? (lastPoint.probability * 100).toFixed(0) : 0}%</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Chart area */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden flex flex-row">
        <DrawingToolbar onRemoveAll={removeAll} />

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 relative">
            {/* Market + Event charts always mounted, toggled via visibility for instant tab switching */}
            <div ref={marketContainerRef} className={cn("w-full h-full absolute inset-0 overflow-hidden", viewMode !== "market" && "invisible")} />
            <div ref={eventContainerRef} className={cn("w-full h-full absolute inset-0 overflow-hidden", viewMode !== "event" && "invisible")} />
            {viewMode === "depth" && (
              <div className="h-full relative">
                <DepthChart
                  basePrice={isNo ? 1 - baseProb : baseProb}
                  orderBook={orderBook}
                />
              </div>
            )}
            {/* Trade bubbles overlay */}
            {showBubbles && viewMode === "market" && marketId && containerEl && (
              <TradeBubbles
                chart={chartInstance}
                series={seriesInstance}
                marketId={marketId}
                selectedOutcome={selectedOutcome}
                isShortDuration={isShortDuration}
              />
            )}
            {/* Event chart right-side dim overlay */}
            {viewMode === "event" && eventHoverData && (
              <div
                className="absolute top-0 bottom-0 pointer-events-none z-10"
                style={{
                  left: eventHoverData.x,
                  right: 0,
                  background: "rgba(0, 0, 0, 0.45)",
                }}
              />
            )}
            {/* Custom Y-axis labels at 0%, 15%, 30%, 45%, 60% */}
            {viewMode === "event" && eventAxisLabels.map((l, i) => (
              <div
                key={i}
                className="absolute right-2 pointer-events-none z-20 text-[10px] font-mono text-muted-foreground"
                style={{ top: l.y - 7, lineHeight: "14px" }}
              >
                {l.text}%
              </div>
            ))}
            {/* Event endpoint glow dots — visible when not hovering */}
            {viewMode === "event" && !eventHoverData && eventEndpointDots.map((d, i) => (
              <div
                key={d.label}
                className="absolute pointer-events-none z-20"
                style={{ left: d.x - 5, top: d.y - 5 }}
              >
                {/* Ripple ring */}
                <motion.div
                  className="absolute rounded-full"
                  style={{ width: 10, height: 10, border: `1.5px solid ${d.color}` }}
                  initial={{ opacity: 0.5, scale: 1 }}
                  animate={{ opacity: 0, scale: 3.5 }}
                  transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 0.15, delay: i * 0.2, ease: "easeOut" }}
                />
                {/* Core dot */}
                <div
                  className="absolute rounded-full"
                  style={{
                    width: 10, height: 10,
                    backgroundColor: d.color,
                    boxShadow: `0 0 0 6px ${d.color}33`,
                  }}
                />
              </div>
            ))}
            {/* Event hover dots — visible on all lines at the crosshair position */}
            {viewMode === "event" && eventHoverData && eventHoverData.prices.map((p) => {
              const series = seriesByOutcomeRef.current.get(p.rawLabel)
              const dotY = series?.priceToCoordinate(p.value)
              if (dotY == null) return null
              return (
                <div
                  key={p.rawLabel}
                  className="absolute pointer-events-none z-20"
                  style={{ left: eventHoverData.x - 5, top: dotY - 5 }}
                >
                  {/* Ripple ring */}
                  <motion.div
                    className="absolute rounded-full"
                    style={{
                      width: 10, height: 10,
                      border: `1.5px solid ${p.color}`,
                    }}
                    initial={{ opacity: 0.5, scale: 1 }}
                    animate={{ opacity: 0, scale: 3.5 }}
                    transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 0.15, ease: "easeOut" }}
                  />
                  {/* Core dot */}
                  <div
                    className="absolute rounded-full"
                    style={{
                      width: 10, height: 10,
                      backgroundColor: p.color,
                      boxShadow: `0 0 0 4px ${p.color}44`,
                    }}
                  />
                </div>
              )
            })}
            {/* Event hover tooltip — BTC-chart style: top-center date pill + per-line attached labels */}
            <AnimatePresence>
              {viewMode === "event" && eventHoverData && (() => {
                const containerWidth = eventContainerRef.current?.offsetWidth ?? 400
                const containerHeight = eventContainerRef.current?.offsetHeight ?? 400
                const showLeft = eventHoverData.x > containerWidth * 0.7
                const d = new Date(eventHoverData.time * 1000)
                const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
                const timeStr = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })

                // Compute attached-label y-positions with overlap stacking
                const LABEL_H = 22
                type Entry = { label: string; rawLabel: string; value: number; color: string; y: number }
                const entries: Entry[] = eventHoverData.prices
                  .map((p) => {
                    const series = seriesByOutcomeRef.current.get(p.rawLabel)
                    const rawY = series?.priceToCoordinate(p.value)
                    return { ...p, y: typeof rawY === "number" ? rawY : 0 }
                  })
                  .sort((a, b) => a.y - b.y)
                for (let i = 1; i < entries.length; i++) {
                  if (entries[i].y < entries[i - 1].y + LABEL_H) {
                    entries[i].y = entries[i - 1].y + LABEL_H
                  }
                }
                const maxBottom = containerHeight - LABEL_H / 2
                if (entries.length && entries[entries.length - 1].y > maxBottom) {
                  entries[entries.length - 1].y = maxBottom
                  for (let i = entries.length - 2; i >= 0; i--) {
                    if (entries[i].y > entries[i + 1].y - LABEL_H) {
                      entries[i].y = entries[i + 1].y - LABEL_H
                    }
                  }
                }

                return (
                  <>
                    <motion.div
                      key="event-date-pill"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      transition={{ duration: 0.05 }}
                      className="absolute z-30 pointer-events-none"
                      style={{ left: eventHoverData.x, top: 6, transform: "translateX(-50%)" }}
                    >
                      <div className="text-[10px] font-mono text-muted-foreground bg-background/90 backdrop-blur-sm px-1.5 py-0.5 rounded whitespace-nowrap">
                        {dateStr}, {timeStr}
                      </div>
                    </motion.div>
                    {entries.map((p) => (
                      <motion.div
                        key={p.rawLabel}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        transition={{ duration: 0.05 }}
                        className="absolute z-20 pointer-events-none flex items-center gap-1"
                        style={{
                          left: showLeft ? eventHoverData.x - 8 : eventHoverData.x + 8,
                          top: p.y - LABEL_H / 2,
                          transform: showLeft ? "translateX(-100%)" : undefined,
                        }}
                      >
                        {!showLeft && <div className="w-0.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: p.color }} />}
                        <div className="bg-background/90 backdrop-blur-sm border border-border rounded px-1.5 py-0.5 text-[10px] font-mono whitespace-nowrap">
                          <span className="text-muted-foreground">{p.label}</span>
                          <span className="text-foreground font-semibold ml-1.5">{(p.value * 100).toFixed(1)}%</span>
                        </div>
                        {showLeft && <div className="w-0.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: p.color }} />}
                      </motion.div>
                    ))}
                  </>
                )
              })()}
            </AnimatePresence>
          </div>

          {/* TA indicator sub-panels (non-overlay) */}
          <AnimatePresence>
            {paneIndicators.map((ind) => (
              <motion.div key={ind.id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <TAIndicatorPanel indicator={ind} bars={bars} onClose={() => toggleTA(ind.id)} />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* PM indicator sub-panels */}
          <AnimatePresence>
            {enabledPM.has("obi") && (
              <motion.div key="obi" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <OBIPanel orderBook={orderBook} onClose={() => togglePM("obi")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("oi") && (
              <motion.div key="oi" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <OIPanel onClose={() => togglePM("oi")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("spread") && (
              <motion.div key="spread" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <SpreadPanel onClose={() => togglePM("spread")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("prob_momentum") && (
              <motion.div key="prob_momentum" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <MomentumPanel onClose={() => togglePM("prob_momentum")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("convergence") && (
              <motion.div key="convergence" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <ConvergencePanel onClose={() => togglePM("convergence")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("whale_flow") && (
              <motion.div key="whale_flow" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <WhaleFlowPanel onClose={() => togglePM("whale_flow")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("cross_market") && (
              <motion.div key="cross_market" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <CrossMarketPanel onClose={() => togglePM("cross_market")} />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {enabledPM.has("calibration") && (
              <motion.div key="calibration" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                <CalibrationPanel onClose={() => togglePM("calibration")} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
