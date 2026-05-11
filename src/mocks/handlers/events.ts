import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockEvents = [
  {
    id: 'evt-001',
    slug: '2028-us-presidential-election',
    title: '2028 US Presidential Election',
    description: 'Who will win the 2028 United States Presidential Election?',
    imageUrl: '/cover/1.png',
    category: 'Politics',
    source: 'polymarket',
    outcomes: [
      { id: 'out-001', title: 'Donald Trump', probability: 0.42, color: '#EF4444', imageUrl: '', marketId: 'mkt-001', marketSlug: 'will-trump-win-2028', volume: 48500000, liquidity: 3200000, change24h: -0.5, sparklineData: [0.42] },
      { id: 'out-002', title: 'Kamala Harris', probability: 0.28, color: '#3B82F6', imageUrl: '', marketId: 'mkt-020', marketSlug: 'will-harris-win-2028', volume: 35200000, liquidity: 2800000, change24h: 2.0, sparklineData: [0.28] },
    ],
    totalVolume: 124100000,
    totalLiquidity: 28400000,
    closesAt: '2028-11-05T00:00:00Z',
    status: 'active',
  },
  {
    id: 'evt-002',
    slug: '2026-fifa-world-cup-winner',
    title: '2026 FIFA World Cup Winner',
    description: 'Which country will win the 2026 FIFA World Cup?',
    imageUrl: '/cover/2.png',
    category: 'Sports',
    source: 'polymarket',
    outcomes: [
      { id: 'out-006', title: 'Argentina', probability: 0.21, color: '#60A5FA', imageUrl: '', marketId: 'mkt-031', marketSlug: 'argentina-win-world-cup-2026', volume: 13200000, liquidity: 1400000, change24h: 1.2, sparklineData: [0.21] },
      { id: 'out-007', title: 'France', probability: 0.17, color: '#1D4ED8', imageUrl: '', marketId: 'mkt-026', marketSlug: 'france-win-world-cup-2026', volume: 9800000, liquidity: 1100000, change24h: -0.8, sparklineData: [0.17] },
    ],
    totalVolume: 66000000,
    totalLiquidity: 15800000,
    closesAt: '2026-07-19T00:00:00Z',
    status: 'active',
  },
  {
    id: 'evt-003',
    slug: 'next-fed-rate-decision',
    title: 'Next Fed Rate Decision (March 2026)',
    description: 'What will the Federal Reserve do at the March 2026 FOMC meeting?',
    imageUrl: '/cover/4.png',
    category: 'Economics',
    source: 'kalshi',
    outcomes: [
      { id: 'out-014', title: '25bp Cut', probability: 0.55, color: '#22C55E', imageUrl: '', marketId: 'mkt-006', marketSlug: 'fed-25bp-cut-march-2026', volume: 14800000, liquidity: 2100000, change24h: 3.2, sparklineData: [0.55] },
    ],
    totalVolume: 28100000,
    totalLiquidity: 7200000,
    closesAt: '2026-03-20T00:00:00Z',
    status: 'upcoming',
  },
]

export const eventsHandlers = [
  // Get events
  http.get(`${BASE_URL}/events`, ({ request }) => {
    const url = new URL(request.url)
    const category = url.searchParams.get('category')
    const status = url.searchParams.get('status')
    const limit = parseInt(url.searchParams.get('limit') || '20')

    let filtered = [...mockEvents]
    if (category) {
      filtered = filtered.filter(e => e.category.toLowerCase() === category.toLowerCase())
    }
    if (status) {
      filtered = filtered.filter(e => e.status === status)
    }

    return HttpResponse.json({
      events: filtered.slice(0, limit),
      total: filtered.length,
    })
  }),
]
