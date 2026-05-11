import { atom } from "jotai"
import { atomFamily } from "jotai-family"

// WebSocket connection status
export type WsStatus = "connecting" | "connected" | "disconnected" | "reconnecting"
export const wsStatusAtom = atom<WsStatus>("disconnected")

// Market real-time data (keyed by market ID)
export interface MarketPriceUpdate {
  marketId: string
  yesPrice: number
  noPrice: number
  volume24h: number
  lastTradePrice: number
  timestamp: number
}

export const marketPriceAtomFamily = atomFamily((marketId: string) =>
  atom<MarketPriceUpdate | null>(null),
)

// Order book (keyed by market ID)
export interface OrderBookUpdate {
  marketId: string
  bids: { price: number; size: number; total: number }[]
  asks: { price: number; size: number; total: number }[]
  spread: number
  spreadPercent: number
  timestamp: number
}

export const orderbookAtomFamily = atomFamily((marketId: string) =>
  atom<OrderBookUpdate | null>(null),
)

// Recent market trades (keyed by market ID).
export interface MarketTrade {
  marketId?: string
  price: number
  size: number | null
  side: "buy" | "sell" | null
  outcome?: "yes" | "no" | null
  amount?: number | null
  txHash?: string | null
  exchangeTimestamp?: string | number | null
  source?: "polymarket" | "kalshi" | null
  timestamp: number
}

export const marketTradesAtomFamily = atomFamily((marketId: string) =>
  atom<MarketTrade[]>([]),
)

// Top-holders concentration (Polymarket only — Kalshi has no public endpoint)
export interface MarketHolderEntry {
  proxyWallet: string
  name: string
  pseudonym: string
  amount: number
  outcomeIndex: number
  profileImage: string
  verified: boolean
}

export interface MarketHoldersUpdate {
  marketId: string
  groups: { token: string; holders: MarketHolderEntry[] }[]
  timestamp: number
}

export const marketHoldersAtomFamily = atomFamily((marketId: string) =>
  atom<MarketHoldersUpdate | null>(null),
)

// User's live orders/positions (authenticated)
export interface UserOrderUpdate {
  orderId: string
  status: "open" | "filled" | "cancelled" | "partial"
  filledAmount?: number
  avgPrice?: number
}

export const userOrdersAtom = atom<UserOrderUpdate[]>([])

// User notifications (authenticated)
export interface LiveNotification {
  id: string
  type: string
  title: string
  message: string
  read: boolean
  marketId?: string | null
  marketSlug?: string | null
  metadata?: Record<string, unknown> | null
  createdAt: string
}

export const notificationsAtom = atom<LiveNotification[]>([])

// User portfolio real-time updates (authenticated)
export interface PortfolioUpdate {
  totalValue: number
  totalPnl: number
  todayPnl: number
  todayPnlPercent: number
  balances: {
    polygon: { usdc: string; positions: number }
    solana: { usdc: string; positions: number }
  }
}

export const userPortfolioAtom = atom<PortfolioUpdate | null>(null)

// User transaction status updates (deposit/withdraw confirmation)
export interface TransactionUpdate {
  transactionId: string
  status: "confirming" | "confirmed" | "completed" | "failed"
  txHash?: string
}

export const userTransactionsAtom = atom<TransactionUpdate[]>([])

// User copy trade execution events (authenticated)
export interface CopyTradeEvent {
  subscriptionId: string
  targetDisplayName: string
  marketTitle: string
  side: "yes" | "no"
  amount: number
  price: number
  pnl: number
  /** Milliseconds between on-chain detection and order placement. Null if unknown. */
  latencyMs?: number | null
  timestamp: number
}

export const userCopyTradeAtom = atom<CopyTradeEvent[]>([])

// Monitor signals (whale trades, anomalies)
export interface MonitorSignal {
  id: string
  type: "whale_trade" | "unusual_volume" | "price_spike" | "new_listing" | "social_trade"
  severity: "critical" | "high" | "low"
  headline: string
  summary: string
  source: "x" | "telegram" | "news" | "platform"
  sourceName: string
  sourceHandle: string
  category: "politics" | "military" | "financials" | "crypto" | "tech" | "energy" | "macro"
  country: string
  countryCode: string
  countryFlag: string
  lat: number
  lng: number
  address: string
  marketId: string
  marketTitle: string
  side: "yes" | "no"
  amount: number
  price: number
  imageUrl: string
  sourceUrl?: string
  sourceAvatarUrl?: string
  attachments?: { kind: string; src: string; thumb?: string }[]
  timestamp: number
}

export const monitorSignalsAtom = atom<MonitorSignal[]>([])

// Crypto price feed (real-time BTC/ETH/SOL/XRP prices from Binance)
export interface CryptoPriceUpdate {
  symbol: string
  price: number
  timestamp: number
}

export const cryptoPriceAtomFamily = atomFamily((symbol: string) =>
  atom<CryptoPriceUpdate | null>(null),
)
