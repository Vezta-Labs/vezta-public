import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { usePreviousValue } from '@/hooks/use-previous-value'

describe('usePreviousValue', () => {
  it('returns undefined on first render', () => {
    const { result } = renderHook(() => usePreviousValue(42))
    expect(result.current).toBeUndefined()
  })

  it('returns previous value after rerender with new value', () => {
    const { result, rerender } = renderHook(
      ({ value }) => usePreviousValue(value),
      { initialProps: { value: 1 } },
    )

    // First render — previous is undefined
    expect(result.current).toBeUndefined()

    // Re-render with new value
    rerender({ value: 2 })
    expect(result.current).toBe(1)
  })

  it('tracks multiple consecutive value changes', () => {
    const { result, rerender } = renderHook(
      ({ value }) => usePreviousValue(value),
      { initialProps: { value: 'a' } },
    )

    expect(result.current).toBeUndefined()

    rerender({ value: 'b' })
    expect(result.current).toBe('a')

    rerender({ value: 'c' })
    expect(result.current).toBe('b')

    rerender({ value: 'd' })
    expect(result.current).toBe('c')
  })

  it('works with object values (reference tracking)', () => {
    const obj1 = { x: 1 }
    const obj2 = { x: 2 }

    const { result, rerender } = renderHook(
      ({ value }) => usePreviousValue(value),
      { initialProps: { value: obj1 } },
    )

    expect(result.current).toBeUndefined()

    rerender({ value: obj2 })
    expect(result.current).toBe(obj1)
  })
})
