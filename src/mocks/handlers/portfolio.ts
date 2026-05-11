import { http, HttpResponse } from 'msw'
import type { PositionDto } from '@/lib/api/gen/models/PositionDto'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// Matches PositionDto shape from lib/api/gen/models/PositionDto.ts
const mockPositions: PositionDto[] = [
  {
    id: 'pos-001',
    status: 'open',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    marketSlug: 'trump-2028-presidential-election',
    source: 'polymarket',
    chain: 'polygon',
    side: 'yes',
    shares: 2400,
    availableToCloseShares: 2400,
    sharesMismatch: false,
    entryPrice: 0.38,
    currentPrice: 0.42,
    value: 1008,
    unrealizedPnl: 96,
    unrealizedPnlPercent: 10.53,
    createdAt: '2026-02-10T14:30:00Z',
  },
  {
    id: 'pos-002',
    status: 'open',
    marketId: 'mkt-005',
    marketTitle: 'Ethereum staking ETF approved by SEC in 2026?',
    marketImageUrl: '/cover/5.png',
    marketSlug: 'ethereum-staking-etf-sec-2026',
    source: 'polymarket',
    chain: 'polygon',
    side: 'yes',
    shares: 1500,
    availableToCloseShares: 1500,
    sharesMismatch: false,
    entryPrice: 0.52,
    currentPrice: 0.65,
    value: 975,
    unrealizedPnl: 195,
    unrealizedPnlPercent: 25.0,
    createdAt: '2026-01-22T09:15:00Z',
  },
  {
    id: 'pos-003',
    status: 'open',
    marketId: 'mkt-008',
    marketTitle: 'Solana above $500 by mid-2026?',
    marketImageUrl: '/cover/3.png',
    marketSlug: 'solana-500-mid-2026',
    source: 'polymarket',
    chain: 'polygon',
    side: 'no',
    shares: 800,
    availableToCloseShares: 800,
    sharesMismatch: false,
    entryPrice: 0.78,
    currentPrice: 0.82,
    value: 656,
    unrealizedPnl: 32,
    unrealizedPnlPercent: 5.13,
    createdAt: '2026-02-28T16:45:00Z',
  },
  {
    id: 'pos-004',
    status: 'open',
    marketId: 'mkt-002',
    marketTitle: 'Bitcoin above $150K by December 2026?',
    marketImageUrl: '/cover/2.png',
    marketSlug: 'bitcoin-150k-dec-2026',
    source: 'kalshi',
    chain: 'solana',
    side: 'yes',
    shares: 3200,
    availableToCloseShares: 3200,
    sharesMismatch: false,
    entryPrice: 0.35,
    currentPrice: 0.31,
    value: 992,
    unrealizedPnl: -128,
    unrealizedPnlPercent: -11.43,
    createdAt: '2026-01-15T11:20:00Z',
  },
  {
    id: 'pos-005',
    status: 'open',
    marketId: 'mkt-018',
    marketTitle: 'GTA 6 released before October 2026?',
    marketImageUrl: '/cover/3.png',
    marketSlug: 'gta6-october-2026',
    source: 'polymarket',
    chain: 'polygon',
    side: 'yes',
    shares: 1000,
    availableToCloseShares: 1000,
    sharesMismatch: false,
    entryPrice: 0.58,
    currentPrice: 0.62,
    value: 620,
    unrealizedPnl: 40,
    unrealizedPnlPercent: 6.90,
    createdAt: '2026-02-05T13:00:00Z',
  },
  {
    id: 'pos-006',
    status: 'open',
    marketId: 'mkt-009',
    marketTitle: 'Ukraine-Russia ceasefire by mid-2026?',
    marketImageUrl: '/cover/4.png',
    marketSlug: 'ukraine-russia-ceasefire-2026',
    source: 'polymarket',
    chain: 'polygon',
    side: 'no',
    shares: 1800,
    availableToCloseShares: 1800,
    sharesMismatch: false,
    entryPrice: 0.62,
    currentPrice: 0.66,
    value: 1188,
    unrealizedPnl: 72,
    unrealizedPnlPercent: 6.45,
    createdAt: '2026-01-30T08:00:00Z',
  },
  {
    id: 'pos-007',
    status: 'open',
    marketId: 'mkt-027',
    marketTitle: 'NVIDIA stock above $200 by June 2026?',
    marketImageUrl: '/cover/2.png',
    marketSlug: 'nvidia-200-june-2026',
    source: 'kalshi',
    chain: 'solana',
    side: 'yes',
    shares: 500,
    availableToCloseShares: 500,
    sharesMismatch: false,
    entryPrice: 0.65,
    currentPrice: 0.71,
    value: 355,
    unrealizedPnl: 30,
    unrealizedPnlPercent: 9.23,
    createdAt: '2026-02-18T10:30:00Z',
  },
  {
    id: 'pos-008',
    status: 'open',
    marketId: 'mkt-006',
    marketTitle: 'Fed cuts rates at March 2026 FOMC meeting?',
    marketImageUrl: '/cover/1.png',
    marketSlug: 'fed-cut-march-2026',
    source: 'kalshi',
    chain: 'polygon',
    side: 'yes',
    shares: 2000,
    availableToCloseShares: 2000,
    sharesMismatch: false,
    entryPrice: 0.48,
    currentPrice: 0.55,
    value: 1100,
    unrealizedPnl: 140,
    unrealizedPnlPercent: 14.58,
    createdAt: '2026-02-01T15:45:00Z',
  },
  {
    id: 'pos-009',
    status: 'open',
    marketId: 'mkt-015',
    marketTitle: 'XRP spot ETF approved by SEC in 2026?',
    marketImageUrl: '/cover/5.png',
    marketSlug: 'xrp-etf-sec-2026',
    source: 'kalshi',
    chain: 'polygon',
    side: 'no',
    shares: 1200,
    availableToCloseShares: 1200,
    sharesMismatch: false,
    entryPrice: 0.58,
    currentPrice: 0.53,
    value: 636,
    unrealizedPnl: -60,
    unrealizedPnlPercent: -8.62,
    createdAt: '2026-02-20T12:10:00Z',
  },
]

