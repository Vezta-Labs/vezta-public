import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockAlerts = [
  {
    id: 'alert-001',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    condition: 'above',
    targetPrice: 0.50,
    channels: { inApp: true, push: true, email: false },
    active: true,
    createdAt: '2026-03-07T10:00:00Z',
  },
  {
    id: 'alert-002',
    marketId: 'mkt-002',
    marketTitle: 'Bitcoin above $150K by EOY?',
    condition: 'below',
    targetPrice: 0.25,
    channels: { inApp: true, push: false, email: true },
    active: true,
    createdAt: '2026-03-06T15:00:00Z',
  },
]

export const alertsHandlers = [
  // Get alerts
  http.get(`${BASE_URL}/alerts`, () => {
    return HttpResponse.json({ alerts: mockAlerts })
  }),

  // Create alert
  http.post(`${BASE_URL}/alerts`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    return HttpResponse.json({
      id: `alert-${Date.now()}`,
      ...body,
      active: true,
      createdAt: new Date().toISOString(),
    }, { status: 201 })
  }),

  // Update alert
  http.put(`${BASE_URL}/alerts/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>
    return HttpResponse.json({
      id: params.id,
      ...body,
    })
  }),

  // Delete alert
  http.delete(`${BASE_URL}/alerts/:id`, () => {
    return new HttpResponse(null, { status: 204 })
  }),
]
