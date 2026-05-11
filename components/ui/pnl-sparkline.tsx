"use client"

import { useId, useMemo } from "react"
import { cn } from "@/lib/utils"

interface PnlSparklineProps {
  data: number[]
  width?: number
  height?: number
  positive?: boolean
  className?: string
}

export function PnlSparkline({
  data,
  width = 120,
  height = 24,
  positive = true,
  className
}: PnlSparklineProps) {
  const pathData = useMemo(() => {
    if (!data.length) return ""

    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min || 1

    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * width
      const y = height - ((value - min) / range) * height
      return `${x},${y}`
    }).join(" ")

    return `M ${points.replace(/ /g, " L ")}`
  }, [data, width, height])

  const reactId = useId()
  const gradientId = `sparkline-gradient-${reactId}`
  const color = positive ? "#22C55E" : "#EF4444"
  const fillColor = positive ? "#22C55E20" : "#EF444420"

  if (!data.length) {
    return (
      <div 
        className={cn("flex items-center justify-center", className)}
        style={{ width, height }}
      >
        <div className="w-full h-px bg-border" />
      </div>
    )
  }

  return (
    <svg 
      width={width} 
      height={height} 
      className={cn("overflow-visible", className)}
      viewBox={`0 0 ${width} ${height}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={fillColor} />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
      </defs>
      
      {/* Fill area */}
      <path
        d={`${pathData} L ${width},${height} L 0,${height} Z`}
        fill={`url(#${gradientId})`}
      />
      
      {/* Stroke line */}
      <path
        d={pathData}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Simple seeded pseudo-random number generator for deterministic sparkline data
function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }
}

// Utility function to generate mock sparkline data (deterministic via seed)
export function generateSparklineData(
  length: number = 12,
  trend: 'up' | 'down' | 'volatile' = 'volatile',
  baseValue: number = 50,
  seed: number = 42
): number[] {
  const random = seededRandom(seed)
  const data: number[] = []
  let currentValue = baseValue

  for (let i = 0; i < length; i++) {
    const randomChange = (random() - 0.5) * 20

    if (trend === 'up') {
      currentValue += Math.abs(randomChange) * 0.3 + random() * 5
    } else if (trend === 'down') {
      currentValue -= Math.abs(randomChange) * 0.3 + random() * 5
    } else {
      currentValue += randomChange
    }

    data.push(Math.max(0, currentValue))
  }

  return data
}