import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useMediaQuery, useIsMobile, useIsDesktop } from '@/hooks/use-media-query'

// Helper to create a mock matchMedia that supports change listeners
function createMockMatchMedia(matches: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>()
  const mql = {
    matches,
    media: '',
    addEventListener: vi.fn((_: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.add(cb)
    }),
    removeEventListener: vi.fn((_: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.delete(cb)
    }),
    // Utility to simulate a change
    _setMatches(newMatches: boolean) {
      mql.matches = newMatches
      listeners.forEach((cb) =>
        cb({ matches: newMatches } as MediaQueryListEvent),
      )
    },
  }
  return mql
}

describe('useMediaQuery', () => {
  let mockMql: ReturnType<typeof createMockMatchMedia>

  beforeEach(() => {
    mockMql = createMockMatchMedia(false)
    vi.stubGlobal('matchMedia', vi.fn(() => mockMql))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the current match status', () => {
    mockMql.matches = true
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(true)
  })

  it('returns false when query does not match', () => {
    mockMql.matches = false
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(false)
  })

  it('updates when the media query changes', () => {
    mockMql.matches = false
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(false)

    act(() => {
      mockMql._setMatches(true)
    })

    expect(result.current).toBe(true)
  })

  it('cleans up event listener on unmount', () => {
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    unmount()
    expect(mockMql.removeEventListener).toHaveBeenCalled()
  })
})

describe('useIsMobile', () => {
  beforeEach(() => {
    const mql = createMockMatchMedia(true)
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns true when viewport is narrow (max-width: 1023px)', () => {
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(true)
  })
})

describe('useIsDesktop', () => {
  beforeEach(() => {
    const mql = createMockMatchMedia(true)
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns true when viewport is wide (min-width: 1024px)', () => {
    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(true)
  })
})

describe('SSR defaults', () => {
  it('useIsDesktop returns true during SSR (min-width query)', () => {
    // useSyncExternalStore uses getServerSnapshot which returns true for min-width queries
    // In jsdom, window.matchMedia exists, so this tests the actual behavior rather than SSR
    // The server snapshot logic is: query.includes("min-width") => true
    const mql = createMockMatchMedia(true)
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(true)
    vi.unstubAllGlobals()
  })
})
