import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockNotifications = [
  { id: 'notif-001', type: 'trade', title: 'Order Filled', message: 'Your buy order for 2,400 YES shares on "Trump 2028" was filled at 42.0¢', read: false, createdAt: '2026-03-07T10:15:00Z', marketId: 'mkt-001' },
  { id: 'notif-002', type: 'price_alert', title: 'Price Alert Triggered', message: 'ETH Staking ETF market hit your target of 65¢ (YES)', read: false, createdAt: '2026-03-07T09:45:00Z', marketId: 'mkt-005' },
  { id: 'notif-003', type: 'market_resolved', title: 'Market Resolved', message: '"Bitcoin above $100K by Jan 2026" resolved YES. You won $560!', read: false, createdAt: '2026-03-07T09:00:00Z', marketId: 'mkt-r01' },
  { id: 'notif-004', type: 'copy_trade', title: 'Copy Trade Executed', message: 'CryptoWhale bought 5,000 YES on "Trump 2028"', read: false, createdAt: '2026-03-07T08:30:00Z', marketId: 'mkt-001' },
  { id: 'notif-005', type: 'system', title: 'New Markets Available', message: '12 new markets added across Politics and Crypto categories', read: false, createdAt: '2026-03-07T08:00:00Z' },
  { id: 'notif-006', type: 'referral', title: 'New Referral Signup', message: 'A new user signed up with your referral code', read: true, createdAt: '2026-03-07T07:30:00Z' },
  { id: 'notif-007', type: 'trade', title: 'Limit Order Placed', message: 'Limit buy for 2,000 YES on "Brazil World Cup" at 13.0¢', read: true, createdAt: '2026-03-06T22:15:00Z', marketId: 'mkt-012' },
  { id: 'notif-008', type: 'price_alert', title: 'Price Movement', message: 'Solana $500 market moved +5.3% in 24h', read: true, createdAt: '2026-03-06T20:00:00Z', marketId: 'mkt-008' },
  { id: 'notif-009', type: 'system', title: 'Maintenance Complete', message: 'Scheduled maintenance is complete. All systems operational.', read: true, createdAt: '2026-03-06T18:00:00Z' },
  { id: 'notif-010', type: 'copy_trade', title: 'Trader You Follow', message: 'Hsaka opened a new position: 6,200 YES on "Ukraine Ceasefire"', read: true, createdAt: '2026-03-06T16:45:00Z', marketId: 'mkt-009' },
]

export const notificationsHandlers = [
  // Get notifications
  http.get(`${BASE_URL}/notifications`, ({ request }) => {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '10')
    const start = (page - 1) * limit
    const end = start + limit

    return HttpResponse.json({
      notifications: mockNotifications.slice(start, end),
      unreadCount: mockNotifications.filter(n => !n.read).length,
      total: mockNotifications.length,
      page,
      limit,
    })
  }),

  // Mark notification as read
  http.patch(`${BASE_URL}/notifications/:id/read`, ({ params }) => {
    return HttpResponse.json({ id: params.id, read: true })
  }),

  // Mark all notifications as read
  http.patch(`${BASE_URL}/notifications/read-all`, () => {
    return HttpResponse.json({ updated: mockNotifications.filter(n => !n.read).length })
  }),

  // Dismiss notification
  http.delete(`${BASE_URL}/notifications/:id`, ({ params }) => {
    return new HttpResponse(null, { status: 204 })
  }),
]
