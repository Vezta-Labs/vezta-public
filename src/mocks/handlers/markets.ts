import { http, HttpResponse } from 'msw'
import type { MarketDetailDto } from '@/lib/api/gen/models/MarketDetailDto'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// Minimal mock data matching MarketDetailDto shape from the backend
const mockMarketData: MarketDetailDto[] = [
  {
    id: 'mkt-001',
    slug: 'trump-2028-presidential-election',
    title: 'Will Trump win the 2028 Presidential Election?',
    description: 'Resolves YES if Donald Trump wins the 2028 US Presidential Election.',
    category: 'politics',
    source: 'polymarket',
    status: 'active',
    imageUrl: '/cover/1.png',
    currentPrice: 0.42,
    previousPrice: 0.40,
    change5m: 0.1,
    change1h: 0.5,
    change6h: 1.2,
    change24h: 3.2,
    volume24h: 2_450_000,
    totalVolume: 48_500_000,
    liquidity: 8_200_000,
    openInterest: 12_300_000,
    spread: 0.02,
    endDate: '2028-11-05T00:00:00Z',
    sparklineData: ['0.40', '0.41', '0.42'],
    outcomes: [
      { label: 'Yes', price: 0.42 },
      { label: 'No', price: 0.58 },
    ],
    rules: 'Resolves to Yes if Trump wins the 2028 Presidential Election.',
    resolutionSource: 'Associated Press',
    startedAt: '2025-11-15T00:00:00Z',
    createdAt: '2025-11-15T00:00:00Z',
    tradesToday: 423,
    uniqueTraders: 89,
    isTradeable: true,
    dflowAvailable: false,
  },
  {
    id: 'mkt-002',
    slug: 'bitcoin-150k-dec-2026',
    title: 'Bitcoin above $150K by December 2026?',
    description: 'Resolves YES if Bitcoin (BTC) trades above $150,000 USD on any major exchange before December 31, 2026.',
    category: 'crypto',
    source: 'kalshi',
    status: 'active',
    imageUrl: '/cover/2.png',
    currentPrice: 0.31,
    previousPrice: 0.33,
    change5m: -0.2,
    change1h: -0.4,
    change6h: -0.9,
    change24h: -1.8,
    volume24h: 890_000,
    totalVolume: 22_100_000,
    liquidity: 4_500_000,
    openInterest: 7_800_000,
    spread: 0.03,
    endDate: '2026-12-31T00:00:00Z',
    sparklineData: ['0.30', '0.31', '0.31'],
    outcomes: [
      { label: 'Yes', price: 0.31 },
      { label: 'No', price: 0.69 },
    ],
    rules: 'Resolves to Yes if Bitcoin trades above $150,000.',
    resolutionSource: 'CoinGecko',
    startedAt: '2025-06-01T00:00:00Z',
    createdAt: '2025-06-01T00:00:00Z',
    tradesToday: 156,
    uniqueTraders: 42,
    isTradeable: true,
    dflowAvailable: true,
  },
]

export const marketHandlers = [
  // GET /api/v1/markets — paginated market list
  http.get(`${BASE_URL}/markets`, ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || '1')
    const limit = Number(url.searchParams.get('limit') || '20')

    return HttpResponse.json({
      data: mockMarketData.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total: mockMarketData.length,
        totalPages: Math.ceil(mockMarketData.length / limit),
      },
    })
  }),

  // GET /api/v1/markets/:id — single market
  http.get(`${BASE_URL}/markets/:id`, ({ params }) => {
    const market = mockMarketData.find((m) => m.id === params.id || m.slug === params.id)
    if (!market) {
      return HttpResponse.json(
        { statusCode: 404, code: 'NOT_FOUND', message: 'Market not found' },
        { status: 404 },
      )
    }
    return HttpResponse.json(market)
  }),
]
