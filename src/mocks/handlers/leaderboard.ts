import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockTraders = Array.from({ length: 25 }, (_, i) => ({
  rank: i + 1,
  address: `0x${(i * 7919 + 42).toString(16).padStart(8, '0')}aaaaaaaaaaaaaaaa`.slice(0, 42),
  displayName: ['CryptoWhale', 'DegenKing', 'PredictorX', 'MarketSage', 'AlphaHunter',
    'SharpTrader', 'OracleVault', 'NeonTrader', 'QuantDegen', 'BasedPredictor',
    'SigmaCapital', 'DeltaTrader', 'GammaFlow', 'ThetaVault', 'VegaProtocol',
    'RhoCapital', 'KappaTrader', 'LambdaFund', 'ZetaAlpha', 'EtaHedge',
    'IotaTrader', 'MuCapital', 'NuTrading', 'XiProtocol', 'OmicronFund'][i],
  avatarUrl: `/cover/${(i % 5) + 1}.png`,
  pnl: 120000 - (i + 1) * 2200 + (i < 4 ? 15000 : 0),
  roi: Math.round((120000 - (i + 1) * 2200) / (20000 + (i + 1) * 1000) * 100) / 100,
  winRate: Math.max(42, Math.min(78, 75 - (i + 1) * 0.5)),
  volume: 500000 - (i + 1) * 8000 + (i < 10 ? 100000 : 0),
  tradeCount: 800 - (i + 1) * 12,
  streak: Math.max(0, Math.round(15 - (i + 1) * 0.3)),
}))

export const leaderboardHandlers = [
  // Get leaderboard
  http.get(`${BASE_URL}/leaderboard`, ({ request }) => {
    const url = new URL(request.url)
    const period = url.searchParams.get('period') || '7D'
    const search = url.searchParams.get('search') || ''
    const limit = parseInt(url.searchParams.get('limit') || '100')

    let filteredTraders = [...mockTraders]

    if (search) {
      filteredTraders = filteredTraders.filter(t =>
        t.displayName.toLowerCase().includes(search.toLowerCase())
      )
    }

    return HttpResponse.json({
      traders: filteredTraders.slice(0, limit),
      period,
      total: filteredTraders.length,
    })
  }),
  http.get('*/api/v1/leaderboard', ({ request }) => {
    const url = new URL(request.url)
    const period = url.searchParams.get('period') || '7D'
    const search = url.searchParams.get('search') || ''
    const limit = parseInt(url.searchParams.get('limit') || '100')

    let filteredTraders = [...mockTraders]

    if (search) {
      filteredTraders = filteredTraders.filter(t =>
        t.displayName.toLowerCase().includes(search.toLowerCase())
      )
    }

    return HttpResponse.json({
      traders: filteredTraders.slice(0, limit),
      period,
      total: filteredTraders.length,
    })
  }),

  // Get trader profile
  http.get(`${BASE_URL}/leaderboard/:address`, ({ params }) => {
    const trader = mockTraders.find(t => t.address === params.address)
    if (!trader && params.address === '0x0000000000000000000000000000000000000000') return new HttpResponse(null, { status: 404 })
    if (!trader) return HttpResponse.json(mockTraders[0])
    return HttpResponse.json(trader)
  }),
  http.get('*/api/v1/leaderboard/:address', ({ params }) => {
    const trader = mockTraders.find(t => t.address === params.address)
    if (!trader && params.address === '0x0000000000000000000000000000000000000000') return new HttpResponse(null, { status: 404 })
    if (!trader) return HttpResponse.json(mockTraders[0])
    return HttpResponse.json(trader)
  }),
]