const mockOrders = [
  {
    id: 'ord-001',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    marketSlug: 'trump-2028-presidential-election',
    side: 'yes',
    type: 'market',
    action: 'buy',
    amount: 2400,
    price: 0.38,
    total: 912,
    status: 'filled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-02-10T14:30:00Z',
    txHash: '5xF9abcdkL2m',
  },
  {
    id: 'ord-002',
    marketId: 'mkt-005',
    marketTitle: 'Ethereum staking ETF approved by SEC in 2026?',
    marketImageUrl: '/cover/5.png',
    marketSlug: 'ethereum-staking-etf-sec-2026',
    side: 'yes',
    type: 'market',
    action: 'buy',
    amount: 1500,
    price: 0.52,
    total: 780,
    status: 'filled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-01-22T09:15:00Z',
    txHash: '3aB7efghmN4p',
  },
  {
    id: 'ord-003',
    marketId: 'mkt-002',
    marketTitle: 'Bitcoin above $150K by December 2026?',
    marketImageUrl: '/cover/2.png',
    marketSlug: 'bitcoin-150k-dec-2026',
    side: 'no',
    type: 'limit',
    action: 'buy',
    amount: 500,
    price: 0.70,
    total: 350,
    status: 'pending',
    source: 'kalshi',
    chain: 'solana',
    createdAt: '2026-03-01T10:00:00Z',
    txHash: '7kR2xyzwPQ9s',
  },
  {
    id: 'ord-004',
    marketId: 'mkt-003',
    marketTitle: 'Fed cuts rates by June 2026?',
    marketImageUrl: '/cover/3.png',
    marketSlug: 'fed-cuts-rates-june-2026',
    side: 'yes',
    type: 'limit',
    action: 'buy',
    amount: 300,
    price: 0.45,
    total: 135,
    status: 'cancelled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-02-28T08:00:00Z',
    txHash: '9mT4uvwxAB3c',
  },
  {
    id: 'ord-005',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    marketSlug: 'trump-2028-presidential-election',
    side: 'yes',
    type: 'market',
    action: 'sell',
    amount: 1200,
    price: 0.42,
    total: 504,
    status: 'filled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-03-15T11:30:00Z',
    txHash: '2cD8ghijQR6t',
  },
  {
    id: 'ord-006',
    marketId: 'mkt-018',
    marketTitle: 'GTA 6 released before October 2026?',
    marketImageUrl: '/cover/3.png',
    marketSlug: 'gta6-october-2026',
    side: 'yes',
    type: 'market',
    action: 'buy',
    amount: 1000,
    price: 0.58,
    total: 580,
    status: 'filled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-02-05T13:00:00Z',
    txHash: '8xF9klmnPQ2r',
  },
  {
    id: 'ord-007',
    marketId: 'mkt-009',
    marketTitle: 'Ukraine-Russia ceasefire by mid-2026?',
    marketImageUrl: '/cover/4.png',
    marketSlug: 'ukraine-russia-ceasefire-2026',
    side: 'no',
    type: 'market',
    action: 'buy',
    amount: 1800,
    price: 0.62,
    total: 1116,
    status: 'filled',
    source: 'polymarket',
    chain: 'polygon',
    createdAt: '2026-01-30T08:00:00Z',
    txHash: '7bC3stuvWX5y',
  },
]

