import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const wallets = [
  {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    displayName: 'CryptoWhale',
    category: null,
    pnl: 12450,
    roi: 18.4,
    winRate: 62.3,
    volume: 240000,
    activePositions: 7,
    lastActivity: '2026-04-22T12:00:00.000Z',
    following: true,
    pnlSparkline: [11200, 11500, 11900, 12100, 12450],
  },
]

export const trackerHandlers = [
  http.get(`${BASE_URL}/tracker/wallets`, () => {
    return HttpResponse.json({ wallets })
  }),
  http.get('*/api/v1/tracker/wallets', () => {
    return HttpResponse.json({ wallets })
  }),
  http.post(`${BASE_URL}/tracker/wallets`, async ({ request }) => {
    const body = (await request.json()) as {
      address: string
      displayName?: string
      category?: string
    }
    return HttpResponse.json(
      {
        address: body.address,
        displayName: body.displayName ?? null,
        category: body.category ?? null,
        following: true,
      },
      { status: 201 },
    )
  }),
  http.post('*/api/v1/tracker/wallets', async ({ request }) => {
    const body = (await request.json()) as {
      address: string
      displayName?: string
      category?: string
    }
    return HttpResponse.json(
      {
        address: body.address,
        displayName: body.displayName ?? null,
        category: body.category ?? null,
        following: true,
      },
      { status: 201 },
    )
  }),
]
