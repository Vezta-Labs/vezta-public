export type MarketCategory = 'politics' | 'crypto' | 'sports' | 'entertainment' | 'science' | 'economics' | 'world'
export type MarketSource = 'polymarket' | 'kalshi' | 'dflow'
export type MarketResolution = 'yes' | 'no' | 'void' | null

export type MarketDurationType = 'SHORT_5M' | 'SHORT_15M' | 'STANDARD'

export interface SiblingOutcome {
  label: string
  price: number
  slug: string
}

export interface Market {
  id: string
  slug: string
  title: string
  description: string
  category: MarketCategory
  source: MarketSource
  imageUrl: string
  yesPrice: number
  noPrice: number
  volume24h: number
  volumeTotal: number
  liquidity: number
  openInterest: number
  change24h: number
  createdAt: string
  closesAt: string
  resolvedAt: string | null
  resolution: MarketResolution
  tags: string[]
  eventGroupId: string | null
  sparklineData: number[]
  tradesToday?: number
  uniqueTraders?: number
  durationType?: MarketDurationType
  underlyingAsset?: string | null
  targetPrice?: number | null
  bestBid?: number | null
  bestAsk?: number | null
  lastTradePrice?: number | null
  /** False when the trading panel should disable Buy/Sell. Kalshi markets without DFlow mints fall here. */
  isTradeable?: boolean
  /** Whether the market exists on DFlow. False = Kalshi-only, not tradeable. */
  dflowAvailable?: boolean
  /** Sibling outcomes from the same event group (multi-outcome Kalshi events) */
  siblingOutcomes?: SiblingOutcome[]
}

// ─── Merge / Split ──────────────────────────────────
// Merge: combine 1 YES + 1 NO share → receive $1.00
// Split: pay $1.00 → receive 1 YES share + 1 NO share

export type MergeSplitAction = 'merge' | 'split'

/** User's share holdings on a single market (both sides) */
export interface MarketShareHoldings {
  marketId: string
  yesShares: number
  noShares: number
  /** Max mergeable pairs = min(yesShares, noShares) */
  maxMerge: number
}

export interface MergeSplitOrder {
  id: string
  marketId: string
  action: MergeSplitAction
  /** Number of share pairs to merge, or number of $1 units to split */
  amount: number
  /** Total USD received (merge) or spent (split) */
  total: number
  status: 'pending' | 'completed' | 'failed'
  txHash: string | null
  createdAt: string
}