const mockSummary = {
  totalValue: 12847,
  availableBalance: 2467.80,
  totalPnl: 2156,
  totalPnlPercent: 20.2,
  todayPnl: 342,
  todayPnlPercent: 2.7,
  winRate: 63.2,
  totalTrades: 847,
  activePositions: 9,
  bestTrade: 1240,
  balances: {
    polygon: { usdc: '1850.00', positions: 7 },
    solana: { usdc: '617.80', positions: 2 },
  },
}

const mockWatchlist = {
  markets: [
    {
      id: 'mkt-003',
      slug: 'spacex-starship-orbit-2026',
      title: 'Will SpaceX Starship reach orbit in 2026?',
      imageUrl: '/cover/3.png',
      source: 'polymarket',
      currentPrice: 0.78,
      change24h: 3.2,
      volume24h: 245000,
      addedAt: '2026-02-15T10:00:00Z',
    },
    {
      id: 'mkt-013',
      slug: 'openai-agi-2026',
      title: 'OpenAI announces AGI achievement in 2026?',
      imageUrl: '/cover/3.png',
      source: 'kalshi',
      currentPrice: 0.94,
      change24h: -1.5,
      volume24h: 180000,
      addedAt: '2026-02-20T08:30:00Z',
    },
    {
      id: 'mkt-020',
      slug: 'kamala-harris-2028-dem-nomination',
      title: 'Kamala Harris wins 2028 Democratic nomination?',
      imageUrl: '/cover/1.png',
      source: 'polymarket',
      currentPrice: 0.52,
      change24h: 5.1,
      volume24h: 320000,
      addedAt: '2026-01-28T14:00:00Z',
    },
    {
      id: 'mkt-025',
      slug: 'tiktok-banned-us-2026',
      title: 'TikTok banned in the US by mid-2026?',
      imageUrl: '/cover/5.png',
      source: 'kalshi',
      currentPrice: 0.70,
      change24h: -2.8,
      volume24h: 195000,
      addedAt: '2026-03-01T09:15:00Z',
    },
    {
      id: 'mkt-029',
      slug: 'neuralink-human-trial-2026',
      title: 'Neuralink reports successful human trial results in 2026?',
      imageUrl: '/cover/3.png',
      source: 'polymarket',
      currentPrice: 0.42,
      change24h: 8.4,
      volume24h: 410000,
      addedAt: '2026-02-08T16:45:00Z',
    },
    {
      id: 'mkt-032',
      slug: 'bitcoin-200k-end-2027',
      title: 'Bitcoin above $200K by end of 2027?',
      imageUrl: '/cover/4.png',
      source: 'kalshi',
      currentPrice: 0.22,
      change24h: 1.8,
      volume24h: 560000,
      addedAt: '2026-03-03T11:20:00Z',
    },
  ],
}

