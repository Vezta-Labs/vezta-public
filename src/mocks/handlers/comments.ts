import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockComments = [
  {
    id: 'cmt-001',
    userId: 'user-001',
    displayName: 'CryptoWhale',
    avatarUrl: '/cover/1.png',
    content: 'Looking bullish on this market, loading up YES shares.',
    likes: 12,
    createdAt: '2026-03-07T10:00:00Z',
  },
  {
    id: 'cmt-002',
    userId: 'user-002',
    displayName: 'DegenKing',
    avatarUrl: '/cover/2.png',
    content: 'Volume picking up significantly in the last 24h.',
    likes: 8,
    createdAt: '2026-03-07T09:30:00Z',
  },
  {
    id: 'cmt-003',
    userId: 'user-003',
    displayName: 'MarketSage',
    avatarUrl: '/cover/3.png',
    content: 'Careful here, the spread is quite wide.',
    likes: 3,
    createdAt: '2026-03-07T08:15:00Z',
  },
]

export const commentsHandlers = [
  // Get comments for a market
  http.get(`${BASE_URL}/markets/:id/comments`, ({ request }) => {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')

    return HttpResponse.json({
      comments: mockComments,
      total: mockComments.length,
      page,
      limit,
    })
  }),

  // Post comment
  http.post(`${BASE_URL}/markets/:id/comments`, async ({ params, request }) => {
    const body = (await request.json()) as { content: string }
    return HttpResponse.json({
      id: `cmt-${Date.now()}`,
      content: body.content,
      marketId: params.id,
      likes: 0,
      createdAt: new Date().toISOString(),
    }, { status: 201 })
  }),

  // POST /api/v1/markets/:id/comments/:commentId/like — like/unlike comment
  http.post(`${BASE_URL}/markets/:id/comments/:commentId/like`, ({ params }) => {
    const comment = mockComments.find((c) => c.id === params.commentId)
    return HttpResponse.json({
      liked: true,
      likes: (comment?.likes ?? 0) + 1,
    })
  }),
]
