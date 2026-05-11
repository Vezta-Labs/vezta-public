"use client"

import { useMemo } from "react"
import type { PnlCardType, VariantKind } from "@/lib/share-card/variants"
import { winRateHexFromSharePayload } from "@/lib/share-card/win-rate-display"
import { formatHeroValue } from "./hero-bar"

interface StatRow {
  label: string
  value: string
  isPositive: boolean | null
  winRateColor?: string
}

interface StatsSectionProps {
  type: PnlCardType
  data: Record<string, unknown>
}

interface StatDef {
  label: string
  dataKey: string
  kind: VariantKind
  colorKey?: "pnl" | "neutral" | "winRate"
}

const STATS_MAP: Record<PnlCardType, readonly StatDef[]> = {
  POSITION: [
    { label: "PnL", dataKey: "pnlPercent", kind: "percent", colorKey: "pnl" },
    { label: "Shares", dataKey: "shares", kind: "count", colorKey: "neutral" },
    { label: "Entry", dataKey: "entryPrice", kind: "price", colorKey: "neutral" },
  ],
  MARKET: [
    { label: "PnL", dataKey: "pnl", kind: "money", colorKey: "pnl" },
    { label: "Return", dataKey: "pnlPercent", kind: "percent", colorKey: "pnl" },
    { label: "Bought", dataKey: "totalSpent", kind: "money", colorKey: "neutral" },
    { label: "Sold", dataKey: "totalReceived", kind: "money", colorKey: "neutral" },
  ],
  TRADER: [
    { label: "PnL", dataKey: "pnlPercent", kind: "percent", colorKey: "pnl" },
    { label: "Win Rate", dataKey: "winRate", kind: "winRate", colorKey: "winRate" },
    { label: "Trades", dataKey: "tradeCount", kind: "count", colorKey: "neutral" },
  ],
  LEADERBOARD: [
    { label: "Rank", dataKey: "rank", kind: "count", colorKey: "neutral" },
    { label: "PnL", dataKey: "pnl", kind: "money", colorKey: "pnl" },
    { label: "ROI", dataKey: "roi", kind: "percent", colorKey: "pnl" },
  ],
  HOLDINGS: [
    { label: "PnL", dataKey: "pnlPercent", kind: "percent", colorKey: "pnl" },
    { label: "Win Rate", dataKey: "winRate", kind: "winRate", colorKey: "winRate" },
    { label: "Trades", dataKey: "tradeCount", kind: "count", colorKey: "neutral" },
  ],
  ACTIVITY: [
    { label: "PnL", dataKey: "pnlPercent", kind: "percent", colorKey: "pnl" },
    { label: "Win Rate", dataKey: "winRate", kind: "winRate", colorKey: "winRate" },
    { label: "Trades", dataKey: "tradeCount", kind: "count", colorKey: "neutral" },
  ],
}

function resolveNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const n = parseFloat(value)
    if (Number.isFinite(n)) return n
  }
  return null
}

function isPnlPositive(raw: unknown): boolean | null {
  const n = resolveNumber(raw)
  if (n == null) return null
  if (Math.abs(n) < 1e-8) return null
  return n > 0
}

export function StatsSection({ type, data }: StatsSectionProps) {
  const defs = useMemo(() => {
    const raw = STATS_MAP[type]
    if (!raw) return null
    if (type !== "POSITION") return raw
    if (data?.isResolved !== true) return raw
    return [
      ...raw,
      {
        label: "Winner",
        dataKey: "resolvedOutcome",
        kind: "text" as const,
        colorKey: "neutral" as const,
      },
    ]
  }, [type, data?.isResolved])

  if (!defs) return null

  // Side badge (YES/NO) only relevant for POSITION cards. Pulled here so
  // the Shares row can render it inline next to the share count instead of
  // making it a separate subtitle line that would either duplicate or
  // crowd the layout.
  const sideRaw =
    type === "POSITION" && typeof data?.side === "string"
      ? (data.side as string).toUpperCase()
      : ""
  const side = sideRaw === "YES" || sideRaw === "NO" ? sideRaw : ""

  const rows: StatRow[] = defs.map((def) => {
    const raw = data?.[def.dataKey]
    const value = formatHeroValue(def.kind, raw)
    const pos: boolean | null =
      def.colorKey === "pnl" ? isPnlPositive(raw) : null
    const winRateColor =
      def.colorKey === "winRate" ? winRateHexFromSharePayload(raw) : undefined
    return { label: def.label, value, isPositive: pos, winRateColor }
  })

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "260px 1fr",
        rowGap: 24,
        columnGap: 32,
        marginTop: 4,
      }}
    >
      {rows.map((row, i) => {
        const winnerTone =
          row.label === "Winner" && row.value === "YES"
            ? "#4ADE80"
            : row.label === "Winner" && row.value === "NO"
              ? "#F87171"
              : null
        const valueColor =
          winnerTone ??
          row.winRateColor ??
          (row.isPositive === true
            ? "#4ADE80"
            : row.isPositive === false
              ? "#F87171"
              : "#FFFFFF")

        const showSideBadge = side && row.label === "Shares"

        return (
          <div key={i} style={{ display: "contents" }}>
            <div
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                color: "#737373",
                lineHeight: 1,
              }}
            >
              {row.label}
            </div>
            <div
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                color: valueColor,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <span>{row.value}</span>
              {showSideBadge && (
                <span
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    letterSpacing: "0.04em",
                    padding: "4px 10px",
                    borderRadius: 6,
                    color: side === "YES" ? "#4ADE80" : "#F87171",
                    background:
                      side === "YES"
                        ? "rgba(74, 222, 128, 0.15)"
                        : "rgba(248, 113, 113, 0.15)",
                    border: `1px solid ${side === "YES" ? "rgba(74, 222, 128, 0.35)" : "rgba(248, 113, 113, 0.35)"}`,
                  }}
                >
                  {side}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
