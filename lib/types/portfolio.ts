import type { Market } from './market'

export interface Position {
  id: string
  status: 'open' | 'closing' | 'closed'
  marketId: string
  marketTitle: string
  marketImageUrl: string
  marketSlug?: string
  source: 'polymarket' | 'kalshi' | 'dflow'
  chain?: 'polygon' | 'solana'
  side: 'yes' | 'no'
  shares: number
  availableToCloseShares?: number
  sharesMismatch?: boolean
  entryPrice: number
  currentPrice: number
  value: number
  unrealizedPnl: number
  unrealizedPnlPercent: number
  createdAt: string
  takeProfitPrice?: number | null
  stopLossPrice?: number | null
  marketStatus?: string
  marketResolution?: string | null
  entryPriceUnknown?: boolean
}

export interface OrderHistoryItem {
  id: string
  marketId: string
  marketTitle: string
  marketImageUrl?: string
  marketSlug?: string
  side: 'yes' | 'no'
  type: 'market' | 'limit'
  action: 'buy' | 'sell'
  amount: number
  price: number
  total: number
  status: 'filled' | 'cancelled' | 'pending'
  source?: 'polymarket' | 'kalshi' | 'dflow'
  chain?: 'polygon' | 'solana'
  createdAt: string
  txHash: string
}

export interface ResolvedPosition {
  id: string
  marketId: string
  marketTitle: string
  marketImageUrl?: string
  marketSlug?: string
  side: 'yes' | 'no'
  shares: number
  entryPrice: number
  resolution: 'yes' | 'no' | 'pending' | 'pending'
  payout: number
  realizedPnl: number
  realizedPnlPercent: number
  source?: 'polymarket' | 'kalshi' | 'dflow'
  chain?: 'polygon' | 'solana'
  resolvedAt: string
  claimed: boolean
  closeReason?: 'resolution' | 'user_close' | 'tp_triggered' | 'sl_triggered'
}

export interface WatchlistItem {
  id: string
  marketId: string
  market: Market
  addedAt: string
}
