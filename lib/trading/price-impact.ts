export interface OrderBookLevel {
  price: number
  size: number
}

/**
 * Calculate the price impact of an order based on order size relative to market depth.
 * Returns a value between 0 and 1 representing the percentage price impact.
 */
export function calculatePriceImpact(
  orderSize: number,
  currentPrice: number,
  depth: number,
): number {
  if (orderSize <= 0 || currentPrice <= 0 || depth <= 0) return 0

  // Simple model: price impact scales quadratically with order size relative to depth
  const ratio = orderSize / depth
  const impact = Math.min(ratio * ratio * 0.5 + ratio * 0.01, 1)
  return Math.round(impact * 10000) / 10000 // 4 decimal places
}

/**
 * Calculate the estimated average fill price by walking through the order book.
 * Returns the volume-weighted average price across all levels needed to fill the order.
 */
export function calculateEstimatedFillPrice(
  orderSize: number,
  orderBookLevels: OrderBookLevel[],
): number {
  if (orderSize <= 0 || orderBookLevels.length === 0) return 0

  let remainingSize = orderSize
  let totalCost = 0

  for (const level of orderBookLevels) {
    if (remainingSize <= 0) break

    const fillAtLevel = Math.min(remainingSize, level.size)
    totalCost += fillAtLevel * level.price
    remainingSize -= fillAtLevel
  }

  const filledSize = orderSize - remainingSize
  if (filledSize <= 0) return 0

  return Math.round((totalCost / filledSize) * 10000) / 10000
}

/**
 * Calculate the estimated slippage as a percentage.
 * Slippage = (estimatedFillPrice - bestPrice) / bestPrice * 100
 */
export function calculateSlippage(
  estimatedFillPrice: number,
  bestPrice: number,
): number {
  if (bestPrice <= 0 || estimatedFillPrice <= 0) return 0
  return Math.round(((estimatedFillPrice - bestPrice) / bestPrice) * 10000) / 100
}
