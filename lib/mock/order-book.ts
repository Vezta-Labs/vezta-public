import type { OrderBook } from '@/lib/types/order-book'

function generateLevels(
  startPrice: number,
  direction: 'up' | 'down',
  count: number,
  baseSizeMultiplier: number
) {
  let cumTotal = 0
  return Array.from({ length: count }, (_, i) => {
    const price = direction === 'up'
      ? Math.round((startPrice + i * 0.01) * 100) / 100
      : Math.round((startPrice - i * 0.01) * 100) / 100
    const distFromMid = i + 1
    const size = Math.round(baseSizeMultiplier * (1 / (distFromMid * 0.4 + 0.6)) * (0.8 + Math.random() * 0.4))
    cumTotal += size
    return { price, size, total: cumTotal }
  })
}

export const mockOrderBook: OrderBook = {
  bids: generateLevels(0.54, 'down', 15, 5000),
  asks: generateLevels(0.55, 'up', 15, 4500),
  spread: 0.01,
  spreadPercent: 1.84,
}

/**
 * Generate a fresh order book for any given mid-price.
 */
export function generateOrderBook(midPrice: number): OrderBook {
  const halfSpread = 0.005
  const bidStart = Math.round((midPrice - halfSpread) * 100) / 100
  const askStart = Math.round((midPrice + halfSpread) * 100) / 100
  return {
    bids: generateLevels(bidStart, 'down', 15, 4000 + Math.random() * 2000),
    asks: generateLevels(askStart, 'up', 15, 3500 + Math.random() * 2000),
    spread: Math.round((askStart - bidStart) * 100) / 100,
    spreadPercent: Math.round(((askStart - bidStart) / midPrice) * 10000) / 100,
  }
}