const mockResolved = {
  positions: [
    {
      id: 'res-001',
      marketId: 'mkt-r01',
      marketTitle: 'Bitcoin above $100K by January 2026?',
      marketImageUrl: '/cover/2.png',
      marketSlug: 'bitcoin-100k-jan-2026',
      source: 'polymarket',
      side: 'yes',
      shares: 2000,
      entryPrice: 0.72,
      resolution: 'yes',
      payout: 2000,
      realizedPnl: 560,
      realizedPnlPercent: 38.89,
      resolvedAt: '2026-01-02T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-002',
      marketId: 'mkt-r02',
      marketTitle: 'Democrats win 2025 Virginia governor race?',
      marketImageUrl: '/cover/1.png',
      marketSlug: 'democrats-virginia-2025',
      source: 'polymarket',
      side: 'no',
      shares: 1500,
      entryPrice: 0.45,
      resolution: 'no',
      payout: 1500,
      realizedPnl: 825,
      realizedPnlPercent: 122.22,
      resolvedAt: '2025-11-05T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-003',
      marketId: 'mkt-r03',
      marketTitle: 'SpaceX catches Starship booster on 2nd attempt?',
      marketImageUrl: '/cover/3.png',
      marketSlug: 'spacex-starship-booster-catch',
      source: 'polymarket',
      side: 'yes',
      shares: 800,
      entryPrice: 0.61,
      resolution: 'no',
      payout: 0,
      realizedPnl: -488,
      realizedPnlPercent: -100.0,
      resolvedAt: '2025-10-20T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-004',
      marketId: 'mkt-r04',
      marketTitle: 'Ethereum above $5K by end of 2025?',
      marketImageUrl: '/cover/5.png',
      marketSlug: 'ethereum-5k-end-2025',
      source: 'kalshi',
      side: 'yes',
      shares: 3000,
      entryPrice: 0.42,
      resolution: 'yes',
      payout: 3000,
      realizedPnl: 1740,
      realizedPnlPercent: 138.10,
      resolvedAt: '2025-12-31T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-005',
      marketId: 'mkt-r05',
      marketTitle: 'Lakers make 2025 NBA Playoffs?',
      marketImageUrl: '/cover/4.png',
      marketSlug: 'lakers-2025-nba-playoffs',
      source: 'polymarket',
      side: 'yes',
      shares: 1200,
      entryPrice: 0.55,
      resolution: 'yes',
      payout: 1200,
      realizedPnl: 540,
      realizedPnlPercent: 81.82,
      resolvedAt: '2025-04-15T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-006',
      marketId: 'mkt-r06',
      marketTitle: 'Fed pauses rates at December 2025 meeting?',
      marketImageUrl: '/cover/1.png',
      marketSlug: 'fed-pause-dec-2025',
      source: 'kalshi',
      side: 'no',
      shares: 500,
      entryPrice: 0.30,
      resolution: 'yes',
      payout: 0,
      realizedPnl: -150,
      realizedPnlPercent: -100.0,
      resolvedAt: '2025-12-18T00:00:00Z',
      claimed: true,
    },
    {
      id: 'res-007',
      marketId: 'mkt-r07',
      marketTitle: 'Solana flips Ethereum in daily DEX volume by 2025?',
      marketImageUrl: '/cover/5.png',
      marketSlug: 'solana-flips-ethereum-dex-2025',
      source: 'polymarket',
      side: 'yes',
      shares: 1800,
      entryPrice: 0.25,
      resolution: 'yes',
      payout: 1800,
      realizedPnl: 1350,
      realizedPnlPercent: 300.0,
      resolvedAt: '2025-09-30T00:00:00Z',
      claimed: false,
    },
    {
      id: 'res-008',
      marketId: 'mkt-r08',
      marketTitle: 'GTA 6 trailer before June 2025?',
      marketImageUrl: '/cover/3.png',
      marketSlug: 'gta6-trailer-june-2025',
      source: 'polymarket',
      side: 'yes',
      shares: 600,
      entryPrice: 0.88,
      resolution: 'yes',
      payout: 600,
      realizedPnl: 72,
      realizedPnlPercent: 13.64,
      resolvedAt: '2025-05-15T00:00:00Z',
      claimed: true,
    },
  ],
}

