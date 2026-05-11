import type { MarketCategory, MarketSource } from './market'

export interface ArbitrageSource {
  source: MarketSource
  marketId: string
  slug: string
  yesPrice: number
  noPrice: number
  volume24h: number
  liquidity: number
  change24h: number
  sparklineData: number[]
}

export interface ArbitrageOpportunity {
  id: string
  slug: string
  title: string
  category: MarketCategory
  imageUrl: string
  closesAt: string
  createdAt: string
  sources: ArbitrageSource[]
  spread: number // price difference in cents
  roi: number // percentage return
  combinedVolume: number
  combinedLiquidity: number
  direction: string // e.g. "Buy Kalshi → Sell Poly"
}
