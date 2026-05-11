"use client"

import type { VariantKind } from "@/lib/share-card/variants"
import { formatUsdCompact } from "@/lib/utils"

interface HeroBarProps {
  value: string
  accentColor?: string
}

export function resolveShareCardNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const n = parseFloat(value)
    if (Number.isFinite(n)) return n
  }
  return null
}

/**
 * Share-card APIs mix fraction (0.14 → 14%) and %-points (14 → 14%).
 * Emit explicit +/- for non-zero values; zero renders as "0.0%" with no sign.
 */
export function formatSignedPercentPoints(raw: unknown): string {
  const n = resolveShareCardNumber(raw)
  if (n == null) return "0.0%"
  if (Math.abs(n) < 1e-10) return "0.0%"
  const pts = Math.abs(n) <= 1 ? n * 100 : n
  if (Math.abs(pts) < 1e-6) return "0.0%"
  const sign = pts > 0 ? "+" : "-"
  return `${sign}${Math.abs(pts).toFixed(1)}%`
}

export function formatHeroValue(kind: VariantKind, raw: unknown): string {
  switch (kind) {
    case "money": {
      const n = resolveShareCardNumber(raw)
      if (n == null) return "$0.00"
      if (Math.abs(n) < 1e-8) return "$0.00"
      const body = formatUsdCompact(Math.abs(n))
      if (n > 0) return `+${body}`
      return `-${body}`
    }
    case "percent": {
      return formatSignedPercentPoints(raw)
    }
    case "winRate": {
      const n = resolveShareCardNumber(raw)
      if (n == null) return "0.0%"
      const frac =
        n >= 0 && n <= 1 ? n : n > 1 && n <= 100 ? n / 100 : Math.min(Math.max(n / 100, 0), 1)
      return `${(frac * 100).toFixed(1)}%`
    }
    case "count": {
      const n = resolveShareCardNumber(raw)
      if (n == null) return "0"
      return Math.round(n).toLocaleString("en-US")
    }
    case "price": {
      const n = resolveShareCardNumber(raw)
      if (n == null) return "0.0¢"
      return `${(n * 100).toFixed(1)}¢`
    }
    case "text":
    default: {
      const s = typeof raw === "string" ? raw : raw == null ? "—" : String(raw)
      return s.length > 32 ? `${s.slice(0, 29)}…` : s
    }
  }
}

/**
 * Colored pill background for the hero value, matching the design spec.
 */
export function HeroBar({ value, accentColor = "#22C55E" }: HeroBarProps) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        background: accentColor,
        padding: "12px 20px",
      }}
    >
      <span
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 80,
          fontWeight: 700,
          color: "#0A0A0A",
          lineHeight: 1,
        }}
      >
        {value}
      </span>
    </span>
  )
}
