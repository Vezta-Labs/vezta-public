"use client"

import { useEffect, useRef, useCallback } from "react"
import {
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
  ColorType,
  AreaSeries,
  LineStyle,
} from "lightweight-charts"

export interface LwPnlChartPoint {
  time: number // unix seconds (UTCTimestamp)
  value: number
}

interface LwPnlChartProps {
  data: LwPnlChartPoint[]
  /** Line/fill color when trend is positive. Default "#22C55E" */
  positiveColor?: string
  /** Line/fill color when trend is negative. Default "#EF4444" */
  negativeColor?: string
  /** Show right price scale. Default true */
  showPriceScale?: boolean
  /** Show time scale. Default true */
  showTimeScale?: boolean
  /** Format price labels. Default formats as $-compact */
  priceFormatter?: (price: number) => string
}

function defaultPriceFormatter(price: number): string {
  // Price-scale ticks can be tiny negative floats (e.g. -1e‑12); with a "-"
  // prefix and integer formatting that becomes misleading "-$0".
  const n =
    Number.isFinite(price) && Math.abs(price) < 1e-6 ? 0 : Number.isFinite(price) ? price : 0
  const abs = Math.abs(n)
  const sign = n < 0 ? "-" : ""
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
  return `${sign}$${abs.toFixed(0)}`
}

export function LwPnlChart({
  data,
  positiveColor = "#22C55E",
  negativeColor = "#EF4444",
  showPriceScale = true,
  showTimeScale = true,
  priceFormatter = defaultPriceFormatter,
}: LwPnlChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<"Area"> | null>(null)

  // Determine color from data trend
  const isPositive =
    data.length >= 2 ? data[data.length - 1].value >= data[0].value : true
  const lineColor = isPositive ? positiveColor : negativeColor

  const createChartInstance = useCallback(() => {
    if (!containerRef.current) return

    // Clean up previous
    if (chartRef.current) {
      chartRef.current.remove()
      chartRef.current = null
      seriesRef.current = null
    }

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#8C8C8C",
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: "#262626", style: LineStyle.Dotted },
      },
      rightPriceScale: {
        visible: showPriceScale,
        borderVisible: false,
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        visible: showTimeScale,
        borderVisible: false,
        timeVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
        rightOffset: 0,
      },
      crosshair: {
        vertLine: {
          color: "rgba(212, 255, 43, 0.25)",
          labelBackgroundColor: "#1A1A1A",
          style: LineStyle.Dotted,
          width: 1,
        },
        horzLine: {
          color: "rgba(212, 255, 43, 0.25)",
          labelBackgroundColor: "#1A1A1A",
          style: LineStyle.Dotted,
          width: 1,
        },
      },
      handleScroll: { mouseWheel: false, pressedMouseMove: false },
      handleScale: { mouseWheel: false, pinch: false, axisPressedMouseMove: false },
    })

    chartRef.current = chart
    return chart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPriceScale, showTimeScale])

  // Create chart once
  useEffect(() => {
    const chart = createChartInstance()
    if (!chart) return

    // ResizeObserver for responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        })
      }
    })
    if (containerRef.current) ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [createChartInstance])

  // Update data and colors when they change
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || data.length === 0) return

    // Remove old series and create new one (color can't be updated on area fill)
    if (seriesRef.current) {
      chart.removeSeries(seriesRef.current)
      seriesRef.current = null
    }

    const series = chart.addSeries(AreaSeries, {
      topColor: `${lineColor}20`,
      bottomColor: `${lineColor}00`,
      lineColor: lineColor,
      lineWidth: 2,
      crosshairMarkerRadius: 2,
      crosshairMarkerBorderWidth: 1,
      crosshairMarkerBackgroundColor: lineColor,
      crosshairMarkerBorderColor: lineColor,
      priceFormat: {
        type: "custom",
        formatter: priceFormatter,
      },
    })

    // Lightweight Charts requires strictly ascending time values (no duplicates).
    // Deduplicate by keeping the last value for each timestamp, then sort.
    const timeMap = new Map<number, number>()
    for (const pt of data) {
      timeMap.set(pt.time, pt.value)
    }
    const dedupedData = Array.from(timeMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([time, value]) => ({
        time: time as UTCTimestamp,
        value,
      }))

    series.setData(dedupedData)

    const lastPt = dedupedData[dedupedData.length - 1]
    createSeriesMarkers(series, [
      {
        time: lastPt.time,
        position: "atPriceMiddle",
        price: lastPt.value,
        color: lineColor,
        shape: "circle",
        size: 0.55,
      },
    ])

    seriesRef.current = series
    chart.timeScale().fitContent()
  }, [data, lineColor, priceFormatter])

  return <div ref={containerRef} className="w-full h-full" />
}
