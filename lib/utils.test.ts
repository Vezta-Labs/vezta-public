import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import {
  cn,
  formatUsd,
  formatUsdExact,
  formatPercent,
  formatPnlPercent,
  formatPrice,
  shortenAddress,
  timeAgo,
  getChainDisplayName,
} from '@/lib/utils'

describe('cn()', () => {
  it('merges multiple class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('base', false && 'hidden', 'visible')).toBe('base visible')
  })

  it('resolves tailwind conflicts (last wins)', () => {
    const result = cn('p-4', 'p-2')
    expect(result).toBe('p-2')
  })

  it('resolves tailwind color conflicts', () => {
    const result = cn('text-red-500', 'text-blue-500')
    expect(result).toBe('text-blue-500')
  })

  it('handles undefined and null inputs', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar')
  })

  it('returns empty string for no inputs', () => {
    expect(cn()).toBe('')
  })
})

describe('formatUsd()', () => {
  it('formats millions with M suffix', () => {
    expect(formatUsd(1_200_000)).toBe('$1.2M')
  })

  it('formats exact million', () => {
    expect(formatUsd(1_000_000)).toBe('$1.0M')
  })

  it('formats thousands with K suffix', () => {
    expect(formatUsd(1_200)).toBe('$1.2K')
  })

  it('formats exact thousand', () => {
    expect(formatUsd(1_000)).toBe('$1.0K')
  })

  it('formats values >= 1 with two decimal places', () => {
    expect(formatUsd(42)).toBe('$42.00')
  })

  it('formats zero', () => {
    expect(formatUsd(0)).toBe('$0')
  })

  it('formats fractional values >= 1 with decimals', () => {
    expect(formatUsd(5.75)).toBe('$5.75')
  })

  it('formats small fractional values with up to 4 decimals', () => {
    expect(formatUsd(0.42)).toBe('$0.42')
  })

  it('formats tiny values with up to 4 decimals', () => {
    expect(formatUsd(0.0042)).toBe('$0.0042')
  })

  it('formats values just below 1000 with decimals', () => {
    expect(formatUsd(999)).toBe('$999.00')
  })
})

describe('formatUsdExact()', () => {
  it('always shows 2 decimal places', () => {
    expect(formatUsdExact(1.2)).toBe('$1.20')
  })

  it('formats whole numbers with .00', () => {
    expect(formatUsdExact(100)).toBe('$100.00')
  })

  it('rounds to 2 decimal places', () => {
    expect(formatUsdExact(1.999)).toBe('$2.00')
  })

  it('formats zero', () => {
    expect(formatUsdExact(0)).toBe('$0.00')
  })

  it('formats negative values', () => {
    expect(formatUsdExact(-5.5)).toBe('-$5.50')
  })
})

describe('formatPercent()', () => {
  it('prepends + for positive values', () => {
    expect(formatPercent(1.0)).toBe('+100.0%')
  })

  it('prepends - for negative values', () => {
    expect(formatPercent(-1.0)).toBe('-100.0%')
  })

  it('shows +0.0% for zero', () => {
    expect(formatPercent(0)).toBe('+0.0%')
  })

  it('formats with 1 decimal place', () => {
    expect(formatPercent(0.1234)).toBe('+12.3%')
  })

  it('handles decimal input (0.07 = 7%)', () => {
    expect(formatPercent(0.07)).toBe('+7.0%')
  })
})

describe('formatPnlPercent()', () => {
  it('prepends + for positive raw percentages', () => {
    expect(formatPnlPercent(12.5)).toBe('+12.5%')
  })

  it('prepends - for negative raw percentages', () => {
    expect(formatPnlPercent(-2.778)).toBe('-2.8%')
  })

  it('shows +0.0% for zero', () => {
    expect(formatPnlPercent(0)).toBe('+0.0%')
  })

  it('handles null/undefined', () => {
    expect(formatPnlPercent(null)).toBe('0.0%')
    expect(formatPnlPercent(undefined)).toBe('0.0%')
  })

  it('does not double-multiply small values', () => {
    expect(formatPnlPercent(0.5)).toBe('+0.5%')
    expect(formatPnlPercent(-0.5)).toBe('-0.5%')
  })
})

describe('formatPrice()', () => {
  it('converts decimal probability to cents', () => {
    expect(formatPrice(0.42)).toBe('42.0\u00A2')
  })

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('0.0\u00A2')
  })

  it('formats 1.0 as 100 cents', () => {
    expect(formatPrice(1)).toBe('100.0\u00A2')
  })

  it('handles small decimal values', () => {
    expect(formatPrice(0.01)).toBe('1.0\u00A2')
  })

  it('shows 2 decimals for sub-cent prices (< 1\u00A2)', () => {
    expect(formatPrice(0.004344)).toBe('0.43\u00A2')
  })

  it('shows 1 decimal for prices >= 1\u00A2', () => {
    expect(formatPrice(0.42)).toBe('42.0\u00A2')
    expect(formatPrice(0.015)).toBe('1.5\u00A2')
  })

  // Property-based tests
  it('never returns NaN', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (n) => {
        const result = formatPrice(n)
        expect(result).not.toContain('NaN')
      }),
    )
  })

  it('always ends with the cent sign', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (n) => {
        const result = formatPrice(n)
        expect(result.endsWith('\u00A2')).toBe(true)
      }),
    )
  })

  it('output numeric value is in 0-100 range for inputs 0-1', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (n) => {
        const result = formatPrice(n)
        const numericPart = parseFloat(result.replace('\u00A2', ''))
        expect(numericPart).toBeGreaterThanOrEqual(0)
        expect(numericPart).toBeLessThanOrEqual(100)
      }),
    )
  })
})

describe('shortenAddress()', () => {
  it('shortens a long address to first4...last4', () => {
    expect(shortenAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe(
      '0x12.....5678',
    )
  })

  it('works with short strings', () => {
    expect(shortenAddress('abcdefgh')).toBe('abcd.....efgh')
  })
})

describe('timeAgo()', () => {
  it('formats seconds ago', () => {
    const now = new Date()
    const fiveSecsAgo = new Date(now.getTime() - 5000).toISOString()
    expect(timeAgo(fiveSecsAgo)).toBe('5s ago')
  })

  it('formats minutes ago', () => {
    const now = new Date()
    const fiveMinsAgo = new Date(now.getTime() - 5 * 60 * 1000).toISOString()
    expect(timeAgo(fiveMinsAgo)).toBe('5m ago')
  })

  it('formats hours ago', () => {
    const now = new Date()
    const twoHoursAgo = new Date(
      now.getTime() - 2 * 60 * 60 * 1000,
    ).toISOString()
    expect(timeAgo(twoHoursAgo)).toBe('2h ago')
  })

  it('formats days ago', () => {
    const now = new Date()
    const threeDaysAgo = new Date(
      now.getTime() - 3 * 24 * 60 * 60 * 1000,
    ).toISOString()
    expect(timeAgo(threeDaysAgo)).toBe('3d ago')
  })
})

describe('getChainDisplayName()', () => {
  it('returns "Polygon" for polymarket', () => {
    expect(getChainDisplayName('polymarket')).toBe('Polygon')
  })

  it('returns "Solana" for kalshi', () => {
    expect(getChainDisplayName('kalshi')).toBe('Solana')
  })
})
