"use client"

import { useMemo } from "react"

export function Sparkline({
  data,
  width = 60,
  height = 24,
  className,
}: {
  data: number[]
  width?: number
  height?: number
  className?: string
}) {
  const pathD = useMemo(() => {
    if (data.length < 2) return ""
    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min || 1

    const points = data.map((v, i) => {
      const x = (i / (data.length - 1)) * width
      const y = height - ((v - min) / range) * (height - 2) - 1
      return `${x},${y}`
    })

    return `M${points.join("L")}`
  }, [data, width, height])

  const areaD = useMemo(() => {
    if (data.length < 2) return ""
    return `${pathD}L${width},${height}L0,${height}Z`
  }, [pathD, width, height])

  const isUp = data.length >= 2 && data[data.length - 1] >= data[0]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={`sparkline-grad-${isUp ? "up" : "down"}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isUp ? "#22c05c" : "#EF4444"} stopOpacity={0.3} />
          <stop offset="100%" stopColor={isUp ? "#22c05c" : "#EF4444"} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path
        d={areaD}
        fill={`url(#sparkline-grad-${isUp ? "up" : "down"})`}
        style={{ transition: "d 500ms ease-out" }}
      />
      <path
        d={pathD}
        fill="none"
        stroke={isUp ? "#22c05c" : "#EF4444"}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: "d 500ms ease-out" }}
      />
    </svg>
  )
}
