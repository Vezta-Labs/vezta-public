import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockSniperOrders = [
  {
    id: 'snipe-001',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    side: 'yes',
    triggerPrice: 0.45,
    currentPrice: 0.42,
    amount: 25,
    slippage: 0.02,
    status: 'watching',
    statusText: 'Watching for price to reach $0.45',
    expiresAt: '2026-04-18T10:00:00.000Z',
    repeat: false,
    filledAt: null,
    filledPrice: null,
    filledShares: null,
    createdAt: '2026-04-17T10:00:00.000Z',
  },
  {
    id: 'snipe-002',
    marketId: 'mkt-002',
    marketTitle: 'Bitcoin above $150K by December 2026?',
    marketImageUrl: '/cover/2.png',
    side: 'no',
    triggerPrice: 0.70,
    currentPrice: 0.69,
    amount: 10,
    slippage: 0.02,
    status: 'watching',
    statusText: 'Watching for price to reach $0.70',
    expiresAt: '2026-04-19T10:00:00.000Z',
    repeat: false,
    filledAt: null,
    filledPrice: null,
    filledShares: null,
    createdAt: '2026-04-17T09:00:00.000Z',
  },
]

export const sniperHandlers = [
  // GET /api/v1/sniper/orders — list sniper orders
  http.get(`${BASE_URL}/sniper/orders`, () => {
    return HttpResponse.json({ orders: mockSniperOrders })
  }),
  http.get('*/api/v1/sniper/orders', () => {
    return HttpResponse.json({ orders: mockSniperOrders })
  }),

  // POST /api/v1/sniper/orders — create sniper order
  http.post(`${BASE_URL}/sniper/orders`, async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: `snipe-${Date.now()}`,
      marketId: body.marketId,
      marketTitle: 'Will Trump win the 2028 Presidential Election?',
      marketImageUrl: '/cover/1.png',
      side: body.side,
      triggerPrice: body.triggerPrice,
      currentPrice: 0.42,
      amount: body.amount,
      slippage: body.slippage ?? 0.02,
      status: 'watching',
      statusText: `Watching for price to reach $${body.triggerPrice}`,
      expiresAt: '2026-04-18T10:00:00.000Z',
      repeat: body.repeat ?? false,
      filledAt: null,
      filledPrice: null,
      filledShares: null,
      createdAt: new Date().toISOString(),
    })
  }),
  http.post('*/api/v1/sniper/orders', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: `snipe-${Date.now()}`,
      marketId: body.marketId,
      marketTitle: 'Will Trump win the 2028 Presidential Election?',
      marketImageUrl: '/cover/1.png',
      side: body.side,
      triggerPrice: body.triggerPrice,
      currentPrice: 0.42,
      amount: body.amount,
      slippage: body.slippage ?? 0.02,
      status: 'watching',
      statusText: `Watching for price to reach $${body.triggerPrice}`,
      expiresAt: '2026-04-18T10:00:00.000Z',
      repeat: body.repeat ?? false,
      filledAt: null,
      filledPrice: null,
      filledShares: null,
      createdAt: new Date().toISOString(),
    })
  }),

  // DELETE /api/v1/sniper/orders/:id — delete sniper order
  http.delete(`${BASE_URL}/sniper/orders/:id`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    })
  }),
  http.delete('*/api/v1/sniper/orders/:id', ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    })
  }),
]