import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  calculatePriceImpact,
  calculateEstimatedFillPrice,
  calculateSlippage,
} from './price-impact'

describe('calculatePriceImpact()', () => {
  it('returns 0 for zero order size', () => {
    expect(calculatePriceImpact(0, 0.5, 10000)).toBe(0)
  })

  it('returns 0 for negative order size', () => {
    expect(calculatePriceImpact(-100, 0.5, 10000)).toBe(0)
  })

  it('returns 0 for zero current price', () => {
    expect(calculatePriceImpact(100, 0, 10000)).toBe(0)
  })

  it('returns 0 for zero depth', () => {
    expect(calculatePriceImpact(100, 0.5, 0)).toBe(0)
  })

  it('returns small impact for small order relative to depth', () => {
    const impact = calculatePriceImpact(1000, 0.5, 10000)
    expect(impact).toBeGreaterThan(0)
    expect(impact).toBeLessThan(0.1)
  })

  it('returns larger impact for larger order relative to depth', () => {
    const smallImpact = calculatePriceImpact(100, 0.5, 100000)
    const largeImpact = calculatePriceImpact(10000, 0.5, 100000)
    expect(largeImpact).toBeGreaterThan(smallImpact)
  })

  it('impact is capped at 1', () => {
    const impact = calculatePriceImpact(1000000, 0.5, 100)
    expect(impact).toBeLessThanOrEqual(1)
  })

  it('returns consistent results for same inputs', () => {
    const result1 = calculatePriceImpact(500, 0.65, 50000)
    const result2 = calculatePriceImpact(500, 0.65, 50000)
    expect(result1).toBe(result2)
  })

  // Property: impact is always between 0 and 1 for valid inputs
  it('always returns value between 0 and 1 for positive inputs', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1000000, noNaN: true }),
        fc.double({ min: 0.01, max: 1, noNaN: true }),
        fc.double({ min: 1, max: 10000000, noNaN: true }),
        (orderSize, price, depth) => {
          const impact = calculatePriceImpact(orderSize, price, depth)
          expect(impact).toBeGreaterThanOrEqual(0)
          expect(impact).toBeLessThanOrEqual(1)
        },
      ),
    )
  })
})

describe('calculateEstimatedFillPrice()', () => {
  const sampleBook = [
    { price: 0.65, size: 1000 },
    { price: 0.66, size: 500 },
    { price: 0.67, size: 800 },
    { price: 0.68, size: 2000 },
  ]

  it('returns 0 for zero order size', () => {
    expect(calculateEstimatedFillPrice(0, sampleBook)).toBe(0)
  })

  it('returns 0 for negative order size', () => {
    expect(calculateEstimatedFillPrice(-100, sampleBook)).toBe(0)
  })

  it('returns 0 for empty order book', () => {
    expect(calculateEstimatedFillPrice(100, [])).toBe(0)
  })

  it('returns best price when order fits in first level', () => {
    const result = calculateEstimatedFillPrice(500, sampleBook)
    expect(result).toBe(0.65)
  })

  it('returns weighted average across multiple levels', () => {
    // 1000 shares at 0.65, 500 at 0.66 = (1000*0.65 + 500*0.66) / 1500
    const result = calculateEstimatedFillPrice(1500, sampleBook)
    const expected = (1000 * 0.65 + 500 * 0.66) / 1500
    expect(result).toBeCloseTo(expected, 3)
  })

  it('fills across all levels when order is large', () => {
    // Total book: 1000+500+800+2000 = 4300 shares
    const result = calculateEstimatedFillPrice(4300, sampleBook)
    const totalCost = 1000 * 0.65 + 500 * 0.66 + 800 * 0.67 + 2000 * 0.68
    expect(result).toBeCloseTo(totalCost / 4300, 3)
  })

  it('handles partial fill when order exceeds book depth', () => {
    // Order for 5000 but only 4300 available
    const result = calculateEstimatedFillPrice(5000, sampleBook)
    const totalCost = 1000 * 0.65 + 500 * 0.66 + 800 * 0.67 + 2000 * 0.68
    expect(result).toBeCloseTo(totalCost / 4300, 3)
  })

  it('returns single price for single-level book', () => {
    const result = calculateEstimatedFillPrice(100, [{ price: 0.50, size: 500 }])
    expect(result).toBe(0.50)
  })
})

describe('calculateSlippage()', () => {
  it('returns 0 when fill price equals best price', () => {
    expect(calculateSlippage(0.65, 0.65)).toBe(0)
  })

  it('returns positive slippage when fill price is higher', () => {
    const slippage = calculateSlippage(0.66, 0.65)
    expect(slippage).toBeGreaterThan(0)
    expect(slippage).toBeCloseTo(1.54, 1) // ~1.54%
  })

  it('returns 0 for zero best price', () => {
    expect(calculateSlippage(0.65, 0)).toBe(0)
  })

  it('returns 0 for zero fill price', () => {
    expect(calculateSlippage(0, 0.65)).toBe(0)
  })

  it('returns negative slippage when fill price is lower (better)', () => {
    const slippage = calculateSlippage(0.64, 0.65)
    expect(slippage).toBeLessThan(0)
  })
})
