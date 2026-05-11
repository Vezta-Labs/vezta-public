export interface CopyTradeConfig {
  id: string
  traderAddress: string
  traderName: string
  traderAvatar: string
  /** Chain the target trader trades on: polygon (Polymarket) or solana (DFlow/Kalshi) */
  targetChain?: "polygon" | "solana"
  status: "active" | "paused"
  allocation: number
  positionSizing: "fixed" | "proportional"
  maxPositionSize: number
  maxDailyLoss: number
  maxOpenPositions: number
  pnl: number
  winRate: number
  tradesCopied: number
  startedAt: string
}

export const mockCopyTrades: CopyTradeConfig[] = [
  {
    id: "ct-001",
    traderAddress: "0x7a3f8b2c1d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a",
    traderName: "CryptoWhale",
    traderAvatar: "/cover/1.png",
    status: "active",
    allocation: 15,
    positionSizing: "proportional",
    maxPositionSize: 500,
    maxDailyLoss: 200,
    maxOpenPositions: 5,
    pnl: 1842,
    winRate: 72.1,
    tradesCopied: 34,
    startedAt: "2026-01-15T00:00:00Z",
  },
  {
    id: "ct-002",
    traderAddress: "0x1b4e9f3a2c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f",
    traderName: "DegenKing",
    traderAvatar: "/cover/2.png",
    status: "active",
    allocation: 10,
    positionSizing: "fixed",
    maxPositionSize: 250,
    maxDailyLoss: 150,
    maxOpenPositions: 3,
    pnl: 623,
    winRate: 65.4,
    tradesCopied: 18,
    startedAt: "2026-02-01T00:00:00Z",
  },
  {
    id: "ct-003",
    traderAddress: "0x3c6g1d5b8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b",
    traderName: "AlphaHunter",
    traderAvatar: "/cover/3.png",
    status: "paused",
    allocation: 8,
    positionSizing: "proportional",
    maxPositionSize: 400,
    maxDailyLoss: 100,
    maxOpenPositions: 4,
    pnl: -187,
    winRate: 48.2,
    tradesCopied: 12,
    startedAt: "2026-02-20T00:00:00Z",
  },
  {
    id: "ct-004",
    traderAddress: "0x5e8i3f7c0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d",
    traderName: "PredictorX",
    traderAvatar: "/cover/4.png",
    status: "active",
    allocation: 12,
    positionSizing: "fixed",
    maxPositionSize: 300,
    maxDailyLoss: 175,
    maxOpenPositions: 6,
    pnl: 956,
    winRate: 68.9,
    tradesCopied: 27,
    startedAt: "2026-01-28T00:00:00Z",
  },
]

export interface CopyTradeHistoryItem {
  id: string
  date: string
  marketTitle: string
  side: "yes" | "no"
  amount: number
  price: number
  pnl: number
  sourceTrader: string
}

export const mockCopyTradeHistory: CopyTradeHistoryItem[] = [
  { id: "cth-01", date: "2026-03-07T09:30:00Z", marketTitle: "Will Trump win the 2028 Presidential Election?", side: "yes", amount: 120, price: 0.42, pnl: 18, sourceTrader: "CryptoWhale" },
  { id: "cth-02", date: "2026-03-07T08:15:00Z", marketTitle: "Bitcoin above $150K by December 2026?", side: "yes", amount: 80, price: 0.31, pnl: -12, sourceTrader: "DegenKing" },
  { id: "cth-03", date: "2026-03-06T22:00:00Z", marketTitle: "Ethereum staking ETF approved by SEC in 2026?", side: "yes", amount: 200, price: 0.65, pnl: 45, sourceTrader: "CryptoWhale" },
  { id: "cth-04", date: "2026-03-06T18:30:00Z", marketTitle: "GTA 6 released before October 2026?", side: "yes", amount: 95, price: 0.62, pnl: 22, sourceTrader: "PredictorX" },
  { id: "cth-05", date: "2026-03-06T14:00:00Z", marketTitle: "Fed cuts rates at March 2026 FOMC meeting?", side: "no", amount: 150, price: 0.44, pnl: -8, sourceTrader: "CryptoWhale" },
  { id: "cth-06", date: "2026-03-05T20:45:00Z", marketTitle: "Solana above $500 by mid-2026?", side: "yes", amount: 60, price: 0.18, pnl: 5, sourceTrader: "DegenKing" },
  { id: "cth-07", date: "2026-03-05T16:00:00Z", marketTitle: "Ukraine-Russia ceasefire by mid-2026?", side: "no", amount: 180, price: 0.66, pnl: 31, sourceTrader: "PredictorX" },
  { id: "cth-08", date: "2026-03-05T11:30:00Z", marketTitle: "NVIDIA stock above $200 by June 2026?", side: "yes", amount: 110, price: 0.71, pnl: 14, sourceTrader: "CryptoWhale" },
]
