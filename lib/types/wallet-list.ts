export interface WalletList {
  id: string
  name: string
  description: string | null
  type: 'STATIC' | 'DYNAMIC'
  icon: string | null
  walletCount: number
  filterCriteria: DynamicListFilterCriteria | null
  lastRefreshedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface DynamicListFilterCriteria {
  topWalletsCount: number
  timeRange: '1D' | '7D' | '30D' | 'ALL'
  sortBy: string
  sortDirection: 'asc' | 'desc'
  category: string
  traderType?: string
  avgEntryMin?: number
  avgEntryMax?: number
  avgTradeSizeMin?: number
  volumeMin?: number
  avgTradePerDayMin?: number
  totalTradesMin?: number
  totalMarketsMin?: number
}

export interface WalletListEntry {
  address: string
  displayName: string
  rank: number | null
  pnl: number
  roi: number
  winRate: number
  volume: number
  tradeCount: number
  sparklineData: number[]
  avatarUrl: string | null
  verified: boolean
  avgEntry: number
  avgTrade: number
  sharpeRatio: number
  addedAt: string
}

export interface WalletListDetail {
  list: WalletList
  wallets: WalletListEntry[]
  total: number
  cursor: string | null
}
