export type WalletCategory = 'whale' | 'kol' | 'insider' | 'custom'

/** List item shape — returned by GET /tracker/wallets */
export interface TrackedWallet {
  address: string
  displayName: string
  category: WalletCategory
  pnl: number
  roi: number
  winRate: number
  volume: number
  activePositions: number
  lastActivity: string
  following: boolean
  pnlSparkline: number[]
}

/** Detail shape — returned by GET /tracker/wallets/:address */
export interface TrackedWalletDetail extends TrackedWallet {
  avatarUrl: string
  alertOn: 'both' | 'trades' | 'none'
  socialLinks: { x: string | null; telegram: string | null }
  stats: {
    pnl: string
    pnlPercent: number
    realizedPnl: string
    unrealizedPnl: string
    roi: number
    winRate: number
    volume: string
    tradeableBalance: string
    totalValue: string
    activePositions: number
    totalTrades: number
    totalWins: number
    totalLosses: number
    bestTrade: string
    avgTradeSize: string
    streak: number
  }
  pnlChart: { date: string; pnl: number }[]
  topCategories: { category: string; volume: string; pnl: string }[]
}
