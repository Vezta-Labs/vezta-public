import { describe, it, expect } from 'vitest'
import {
  getPnlColor,
  formatPnlDisplay,
  getPnlStatus,
  formatPnlUsd,
} from './pnl-helpers'

describe('getPnlColor()', () => {
  it('returns text-success for positive PnL', () => {
    expect(getPnlColor(100)).toBe('text-success')
  })

  it('returns text-success for small positive PnL', () => {
    expect(getPnlColor(0.01)).toBe('text-success')
  })

  it('returns text-destructive for negative PnL', () => {
    expect(getPnlColor(-50)).toBe('text-destructive')
  })

  it('returns text-destructive for small negative PnL', () => {
    expect(getPnlColor(-0.01)).toBe('text-destructive')
  })

  it('returns text-muted-foreground for zero PnL', () => {
    expect(getPnlColor(0)).toBe('text-muted-foreground')
  })

  it('returns text-success for large profit', () => {
    expect(getPnlColor(1000000)).toBe('text-success')
  })

  it('returns text-destructive for large loss', () => {
    expect(getPnlColor(-1000000)).toBe('text-destructive')
  })
})

describe('formatPnlDisplay()', () => {
  it('formats positive PnL correctly', () => {
    const result = formatPnlDisplay(150.50, 12.5)
    expect(result.text).toBe('+$150.50')
    expect(result.percentText).toBe('+12.5%')
    expect(result.color).toBe('text-success')
    expect(result.sign).toBe('+')
  })

  it('formats negative PnL correctly', () => {
    const result = formatPnlDisplay(-75.25, -8.3)
    expect(result.text).toBe('-$75.25')
    expect(result.percentText).toBe('-8.3%')
    expect(result.color).toBe('text-destructive')
    expect(result.sign).toBe('-')
  })

  it('formats zero PnL correctly', () => {
    const result = formatPnlDisplay(0, 0)
    expect(result.text).toBe('$0.00')
    expect(result.percentText).toBe('0.0%')
    expect(result.color).toBe('text-muted-foreground')
    expect(result.sign).toBe('')
  })

  it('formats large profit with commas', () => {
    const result = formatPnlDisplay(12500.75, 25.3)
    expect(result.text).toBe('+$12,500.75')
    expect(result.percentText).toBe('+25.3%')
  })

  it('formats large loss with commas', () => {
    const result = formatPnlDisplay(-5000, -15.2)
    expect(result.text).toBe('-$5,000.00')
    expect(result.percentText).toBe('-15.2%')
  })

  it('handles fractional percentages', () => {
    const result = formatPnlDisplay(10, 0.5)
    expect(result.percentText).toBe('+0.5%')
  })
})

describe('getPnlStatus()', () => {
  it('returns profit for positive value', () => {
    expect(getPnlStatus(100)).toBe('profit')
  })

  it('returns loss for negative value', () => {
    expect(getPnlStatus(-50)).toBe('loss')
  })

  it('returns breakeven for zero', () => {
    expect(getPnlStatus(0)).toBe('breakeven')
  })

  it('returns profit for very small positive', () => {
    expect(getPnlStatus(0.001)).toBe('profit')
  })

  it('returns loss for very small negative', () => {
    expect(getPnlStatus(-0.001)).toBe('loss')
  })
})

describe('formatPnlUsd()', () => {
  it('formats positive value with + sign', () => {
    expect(formatPnlUsd(100)).toBe('+$100.00')
  })

  it('formats negative value with - sign', () => {
    expect(formatPnlUsd(-50)).toBe('-$50.00')
  })

  it('formats zero without sign', () => {
    expect(formatPnlUsd(0)).toBe('$0.00')
  })

  it('formats with 2 decimal places', () => {
    expect(formatPnlUsd(123.456)).toBe('+$123.46')
  })

  it('formats large values with commas', () => {
    expect(formatPnlUsd(1234567.89)).toBe('+$1,234,567.89')
  })

  it('formats negative large values with commas', () => {
    expect(formatPnlUsd(-9876.54)).toBe('-$9,876.54')
  })

  it('formats small decimal values', () => {
    expect(formatPnlUsd(0.01)).toBe('+$0.01')
  })
})
