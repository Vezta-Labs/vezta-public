import { describe, it, expect } from 'vitest'

/**
 * Unit tests for access key input validation logic.
 * The access-key page validates keys as 7-character uppercase alphanumeric strings.
 */

const KEY_LENGTH = 7

/** Mirrors the cleaning logic from the access-key page's handleKeyChange */
function cleanKeyInput(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
}

/** Checks if a key is ready for submission (7 alphanumeric chars) */
function isKeyComplete(key: string): boolean {
  return key.length >= KEY_LENGTH
}

describe('access key input validation', () => {
  describe('cleanKeyInput', () => {
    it('converts lowercase to uppercase', () => {
      expect(cleanKeyInput('vezxxxx')).toBe('VEZXXXX')
      expect(cleanKeyInput('abc1234')).toBe('ABC1234')
    })

    it('strips special characters', () => {
      expect(cleanKeyInput('VEZ-XXX')).toBe('VEZXXX')
      expect(cleanKeyInput('VEZ@#$1')).toBe('VEZ1')
      expect(cleanKeyInput('VEZ XXX')).toBe('VEZXXX')
    })

    it('strips spaces', () => {
      expect(cleanKeyInput('VEZ 123')).toBe('VEZ123')
      expect(cleanKeyInput(' VEZXXXX ')).toBe('VEZXXXX')
    })

    it('truncates to 7 characters', () => {
      expect(cleanKeyInput('VEZXXXXEXTRA')).toBe('VEZXXXX')
      expect(cleanKeyInput('12345678')).toBe('1234567')
    })

    it('preserves valid alphanumeric input', () => {
      expect(cleanKeyInput('VEZXXXX')).toBe('VEZXXXX')
      expect(cleanKeyInput('ABC1234')).toBe('ABC1234')
      expect(cleanKeyInput('0000000')).toBe('0000000')
    })

    it('handles empty input', () => {
      expect(cleanKeyInput('')).toBe('')
    })

    it('handles mixed valid and invalid characters', () => {
      expect(cleanKeyInput('V!E@Z#1$2%3^4')).toBe('VEZ1234')
    })
  })

  describe('isKeyComplete', () => {
    it('returns true for 7-character keys', () => {
      expect(isKeyComplete('VEZXXXX')).toBe(true)
      expect(isKeyComplete('ABC1234')).toBe(true)
    })

    it('returns false for keys shorter than 7 characters', () => {
      expect(isKeyComplete('')).toBe(false)
      expect(isKeyComplete('VEZ')).toBe(false)
      expect(isKeyComplete('VEZXXX')).toBe(false)
    })

    it('returns true for keys longer than 7 characters', () => {
      // After cleaning, keys are capped at 7, but the check is >=
      expect(isKeyComplete('VEZXXXXX')).toBe(true)
    })
  })

  describe('key format validation', () => {
    const validKeyFormat = /^[A-Z0-9]{7}$/

    it('accepts valid 7-char uppercase alphanumeric keys', () => {
      expect(validKeyFormat.test('VEZXXXX')).toBe(true)
      expect(validKeyFormat.test('ABC1234')).toBe(true)
      expect(validKeyFormat.test('0000000')).toBe(true)
      expect(validKeyFormat.test('AAAAAAA')).toBe(true)
    })

    it('rejects keys that are too short', () => {
      expect(validKeyFormat.test('')).toBe(false)
      expect(validKeyFormat.test('VEZ')).toBe(false)
      expect(validKeyFormat.test('VEZXXX')).toBe(false)
    })

    it('rejects keys that are too long', () => {
      expect(validKeyFormat.test('VEZXXXXX')).toBe(false)
      expect(validKeyFormat.test('ABCD12345')).toBe(false)
    })

    it('rejects keys with lowercase letters', () => {
      expect(validKeyFormat.test('vezxxxx')).toBe(false)
      expect(validKeyFormat.test('Vezxxxx')).toBe(false)
    })

    it('rejects keys with special characters', () => {
      expect(validKeyFormat.test('VEZ-XXX')).toBe(false)
      expect(validKeyFormat.test('VEZ XXX')).toBe(false)
      expect(validKeyFormat.test('VEZ@123')).toBe(false)
    })
  })
})

describe('custom referral code validation', () => {
  const customCodeFormat = /^[A-Za-z0-9]{4,12}$/

  it('accepts valid 4-12 char alphanumeric codes', () => {
    expect(customCodeFormat.test('MYCODE')).toBe(true)
    expect(customCodeFormat.test('test')).toBe(true)
    expect(customCodeFormat.test('ABCD')).toBe(true)
    expect(customCodeFormat.test('123456789012')).toBe(true)
  })

  it('rejects codes shorter than 4 chars', () => {
    expect(customCodeFormat.test('')).toBe(false)
    expect(customCodeFormat.test('A')).toBe(false)
    expect(customCodeFormat.test('AB')).toBe(false)
    expect(customCodeFormat.test('ABC')).toBe(false)
  })

  it('rejects codes longer than 12 chars', () => {
    expect(customCodeFormat.test('1234567890123')).toBe(false)
    expect(customCodeFormat.test('ABCDEFGHIJKLM')).toBe(false)
  })

  it('rejects codes with special characters', () => {
    expect(customCodeFormat.test('MY-CODE')).toBe(false)
    expect(customCodeFormat.test('MY CODE')).toBe(false)
    expect(customCodeFormat.test('MY@CODE')).toBe(false)
    expect(customCodeFormat.test('MY_CODE')).toBe(false)
  })
})