const mockSubWallets = {
  polygon: {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    type: 'safe',
    deployed: true,
    balance: { usdc: '1850.00', positions: 7 },
    approvalsSet: true,
  },
  solana: {
    address: 'ABcDeFgHiJkLmNoPqRsTuVwXyZ123456789012345',
    type: 'keypair',
    deployed: true,
    balance: { usdc: '617.80', positions: 2 },
  },
}

/** Simple xorshift-based PRNG so chart and calendar data are deterministic per page load. */
let prngState = 1
function prng(): number {
  prngState = (prngState * 1664525 + 1013904223) | 0
  return ((prngState >>> 0) / 4294967296)
}

function generateChartPoints(days: number): Array<{ date: string; value: number }> {
  const points: Array<{ date: string; value: number }> = []
  const now = new Date()
  let value = 10000
  for (let i = days; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const change = (prng() - 0.48) * 200
    value = Math.max(8000, value + change)
    points.push({
      date: d.toISOString().slice(0, 10),
      value: Math.round(value * 100) / 100,
    })
  }
  return points
}

function generateChartResponse(period: string) {
  const days =
    period === '1D' ? 1 :
    period === '1W' ? 7 :
    period === '3M' ? 90 :
    period === 'ALL' ? 365 : 30
  const points = generateChartPoints(days)
  return {
    points,
    period,
    startValue: points[0]?.value ?? 10000,
    endValue: points[points.length - 1]?.value ?? 10000,
    changePercent: points.length >= 2
      ? ((points[points.length - 1].value - points[0].value) / points[0].value) * 100
      : 0,
  }
}

