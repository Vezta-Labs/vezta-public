import type { MarketCategory, MarketSource } from './market'

export type AiSignal = 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell'
export type AiConfidence = 'high' | 'medium' | 'low'

export interface AiPrediction {
  id: string
  slug: string
  title: string
  category: MarketCategory
  source: MarketSource
  imageUrl: string
  currentPrice: number // current YES price
  aiPrediction: number // AI estimated probability
  confidence: AiConfidence
  alpha: number // difference between AI prediction and market price (percentage points)
  signal: AiSignal
  accuracy7d: number // model accuracy over last 7 days for this category
  volume24h: number
  change24h: number
  closesAt: string
  sparklineData: number[]
  reasoning: string // short AI reasoning
}

export interface AiModelStats {
  overallAccuracy: number
  signalsToday: number
  avgAlpha: number
  winRate: number
  totalPredictions: number
  profitablePredictions: number
}
