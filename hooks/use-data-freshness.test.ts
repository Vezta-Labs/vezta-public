import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useDataFreshness } from '@/hooks/use-data-freshness'

describe('useDataFreshness', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns false when data is recent', () => {
    const now = Date.now()
    const { result } = renderHook(() => useDataFreshness(now))
    expect(result.current).toBe(false)
  })

  it('returns true after the default threshold (30s) exceeds', () => {
    const now = Date.now()
    const { result } = renderHook(() => useDataFreshness(now))

    // Advance past the 30s threshold + the 1s interval check
    act(() => {
      vi.advanceTimersByTime(31_000)
    })

    expect(result.current).toBe(true)
  })

  it('respects a custom staleThresholdMs', () => {
    const now = Date.now()
    const { result } = renderHook(() => useDataFreshness(now, 5000))

    // Still fresh after 4 seconds
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(result.current).toBe(false)

    // Stale after 6 seconds (past 5s threshold, checked at next interval)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(result.current).toBe(true)
  })

  it('resets to fresh when lastUpdated changes', () => {
    let lastUpdated = Date.now()
    const { result, rerender } = renderHook(
      ({ ts }) => useDataFreshness(ts),
      { initialProps: { ts: lastUpdated } },
    )

    // Make stale
    act(() => {
      vi.advanceTimersByTime(31_000)
    })
    expect(result.current).toBe(true)

    // Update lastUpdated to now (simulating fresh data arrival)
    lastUpdated = Date.now()
    rerender({ ts: lastUpdated })

    // After one interval tick, it should be fresh again
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(result.current).toBe(false)
  })

  it('cleans up the interval on unmount', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    const now = Date.now()
    const { unmount } = renderHook(() => useDataFreshness(now))

    unmount()
    expect(clearIntervalSpy).toHaveBeenCalled()
    clearIntervalSpy.mockRestore()
  })
})
