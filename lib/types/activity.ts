export interface ActivityItem {
  id: string
  type: 'buy' | 'sell' | 'claim' | 'deposit' | 'withdrawal'
  marketTitle: string
  marketId: string
  side: 'yes' | 'no'
  amount: number
  price: number
  trader: string
  traderDisplayName?: string
  timestamp: string
  txHash: string
}
