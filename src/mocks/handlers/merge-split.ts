import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export const mergeSplitHandlers = [
  // POST /api/v1/merge-split/merge — merge YES+NO shares into USDC
  http.post(`${BASE_URL}/merge-split/merge`, async ({ request }) => {
    const body = await request.json() as { marketId: string; amount: number }
    return HttpResponse.json({
      action: 'merge',
      marketId: body.marketId,
      amount: body.amount,
      usdcReceived: (body.amount - body.amount * 0.002).toFixed(2),
      fee: (body.amount * 0.002).toFixed(2),
      netReceived: (body.amount * 0.998).toFixed(2),
      remainingYesShares: '100.00',
      remainingNoShares: '50.00',
      txHash: '0xmerge' + Date.now().toString(16),
      chain: 'polygon',
    })
  }),

  // POST /api/v1/merge-split/split — split USDC into YES+NO shares
  http.post(`${BASE_URL}/merge-split/split`, async ({ request }) => {
    const body = await request.json() as { marketId: string; amount: number }
    return HttpResponse.json({
      action: 'split',
      marketId: body.marketId,
      amount: body.amount,
      usdcSpent: body.amount.toFixed(2),
      fee: (body.amount * 0.002).toFixed(2),
      totalCost: (body.amount * 1.002).toFixed(2),
      newYesShares: body.amount.toFixed(2),
      newNoShares: body.amount.toFixed(2),
      txHash: '0xsplit' + Date.now().toString(16),
      chain: 'polygon',
    })
  }),
]