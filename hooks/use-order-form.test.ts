import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useOrderForm } from './use-order-form'

describe('useOrderForm()', () => {
  const defaultOptions = { balance: 1000 }

  describe('initial state', () => {
    it('starts with empty amount', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      expect(result.current.amount).toBe('')
      expect(result.current.parsedAmount).toBe(0)
    })

    it('starts with side "yes"', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      expect(result.current.side).toBe('yes')
    })

    it('starts with no errors', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      expect(result.current.errors).toEqual({})
    })

    it('starts as invalid (empty amount)', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      expect(result.current.isValid).toBe(false)
    })
  })

  describe('setAmount()', () => {
    it('updates amount string', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('50'))
      expect(result.current.amount).toBe('50')
      expect(result.current.parsedAmount).toBe(50)
    })

    it('clears errors when amount changes', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      // Trigger validation to set errors
      act(() => result.current.validate())
      expect(Object.keys(result.current.errors).length).toBeGreaterThan(0)
      // Setting amount clears errors
      act(() => result.current.setAmount('50'))
      expect(result.current.errors).toEqual({})
    })

    it('handles non-numeric input', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('abc'))
      expect(result.current.parsedAmount).toBe(0)
    })

    it('handles empty string', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('50'))
      act(() => result.current.setAmount(''))
      expect(result.current.parsedAmount).toBe(0)
    })
  })

  describe('setSide()', () => {
    it('updates side to "no"', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setSide('no'))
      expect(result.current.side).toBe('no')
    })

    it('updates side back to "yes"', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setSide('no'))
      act(() => result.current.setSide('yes'))
      expect(result.current.side).toBe('yes')
    })
  })

  describe('validation — amount > 0', () => {
    it('fails with zero amount', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('0'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBe('Amount must be greater than 0')
    })

    it('fails with negative amount', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('-10'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBe('Amount must be greater than 0')
    })

    it('fails with empty amount', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBeDefined()
    })
  })

  describe('validation — amount ≤ balance', () => {
    it('fails when amount exceeds balance', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 100 }))
      act(() => result.current.setAmount('150'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBe('Insufficient balance')
    })

    it('passes when amount equals balance', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 100 }))
      act(() => result.current.setAmount('100'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
    })

    it('passes when amount is below balance', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 100 }))
      act(() => result.current.setAmount('50'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
    })
  })

  describe('validation — minimum amount', () => {
    it('uses default minimum of $1', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 1000 }))
      act(() => result.current.setAmount('0.50'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBe('Minimum amount is $1.00')
    })

    it('respects custom minimum amount', () => {
      const { result } = renderHook(() =>
        useOrderForm({ balance: 1000, minAmount: 10 }),
      )
      act(() => result.current.setAmount('5'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(false)
      expect(result.current.errors.amount).toBe('Minimum amount is $10.00')
    })

    it('passes at exact minimum', () => {
      const { result } = renderHook(() =>
        useOrderForm({ balance: 1000, minAmount: 10 }),
      )
      act(() => result.current.setAmount('10'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
    })
  })

  describe('validation — side is YES/NO', () => {
    it('passes with "yes" side', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('50'))
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
      expect(result.current.errors.side).toBeUndefined()
    })

    it('passes with "no" side', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => {
        result.current.setAmount('50')
        result.current.setSide('no')
      })
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
      expect(result.current.errors.side).toBeUndefined()
    })
  })

  describe('isValid computed property', () => {
    it('is false when amount is 0', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('0'))
      expect(result.current.isValid).toBe(false)
    })

    it('is false when amount exceeds balance', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 100 }))
      act(() => result.current.setAmount('200'))
      expect(result.current.isValid).toBe(false)
    })

    it('is false when amount is below minimum', () => {
      const { result } = renderHook(() =>
        useOrderForm({ balance: 1000, minAmount: 5 }),
      )
      act(() => result.current.setAmount('2'))
      expect(result.current.isValid).toBe(false)
    })

    it('is true for valid amount within balance', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      act(() => result.current.setAmount('50'))
      expect(result.current.isValid).toBe(true)
    })
  })

  describe('reset()', () => {
    it('resets all state to defaults', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))
      // Set some state
      act(() => {
        result.current.setAmount('100')
        result.current.setSide('no')
      })
      // Reset
      act(() => result.current.reset())
      expect(result.current.amount).toBe('')
      expect(result.current.side).toBe('yes')
      expect(result.current.errors).toEqual({})
      expect(result.current.isValid).toBe(false)
    })
  })

  describe('state transitions', () => {
    it('full flow: set amount → set side → validate → submit → reset', () => {
      const { result } = renderHook(() => useOrderForm(defaultOptions))

      // Step 1: Set amount
      act(() => result.current.setAmount('50'))
      expect(result.current.parsedAmount).toBe(50)
      expect(result.current.isValid).toBe(true)

      // Step 2: Switch side
      act(() => result.current.setSide('no'))
      expect(result.current.side).toBe('no')
      expect(result.current.isValid).toBe(true)

      // Step 3: Validate
      let valid: boolean
      act(() => { valid = result.current.validate() })
      expect(valid!).toBe(true)
      expect(result.current.errors).toEqual({})

      // Step 4: Reset after submission
      act(() => result.current.reset())
      expect(result.current.amount).toBe('')
      expect(result.current.side).toBe('yes')
    })

    it('error → fix → valid transition', () => {
      const { result } = renderHook(() => useOrderForm({ balance: 50 }))

      // Enter invalid amount
      act(() => result.current.setAmount('100'))
      expect(result.current.isValid).toBe(false)

      // Validate to see errors
      act(() => result.current.validate())
      expect(result.current.errors.amount).toBe('Insufficient balance')

      // Fix amount
      act(() => result.current.setAmount('25'))
      expect(result.current.errors).toEqual({}) // errors cleared on change
      expect(result.current.isValid).toBe(true)
    })
  })
})
