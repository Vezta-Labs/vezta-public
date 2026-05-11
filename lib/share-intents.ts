/**
 * Share-intent URL helpers.
 *
 * Given a deep link to a Vezta share card (`vezta.io/card/{slug}`), these
 * helpers produce ready-to-open URLs for the common destinations:
 *
 *   - X / Twitter  → `https://twitter.com/intent/tweet?...`
 *   - Telegram     → `https://t.me/share/url?...`
 *   - Discord      → no official intent; return a prebuilt message for clipboard
 *
 * All helpers are pure (no DOM side-effects). Call `window.open(url, '_blank')`
 * in a click handler to launch the share sheet.
 */

// ─── Tier copy ──────────────────────────────────────────────

export type CardTier = 'LEGENDARY' | 'STRONG' | 'SOLID' | 'NEUTRAL' | 'ROUGH'

/**
 * Recommended share-post copy per tier. Picked by the frontend when building
 * the default tweet text. Callers can override with any string they want.
 */
export const TIER_SHARE_COPY: Record<CardTier, string> = {
  LEGENDARY: 'Nailed it on @vezta_io',
  STRONG: 'Strong call on @vezta_io',
  SOLID: 'Number go up on @vezta_io',
  NEUTRAL: 'Another day on @vezta_io',
  ROUGH: 'Rough one — back at it on @vezta_io',
}

// ─── Twitter / X ────────────────────────────────────────────

export interface TwitterIntentInput {
  text: string
  url: string
  hashtags?: string[]
  via?: string
}

/**
 * Build a `https://twitter.com/intent/tweet?...` URL.
 *
 * X's unfurl picks the OG image from the `url` arg — callers should pass the
 * public card URL (e.g., `https://vezta.io/card/{slug}`) so X fetches the
 * `og:image` from that page's metadata.
 */
export function buildTwitterIntent(input: TwitterIntentInput): string {
  const params = new URLSearchParams()
  params.set('text', input.text)
  params.set('url', input.url)
  if (input.hashtags && input.hashtags.length > 0) {
    params.set('hashtags', input.hashtags.join(','))
  }
  if (input.via) params.set('via', input.via)
  return `https://twitter.com/intent/tweet?${params.toString()}`
}

// ─── Trader-PnL auto-attach (item 10) ───────────────────────

/**
 * Build the public landing URL for a trader's PnL card. The page lives at
 * `/share/pnl/{id}` and emits `og:image` / `twitter:image` tags pointing at
 * the backend `GET /api/v1/og/pnl/{id}` endpoint, so X (and Telegram, etc.)
 * unfurl the trader's card automatically when the URL is shared.
 *
 * `id` may be a Vezta user UUID OR a wallet address — the backend resolves
 * either. The optional `timeframe` query param is forwarded to the OG
 * renderer; when absent the backend renders ALL.
 *
 * Useful for Trader / Holdings / Activity flows where there's no published
 * card slug yet — clicking Share-on-X can open the X intent immediately
 * without a publish round-trip.
 */
export function buildTraderPnlShareUrl(
  id: string,
  options: { timeframe?: '1D' | '7D' | '30D' | 'ALL'; baseUrl?: string } = {},
): string {
  const base = (options.baseUrl ?? 'https://vezta.io').replace(/\/$/, '')
  const safeId = encodeURIComponent(id)
  const tf = options.timeframe ? `?timeframe=${options.timeframe}` : ''
  return `${base}/share/pnl/${safeId}${tf}`
}

// ─── Telegram ───────────────────────────────────────────────

export interface TelegramShareInput {
  text: string
  url: string
}

/**
 * Build a `https://t.me/share/url?...` URL.
 *
 * Telegram renders the OG preview client-side from the URL, but because
 * Telegram's WebApp bots cache previews aggressively, the first share of a
 * new slug may fetch the image synchronously — keep backend cache-control
 * generous on `/share-card/public/:slug`.
 */
export function buildTelegramShare(input: TelegramShareInput): string {
  const params = new URLSearchParams()
  params.set('url', input.url)
  params.set('text', input.text)
  return `https://t.me/share/url?${params.toString()}`
}

// ─── Discord ────────────────────────────────────────────────

/**
 * Discord has no public share-intent URL — the standard pattern is to copy
 * a formatted message to clipboard and let the user paste it. We keep the
 * helper pure so callers can wire their own clipboard UX (toast, etc).
 *
 * Returns a message shaped like:
 *   "Nailed it on @vezta_io\nhttps://vezta.io/card/abc123"
 */
export function copyDiscordMessage(text: string, url: string): string {
  return `${text}\n${url}`
}

// ─── Convenience: default copy for a card ──────────────────

export interface DefaultCopyInput {
  tier?: CardTier | null
  fallback?: string
}

/**
 * Pick a default share-post text for a given tier. Falls back to a neutral
 * "Generated on Vezta" string if no tier is provided.
 */
export function defaultShareCopy(input: DefaultCopyInput = {}): string {
  if (input.tier && TIER_SHARE_COPY[input.tier]) {
    return TIER_SHARE_COPY[input.tier]
  }
  return input.fallback ?? 'Generated on @vezta_io'
}
