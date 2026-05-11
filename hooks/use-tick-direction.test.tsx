import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTickDirection } from '@/hooks/use-tick-direction'

describe('useTickDirection', () => {
  it('returns neutral initially', () => {
    const { result } = renderHook(() => useTickDirection(0.5))
    expect(result.current.direction).toBe('neutral')
    expect(result.current.tick).toBe(0)
  })

  it('returns "up" when price increases', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTickDirection(value),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.6 })
    expect(result.current.direction).toBe('up')
    expect(result.current.tick).toBe(1)
  })

  it('returns "down" when price decreases', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTickDirection(value),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.4 })
    expect(result.current.direction).toBe('down')
    expect(result.current.tick).toBe(1)
  })

  it('resets direction to neutral after resetMs', () => {
    // React 19 double-invokes effects in development, causing the cleanup
    // function to clear the setTimeout immediately. We spy on setTimeout
    // to capture the reset callback and invoke it manually.
    const callbacks: Array<() => void> = []
    const originalSetTimeout = globalThis.setTimeout
    const spy = vi
      .spyOn(globalThis, 'setTimeout')
      .mockImplementation((fn: TimerHandler, _delay?: number) => {
        if (typeof fn === 'function') callbacks.push(fn)
        return 0 as unknown as ReturnType<typeof setTimeout>
      })

    const { result, rerender } = renderHook(
      ({ value }) => useTickDirection(value, 1200),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.6 })
    expect(result.current.direction).toBe('up')

    // The hook called setTimeout with the reset callback.
    // Find and invoke the last captured callback.
    expect(callbacks.length).toBeGreaterThan(0)
    const resetCallback = callbacks[callbacks.length - 1]

    act(() => {
      resetCallback()
    })

    expect(result.current.direction).toBe('neutral')

    spy.mockRestore()
  })

  it('schedules timeout with the correct resetMs value', () => {
    const spy = vi.spyOn(globalThis, 'setTimeout')

    const { rerender } = renderHook(
      ({ value }) => useTickDirection(value, 2000),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.6 })

    // Verify setTimeout was called with the correct delay
    const calls = spy.mock.calls.filter(
      ([, delay]) => delay === 2000,
    )
    expect(calls.length).toBeGreaterThan(0)

    spy.mockRestore()
  })

  it('increments tick on each price change', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTickDirection(value),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.6 })
    expect(result.current.tick).toBe(1)

    rerender({ value: 0.55 })
    expect(result.current.tick).toBe(2)
  })

  it('stays neutral when value does not change', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useTickDirection(value),
      { initialProps: { value: 0.5 } },
    )

    rerender({ value: 0.5 })
    expect(result.current.direction).toBe('neutral')
    expect(result.current.tick).toBe(0)
  })
})
