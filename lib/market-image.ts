/**
 * Kalshi hosts series icons at a deterministic CDN path keyed off the series
 * prefix of a market ticker (e.g. ticker `KXSB-26-PHI` → series `KXSB`).
 * The DFlow ingest pipeline does not always populate `imageUrl`, so we derive
 * it from the slug as a fallback to avoid empty avatars.
 */

const KALSHI_SERIES_CDN = "https://kalshi-public-docs.s3.amazonaws.com/series-images-webp"

export function deriveKalshiImageUrl(slug: string | null | undefined): string {
  if (!slug) return ""
  const match = slug.toUpperCase().match(/^([A-Z]+)-/)
  if (!match) return ""
  return `${KALSHI_SERIES_CDN}/${match[1]}.webp`
}

export function resolveMarketImageUrl(opts: {
  imageUrl?: string | null
  source?: string | null
  slug?: string | null
}): string {
  if (opts.imageUrl) return opts.imageUrl
  if (opts.source === "kalshi") return deriveKalshiImageUrl(opts.slug)
  return ""
}
