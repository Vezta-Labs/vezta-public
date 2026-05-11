import { describe, it, expect } from 'vitest'
import { pickSlogan } from '@/lib/share-card/slogans'
import type { Tier } from '@/lib/share-card/tier'

describe('pickSlogan()', () => {
  it('returns a slogan from the matching tier list', () => {
    const slogan = pickSlogan('STRONG', 0)
    expect(slogan.length).toBeGreaterThan(0)
    expect(slogan).toBe('Strong conviction.')
  })

  it('rotates deterministically with seed', () => {
    const a = pickSlogan('STRONG', 0)
    const b = pickSlogan('STRONG', 1)
    expect(a).not.toBe(b)
  })

  it('wraps modulo around the list length', () => {
    const a = pickSlogan('STRONG', 0)
    const b = pickSlogan('STRONG', 5)
    expect(a).toBe(b)
  })

  it('handles negative seeds without going out of range', () => {
    const tiers: Tier[] = ['LEGENDARY', 'STRONG', 'SOLID', 'NEUTRAL', 'ROUGH']
    for (const tier of tiers) {
      const slogan = pickSlogan(tier, -7)
      expect(slogan.length).toBeGreaterThan(0)
    }
  })

  it('falls back to provided string when tier list is empty', () => {
    // @ts-expect-error — exercising the empty-list branch
    expect(pickSlogan('UNKNOWN', 0, 'fallback')).toBe('fallback')
    // @ts-expect-error — empty fallback
    expect(pickSlogan('UNKNOWN', 0)).toBe('')
  })
})
