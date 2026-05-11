import type { Market } from "@/lib/types"

export interface RelatedMarketRow {
  id: string
  slug: string
  title: string
  correlation: number
  yesPrice: number
  change24h: number
  volume24h: number
}

/**
 * Returns related/correlated markets for a given market (e.g. same category, or synthetic correlation for mock).
 */
export function getRelatedMarkets(
  currentMarket: Market,
  allMarkets: Market[],
  limit = 8
): RelatedMarketRow[] {
  const others = allMarkets.filter((m) => m.id !== currentMarket.id)
  // Prefer same category, then fill with others
  const sameCategory = others.filter((m) => m.category === currentMarket.category)
  const rest = others.filter((m) => m.category !== currentMarket.category)
  const ordered = [...sameCategory, ...rest].slice(0, limit)
  // Deterministic synthetic correlation: same category ~0.7–0.9, other ~0.3–0.6
  const hash = (s: string) => s.split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)
  return ordered.map((m) => {
    const h = Math.abs(hash(currentMarket.id + m.id)) % 100
    const correlation =
      m.category === currentMarket.category ? 0.75 + (h / 100) * 0.2 : 0.3 + (h / 100) * 0.3
    return {
      id: m.id,
      slug: m.slug,
      title: m.title,
      correlation,
      yesPrice: m.yesPrice,
      change24h: m.change24h,
      volume24h: m.volume24h,
    }
  })
}
