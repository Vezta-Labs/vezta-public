interface LeaderboardData {
  rank?: number | string
  period?: string
  category?: string
  timeframe?: string
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const n = parseFloat(value)
    if (Number.isFinite(n)) return n
  }
  return null
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

export function getLeaderboardSubtitle(data: Record<string, unknown>): string {
  const d = data as LeaderboardData
  const rankN = toNumber(d.rank)
  const rankStr = rankN != null ? `${ordinal(rankN)} place` : ""
  const category = typeof d.category === "string" && d.category.length > 0 ? d.category : "Global"
  if (rankStr) return `${rankStr} · ${category}`
  return category
}
