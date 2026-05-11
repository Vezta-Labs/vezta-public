"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  TickMarkType,
  type IChartApi,
  type ISeriesApi,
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
import { useGetCryptoChart } from "@/lib/api/gen/hooks/marketsController/useGetCryptoChart"
import type { GetCryptoChartQueryParamsSymbolEnumKey } from "@/lib/api/gen/models/GetCryptoChart"
import type { CryptoChartPointDto } from "@/lib/api/gen/models/CryptoChartPointDto"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

type DurationType = "SHORT_5M" | "SHORT_15M"
type CandleTimeframe = "1m" | "5m" | "15m" | "1h"

const TIMEFRAMES: { id: CandleTimeframe; label: string; minutes: number }[] = [
  { id: "1m", label: "1m", minutes: 60 },
  { id: "5m", label: "5m", minutes: 120 },
  { id: "15m", label: "15m", minutes: 360 },
  { id: "1h", label: "1h", minutes: 1440 },
]

function defaultTimeframe(_durationType: DurationType): CandleTimeframe {
  return "15m"
}

function aggregateCandles(
  points: CryptoChartPointDto[],
  intervalMinutes: number,
) {
  const intervalMs = intervalMinutes * 60 * 1000

  const buckets = new Map<number, CryptoChartPointDto[]>()
  for (const p of points) {
    const ts = new Date(p.timestamp).getTime()
    const key = Math.floor(ts / intervalMs) * intervalMs
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(p)
  }

  const sortedKeys = Array.from(buckets.keys()).sort((a, b) => a - b)

  const candleData = sortedKeys.map((key) => {
    const bucket = buckets.get(key)!
    return {
      time: (key / 1000) as Time,
      open: bucket[0].open,
      high: Math.max(...bucket.map((p) => p.high)),
      low: Math.min(...bucket.map((p) => p.low)),
      close: bucket[bucket.length - 1].close,
    }
  })

  const volumeData = sortedKeys.map((key) => {
    const bucket = buckets.get(key)!
    const first = bucket[0]
    const last = bucket[bucket.length - 1]
    const totalRange = bucket.reduce((sum, p) => sum + (p.high - p.low), 0)
    return {
      time: (key / 1000) as Time,
      value: totalRange > 0 ? totalRange : 1,
      color:
        last.close >= first.open
          ? "rgba(34,197,94,0.3)"
          : "rgba(239,68,68,0.3)",
    }
  })

  return { candleData, volumeData }
}

interface CryptoCandlestickChartProps {
  symbol: GetCryptoChartQueryParamsSymbolEnumKey
  durationType: DurationType
  className?: string
}

export function CryptoCandlestickChart({
  symbol,
  durationType,
  className,
}: CryptoCandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null)
  const [timeframe, setTimeframe] = useState<CandleTimeframe>(() =>
    defaultTimeframe(durationType),
  )
  const hasDoneInitialFitRef = useRef(false)

  const tf = TIMEFRAMES.find((t) => t.id === timeframe) ?? TIMEFRAMES[0]

  const { data, isLoading } = useGetCryptoChart(
    { symbol, minutes: tf.minutes },
    {
      query: {
        refetchInterval: 15_000,
        staleTime: 10_000,
      },
    },
  )

  const points = data?.points ?? []

  // Initialize chart
  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#8C8C8C",
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 10,
      },
      grid: {
        vertLines: { color: "#262626" },
        horzLines: { color: "#262626" },
      },
      autoSize: true,
      rightPriceScale: {
        borderColor: "#262626",
        scaleMargins: { top: 0.05, bottom: 0.2 },
      },
      timeScale: {
        borderColor: "#262626",
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: formatTickLocal,
      },
      localization: {
        locale: 'en-US',
        timeFormatter: (time: number) => {
          const d = new Date(time * 1000)
          return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        },
      },
      crosshair: {
        vertLine: { color: "#D4FF2B40", labelBackgroundColor: "#D4FF2B" },
        horzLine: { color: "#D4FF2B40", labelBackgroundColor: "#D4FF2B" },
      },
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#22C55E",
      downColor: "#EF4444",
      borderUpColor: "#22C55E",
      borderDownColor: "#EF4444",
      wickUpColor: "#22C55E80",
      wickDownColor: "#EF444480",
    })

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
    })
    chart.priceScale("volume").applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries

    return () => {
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
    }
  }, [])

  const candleIntervalMinutes: Record<CandleTimeframe, number> = {
    "1m": 1,
    "5m": 5,
    "15m": 15,
    "1h": 60,
  }

  // Update data
  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current || !points.length) return

    const intervalMinutes = candleIntervalMinutes[timeframe]

    const { candleData, volumeData } = aggregateCandles(points, intervalMinutes)

    candleSeriesRef.current.setData(candleData)
    volumeSeriesRef.current.setData(volumeData)

    if (!hasDoneInitialFitRef.current) {
      chartRef.current?.timeScale().fitContent()
      hasDoneInitialFitRef.current = true
    }
  }, [points, timeframe])

  const handleTimeframeChange = useCallback((id: CandleTimeframe) => {
    setTimeframe(id)
    hasDoneInitialFitRef.current = false
  }, [])

  return (
    <div className={cn("flex flex-col h-full w-full min-w-0", className)}>
      {/* Timeframe switcher */}
      <div className="flex items-center gap-1 px-3 h-7 border-b border-border shrink-0">
        {TIMEFRAMES.map((t) => (
          <button
            key={t.id}
            onClick={() => handleTimeframeChange(t.id)}
            className={cn(
              "px-2 py-0.5 text-[10px] font-mono rounded transition-colors",
              timeframe === t.id
                ? "bg-primary text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Chart area */}
      <div className="flex-1 min-h-0 relative">
        {isLoading && points.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <Skeleton className="w-full h-full rounded-none" />
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  )
}
