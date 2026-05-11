import { describe, it, expect } from 'vitest'
import { buildReferralLink, isValidReferralCode } from '@/lib/referral'

describe('buildReferralLink', () => {
  it('builds correct URL with default invite code', () => {
    const link = buildReferralLink('VEZTA-X7K9')
    expect(link).toBe('https://vezta.io/r/VEZTA-X7K9')
  })

  it('builds correct URL with various code formats', () => {
    expect(buildReferralLink('ABCD1234')).toBe('https://vezta.io/r/ABCD1234')
    expect(buildReferralLink('MYCUSTOMCODE')).toBe('https://vezta.io/r/MYCUSTOMCODE')
    expect(buildReferralLink('A1B2C3')).toBe('https://vezta.io/r/A1B2C3')
  })

  it('handles empty code', () => {
    expect(buildReferralLink('')).toBe('https://vezta.io/r/')
  })

  it('preserves case and special characters in codes', () => {
    expect(buildReferralLink('VEZTA-X7K9')).toBe('https://vezta.io/r/VEZTA-X7K9')
    expect(buildReferralLink('my-code')).toBe('https://vezta.io/r/my-code')
  })

  it('accepts a custom origin', () => {
    expect(buildReferralLink('ABC123', 'http://localhost:3000')).toBe(
      'http://localhost:3000/r/ABC123'
    )
  })

  it('URL structure is correct', () => {
    const link = buildReferralLink('TEST123')
    const url = new URL(link)
    expect(url.protocol).toBe('https:')
    expect(url.hostname).toBe('vezta.io')
    expect(url.pathname).toBe('/r/TEST123')
  })
})

describe('isValidReferralCode', () => {
  it('accepts alphanumeric codes with dashes and underscores', () => {
    expect(isValidReferralCode('abc123')).toBe(true)
    expect(isValidReferralCode('VEZTA-X7K9')).toBe(true)
    expect(isValidReferralCode('my_code')).toBe(true)
  })

  it('rejects codes that are too short or too long', () => {
    expect(isValidReferralCode('ab')).toBe(false)
    expect(isValidReferralCode('a'.repeat(33))).toBe(false)
  })

  it('rejects codes with disallowed characters', () => {
    expect(isValidReferralCode('abc def')).toBe(false)
    expect(isValidReferralCode('abc/def')).toBe(false)
    expect(isValidReferralCode('<script>')).toBe(false)
  })
})
