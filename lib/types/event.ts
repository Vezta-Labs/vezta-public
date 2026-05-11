export interface EventGroup {
  id: string
  slug: string
  title: string
  description: string
  imageUrl: string
  category: string
  source: 'polymarket' | 'kalshi' | 'dflow'
  outcomes: EventOutcome[]
  totalVolume: number
  totalLiquidity: number
  closesAt: string
  status: 'active' | 'resolved' | 'upcoming'
}

export interface EventOutcome {
  id: string
  title: string
  outcomeName?: string
  probability: number
  color: string
  imageUrl: string
  marketId: string
  marketSlug: string
  volume: number
  liquidity: number
  change24h: number
  sparklineData: number[]
}

export interface Challenge {
  id: string
  title: string
  description: string
  reward: number
  rewardType: 'points' | 'usd'
  progress: number
  target: number
  endsAt: string
  participants: number
  difficulty: 'easy' | 'medium' | 'hard'
}
