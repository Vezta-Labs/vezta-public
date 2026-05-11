import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { ShortDurationEmptyState } from '../short-duration-empty-state'

describe('ShortDurationEmptyState', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the next 15-min boundary countdown', () => {
    // Pin to 12:42:30 UTC — next 15-min boundary is 12:45:00, 2:30 away
    vi.setSystemTime(new Date('2026-05-05T12:42:30Z'))

    render(<ShortDurationEmptyState durationType="SHORT_15M" />)

    expect(screen.getByText('Next 15-min market in')).toBeDefined()
    expect(screen.getByText('02:30')).toBeDefined()
  })

  it('renders the next 5-min boundary countdown', () => {
    vi.setSystemTime(new Date('2026-05-05T12:42:30Z'))

    render(<ShortDurationEmptyState durationType="SHORT_5M" />)

    expect(screen.getByText('Next 5-min market in')).toBeDefined()
    // Next 5-min boundary is 12:45:00 — 2:30 away
    expect(screen.getByText('02:30')).toBeDefined()
  })

  it('updates the countdown every second', () => {
    vi.setSystemTime(new Date('2026-05-05T12:42:30Z'))
    render(<ShortDurationEmptyState durationType="SHORT_15M" />)
    expect(screen.getByText('02:30')).toBeDefined()

    act(() => {
      vi.advanceTimersByTime(5_000)
    })

    expect(screen.getByText('02:25')).toBeDefined()
  })
})
