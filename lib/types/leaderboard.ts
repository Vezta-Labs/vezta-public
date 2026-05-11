export interface LeaderboardTrader {
  rank: number
  address: string
  displayName: string
  avatarUrl: string
  pnl: number
  roi: number
  winRate: number
  volume: number
  trades: number
  bestTrade: number
  streak: number
  sparklineData: number[]
  xUsername?: string | null
  verified?: boolean
  avgEntry: number
  avgTrade: number
  sharpeRatio: number
}
