import { describe, it, expect } from 'vitest'
import { formatUsd } from '@/lib/utils'

describe('formatUsd (rewards points/currency display)', () => {
  it('formats values under $1,000 with two decimal places', () => {
    expect(formatUsd(0)).toBe('$0')
    expect(formatUsd(42)).toBe('$42.00')
    expect(formatUsd(999)).toBe('$999.00')
  })

  it('formats values >= $1,000 with K suffix', () => {
    expect(formatUsd(1000)).toBe('$1.0K')
    expect(formatUsd(1840)).toBe('$1.8K')
    // 12450 / 1000 = 12.45 → toFixed(1) = "12.4" due to JS float rounding
    expect(formatUsd(12450)).toBe('$12.4K')
    expect(formatUsd(12500)).toBe('$12.5K')
    expect(formatUsd(50000)).toBe('$50.0K')
    expect(formatUsd(999999)).toBe('$1000.0K')
  })

  it('formats values >= $1,000,000 with M suffix', () => {
    expect(formatUsd(1000000)).toBe('$1.0M')
    expect(formatUsd(2500000)).toBe('$2.5M')
    expect(formatUsd(10000000)).toBe('$10.0M')
  })

  it('handles typical rewards data values', () => {
    // referralEarnings
    expect(formatUsd(1840)).toBe('$1.8K')
    // volume
    expect(formatUsd(4200)).toBe('$4.2K')
    // fees saved
    expect(formatUsd(1425)).toBe('$1.4K')
  })
})

describe('number formatting for rewards display', () => {
  it('toLocaleString formats points correctly', () => {
    expect((12450).toLocaleString()).toBe('12,450')
    expect((0).toLocaleString()).toBe('0')
    expect((1000000).toLocaleString()).toBe('1,000,000')
  })

  it('percentage calculations for tier progress', () => {
    // tierProgress is a 0-1 ratio from the API; multiply by 100 for CSS width
    const tierProgress = 0.62
    expect(`${tierProgress * 100}%`).toBe('62%')
  })

  it('rate to percentage conversion', () => {
    const rate = 0.2
    expect((rate * 100).toFixed(0)).toBe('20')

    const rate2 = 0.03
    expect((rate2 * 100).toFixed(0)).toBe('3')
  })

  it('progress percentage calculation (capped at 100)', () => {
    const calcProgress = (progress: number, target: number) =>
      Math.min((progress / target) * 100, 100)

    expect(calcProgress(1, 1)).toBe(100)
    expect(calcProgress(320, 500)).toBe(64)
    expect(calcProgress(3200, 5000)).toBe(64)
    expect(calcProgress(7, 7)).toBe(100)
    // Over target should cap at 100
    expect(calcProgress(10, 5)).toBe(100)
  })
})
