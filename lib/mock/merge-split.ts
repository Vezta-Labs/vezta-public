import type { MarketShareHoldings, MergeSplitOrder } from '@/lib/types/market'

/**
 * Mock share holdings — markets where the user holds BOTH YES and NO shares.
 * Required for merge operations (min of both sides).
 * Split is available on any active market with sufficient balance.
 */
export const mockShareHoldings: MarketShareHoldings[] = [
  {
    marketId: 'mkt-001',
    yesShares: 2400,
    noShares: 600,
    maxMerge: 600, // min(2400, 600)
  },
  {
    marketId: 'mkt-005',
    yesShares: 1500,
    noShares: 350,
    maxMerge: 350,
  },
  {
    marketId: 'mkt-009',
    yesShares: 200,
    noShares: 1800,
    maxMerge: 200,
  },
  {
    marketId: 'mkt-018',
    yesShares: 1000,
    noShares: 0,
    maxMerge: 0, // can't merge — no NO shares
  },
  {
    marketId: 'mkt-027',
    yesShares: 500,
    noShares: 150,
    maxMerge: 150,
  },
]

/** Past merge/split order history */
export const mockMergeSplitOrders: MergeSplitOrder[] = [
  {
    id: 'ms-001',
    marketId: 'mkt-001',
    action: 'merge',
    amount: 200,
    total: 200.00,
    status: 'completed',
    txHash: '0xa1b2c3d4e5f6789012345678901234567890abcdef',
    createdAt: '2026-03-08T14:22:00Z',
  },
  {
    id: 'ms-002',
    marketId: 'mkt-005',
    action: 'split',
    amount: 100,
    total: 100.00,
    status: 'completed',
    txHash: '0xf1e2d3c4b5a6789012345678901234567890fedcba',
    createdAt: '2026-03-06T09:45:00Z',
  },
  {
    id: 'ms-003',
    marketId: 'mkt-009',
    action: 'merge',
    amount: 50,
    total: 50.00,
    status: 'completed',
    txHash: '0x1234567890abcdef1234567890abcdef12345678',
    createdAt: '2026-03-04T16:10:00Z',
  },
]

/** Get holdings for a specific market */
export function getMarketHoldings(marketId: string): MarketShareHoldings | null {
  return mockShareHoldings.find(h => h.marketId === marketId) ?? null
}