export const portfolioHandlers = [
  // GET /api/v1/portfolio — portfolio positions (legacy)
  http.get(`${BASE_URL}/portfolio`, () => {
    return HttpResponse.json({
      positions: mockPositions,
      totalValue: mockPositions.reduce((sum, p) => sum + p.value, 0),
      totalUnrealizedPnl: mockPositions.reduce((sum, p) => sum + p.unrealizedPnl, 0),
    })
  }),

  // GET /api/v1/portfolio/summary — portfolio summary stats
  http.get(`${BASE_URL}/portfolio/summary`, () => {
    return HttpResponse.json(mockSummary)
  }),

  // GET /api/v1/portfolio/positions — open positions
  http.get(`${BASE_URL}/portfolio/positions`, () => {
    return HttpResponse.json({ positions: mockPositions })
  }),

  // POST /api/v1/portfolio/positions/:id/close — close position
  http.post(`${BASE_URL}/portfolio/positions/:id/close`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'closing',
      orderId: params.id,
      estimatedPayout: 1008,
    })
  }),

  // POST /api/v1/portfolio/positions/:id/tp-sl — set take-profit / stop-loss
  http.post(`${BASE_URL}/portfolio/positions/:id/tp-sl`, async ({ params, request }) => {
    const body = await request.json() as { takeProfit?: number; stopLoss?: number }
    return HttpResponse.json({
      id: params.id,
      takeProfit: body.takeProfit ?? null,
      stopLoss: body.stopLoss ?? null,
      updatedAt: new Date().toISOString(),
    })
  }),

  // GET /api/v1/portfolio/chart — PnL time-series for area chart
  http.get(`${BASE_URL}/portfolio/chart`, ({ request }) => {
    const url = new URL(request.url)
    const period = url.searchParams.get('period') ?? '1M'
    return HttpResponse.json(generateChartResponse(period))
  }),

  // GET /api/v1/portfolio/pnl-calendar — daily PnL heatmap data
  http.get(`${BASE_URL}/portfolio/pnl-calendar`, ({ request }) => {
    const url = new URL(request.url)
    const monthParam = url.searchParams.get('month')
    let year: number
    let month: number
    if (monthParam) {
      const parts = monthParam.split('-')
      year = parseInt(parts[0], 10)
      month = parseInt(parts[1], 10) - 1
    } else {
      const now = new Date()
      year = now.getFullYear()
      month = now.getMonth()
    }
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: Array<{ date: string; pnl: number; pnlPercent: number; tradesCount: number; winsCount: number }> = []
    let monthTotal = 0
    for (let d = 1; d <= daysInMonth; d++) {
      const hasActivity = prng() > 0.25
      const pnl = hasActivity ? (prng() - 0.42) * 500 : 0
      monthTotal += pnl
      days.push({
        date: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        pnl: Math.round(pnl * 100) / 100,
        pnlPercent: hasActivity ? Math.round((prng() - 0.5) * 8 * 100) / 100 : 0,
        tradesCount: hasActivity ? Math.floor(prng() * 9) + 1 : 0,
        winsCount: hasActivity ? Math.floor(prng() * 6) : 0,
      })
    }
    return HttpResponse.json({
      days,
      monthTotal: Math.round(monthTotal * 100) / 100,
      monthPercent: Math.round((monthTotal / 10000) * 10000) / 100,
    })
  }),

  // GET /api/v1/portfolio/orders — order history
  http.get(`${BASE_URL}/portfolio/orders`, ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')

    let filtered = mockOrders
    if (status) {
      filtered = mockOrders.filter((o) => o.status === status)
    }

    return HttpResponse.json({ orders: filtered })
  }),

  // GET /api/v1/portfolio/watchlist — watchlist markets
  http.get(`${BASE_URL}/portfolio/watchlist`, () => {
    return HttpResponse.json(mockWatchlist)
  }),

  // POST /api/v1/portfolio/watchlist — add to watchlist
  http.post(`${BASE_URL}/portfolio/watchlist`, async ({ request }) => {
    const body = await request.json() as { marketId: string }
    return HttpResponse.json({
      id: `wl-${Date.now()}`,
      marketId: body.marketId,
      addedAt: new Date().toISOString(),
    })
  }),

  // DELETE /api/v1/portfolio/watchlist/:marketId — remove from watchlist
  http.delete(`${BASE_URL}/portfolio/watchlist/:marketId`, () => {
    return HttpResponse.json({ success: true })
  }),

  // GET /api/v1/portfolio/resolved — resolved positions
  http.get(`${BASE_URL}/portfolio/resolved`, () => {
    return HttpResponse.json(mockResolved)
  }),

  // POST /api/v1/portfolio/resolved/:id/claim — claim winnings
  http.post(`${BASE_URL}/portfolio/resolved/:id/claim`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      claimed: true,
      txHash: `claim-${params.id}-tx`,
    })
  }),

  // GET /api/v1/wallet/sub-wallets — sub-wallet details
  http.get(`${BASE_URL}/wallet/sub-wallets`, () => {
    return HttpResponse.json(mockSubWallets)
  }),

  // GET /api/v1/orders — orders list (legacy)
  http.get(`${BASE_URL}/orders`, ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')
    const page = Number(url.searchParams.get('page') || '1')
    const limit = Number(url.searchParams.get('limit') || '20')

    let filtered = mockOrders
    if (status) {
      filtered = mockOrders.filter((o) => o.status === status)
    }

    return HttpResponse.json({
      data: filtered.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limit),
      },
    })
  }),

  // POST /api/v1/trading/orders — place order
  http.post(`${BASE_URL}/trading/orders`, async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: 'ord-new-001',
      marketId: body.marketId,
      side: body.side,
      type: body.type,
      amount: body.amount,
      price: body.price ?? 0.65,
      shares: 100,
      fee: (body.amount as number) * 0.01,
      total: body.amount,
      status: 'filled',
      createdAt: new Date().toISOString(),
    })
  }),
]
