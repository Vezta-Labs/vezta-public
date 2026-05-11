import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockOrderBook = {
  bids: [
    { price: 0.42, quantity: 5000, total: 2100, cumulative: 21000 },
    { price: 0.41, quantity: 8200, total: 3362, cumulative: 18900 },
    { price: 0.40, quantity: 6100, total: 2440, cumulative: 10538 },
    { price: 0.39, quantity: 4300, total: 1677, cumulative: 8098 },
    { price: 0.38, quantity: 3000, total: 1140, cumulative: 6421 },
    { price: 0.37, quantity: 2700, total: 999, cumulative: 5281 },
    { price: 0.36, quantity: 2500, total: 900, cumulative: 4282 },
  ],
  asks: [
    { price: 0.43, quantity: 4500, total: 1935, cumulative: 19000 },
    { price: 0.44, quantity: 7800, total: 3432, cumulative: 17065 },
    { price: 0.45, quantity: 5600, total: 2520, cumulative: 13633 },
    { price: 0.46, quantity: 3200, total: 1472, cumulative: 11113 },
    { price: 0.47, quantity: 2800, total: 1316, cumulative: 9641 },
    { price: 0.48, quantity: 2400, total: 1152, cumulative: 8325 },
    { price: 0.49, quantity: 3500, total: 1715, cumulative: 7173 },
  ],
  spread: 0.01,
}

const mockActivityTrades = [
  {
    id: 'trade-001',
    type: 'buy',
    side: 'yes',
    price: 0.42,
    size: 500,
    amount: 210,
    trader: '0xabc123def4567890123456789012345678901',
    traderDisplayName: 'WhaleTrader',
    traderAvatar: null,
    txHash: '0xtrade123abc',
    timestamp: '2026-04-17T14:30:00Z',
    source: 'polymarket',
  },
  {
    id: 'trade-002',
    type: 'sell',
    side: 'no',
    price: 0.58,
    size: 200,
    amount: 116,
    trader: '0xdef4567890123456789012345678901234567',
    traderDisplayName: 'CryptoSage',
    traderAvatar: null,
    txHash: '0xtrade456def',
    timestamp: '2026-04-17T14:25:00Z',
    source: 'polymarket',
  },
  {
    id: 'trade-003',
    type: 'buy',
    side: 'yes',
    price: 0.43,
    size: 1000,
    amount: 430,
    trader: '0x7890123456789012345678901234567890abc',
    traderDisplayName: 'BigBettor',
    traderAvatar: null,
    txHash: '0xtrade789ghi',
    timestamp: '2026-04-17T14:20:00Z',
    source: 'polymarket',
  },
]

const mockTopTraders = {
  traders: [
    {
      rank: 1,
      address: '0xabc123def4567890123456789012345678901',
      displayName: 'WhaleTrader',
      avatarUrl: null,
      side: 'yes',
      shares: 15000,
      entryPrice: 0.35,
      pnl: 10500,
      roi: 20.0,
      lastTradeAt: '2026-04-17T14:30:00Z',
    },
    {
      rank: 2,
      address: '0xdef4567890123456789012345678901234567',
      displayName: 'CryptoSage',
      avatarUrl: null,
      side: 'no',
      shares: 8000,
      entryPrice: 0.60,
      pnl: -2400,
      roi: -5.0,
      lastTradeAt: '2026-04-17T13:15:00Z',
    },
  ],
}

const mockHolders = {
  holders: [
    {
      address: '0xabc123def4567890123456789012345678901',
      displayName: 'WhaleTrader',
      avatarUrl: null,
      side: 'yes',
      shares: 15000,
      percentage: 12.5,
      entryPrice: 0.35,
    },
    {
      address: '0xdef4567890123456789012345678901234567',
      displayName: 'CryptoSage',
      avatarUrl: null,
      side: 'no',
      shares: 8000,
      percentage: 6.7,
      entryPrice: 0.60,
    },
  ],
}

const mockNews = {
  news: [
    {
      id: 'news-001',
      title: 'Trump leads in latest polls for 2028',
      source: 'Reuters',
      url: 'https://example.com/article-1',
      publishedAt: '2026-04-17T10:00:00Z',
      sentiment: 'bullish' as const,
      snippet: 'Former President Donald Trump has taken a narrow lead in the latest polling data...',
    },
    {
      id: 'news-002',
      title: 'Opposition campaign gains momentum',
      source: 'AP News',
      url: 'https://example.com/article-2',
      publishedAt: '2026-04-16T18:30:00Z',
      sentiment: 'bearish' as const,
      snippet: 'The opposition campaign has gained significant momentum in key battleground states...',
    },
  ],
}

export const marketDetailHandlers = [
  http.get(`${BASE_URL}/markets/:id/order-book`, () => {
    return HttpResponse.json(mockOrderBook)
  }),

  http.get(`${BASE_URL}/markets/:id/activity`, ({ request }) => {
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const offset = parseInt(url.searchParams.get('offset') || '0')

    return HttpResponse.json({
      trades: mockActivityTrades.slice(offset, offset + limit),
      total: mockActivityTrades.length,
      stats: {
        volume: 174800,
        tradeCount: 350,
        avgSize: 499,
        uniqueTraders: 166,
      },
    })
  }),

  http.get(`${BASE_URL}/markets/:id/top-traders`, () => {
    return HttpResponse.json(mockTopTraders)
  }),

  http.get(`${BASE_URL}/markets/:id/holders`, () => {
    return HttpResponse.json(mockHolders)
  }),

  http.get(`${BASE_URL}/markets/:id/news`, () => {
    return HttpResponse.json(mockNews)
  }),
]