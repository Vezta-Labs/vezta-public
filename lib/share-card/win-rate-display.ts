/**
 * Single source for win-rate coloring across share cards, trader profile, and
 * portfolio calendar — tiers match `pnl-calendar` / profile semantics (% points 0–100).
 */

function resolveNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const n = parseFloat(value)
    if (Number.isFinite(n)) return n
  }
  return null
}

/** Normalize API payloads that may be fraction (0.14) or %-points (14). */
export function winRatePercentPoints(raw: unknown): number {
  const n = resolveNumber(raw)
  if (n == null || !Number.isFinite(n)) return 0
  if (n >= 0 && n <= 1) return n * 100
  if (n > 1 && n <= 100) return n
  return Math.min(Math.max(n, 0), 100)
}

/** Tailwind classes — pass profile/calendar values already in 0–100. */
export function winRateTailwindFromPoints(pct: number): string {
  if (pct <= 0) return "text-foreground"
  if (pct < 40) return "text-destructive"
  if (pct >= 60) return "text-success"
  return "text-foreground"
}

/** Hex for OG / html-to-image share-card snapshot */
export function winRateHexFromPoints(pct: number): string {
  if (pct <= 0) return "#FFFFFF"
  if (pct < 40) return "#F87171"
  if (pct >= 60) return "#4ADE80"
  return "#FFFFFF"
}

export function winRateHexFromSharePayload(raw: unknown): string {
  return winRateHexFromPoints(winRatePercentPoints(raw))
}
