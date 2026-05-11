import { describe, it, expect, vi } from 'vitest'
import { ApiClientError } from '@/lib/api/client'
import { getErrorMessage, handleApiError, onMutationError } from '@/lib/api/errors'

vi.mock('@/lib/toast', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

describe('ApiClientError', () => {
  it('constructs with statusCode, code, and message', () => {
    const error = new ApiClientError(404, 'NOT_FOUND', 'Market not found')
    expect(error.statusCode).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(error.message).toBe('Market not found')
  })

  it('extends Error', () => {
    const error = new ApiClientError(500, 'INTERNAL_ERROR', 'Server error')
    expect(error).toBeInstanceOf(Error)
    expect(error).toBeInstanceOf(ApiClientError)
  })

  it('has name set to "ApiClientError"', () => {
    const error = new ApiClientError(400, 'VALIDATION_ERROR', 'Bad input')
    expect(error.name).toBe('ApiClientError')
  })

  it('supports undefined code', () => {
    const error = new ApiClientError(500, undefined, 'Unknown error')
    expect(error.code).toBeUndefined()
  })
})

describe('getErrorMessage()', () => {
  it('returns user-friendly message for known API error codes', () => {
    const error = new ApiClientError(401, 'UNAUTHORIZED', 'Unauthorized')
    expect(getErrorMessage(error)).toBe(
      'You must be signed in to do this.',
    )
  })

  it('returns user-friendly message for INSUFFICIENT_BALANCE', () => {
    const error = new ApiClientError(400, 'INSUFFICIENT_BALANCE', 'Not enough funds')
    expect(getErrorMessage(error)).toBe(
      'Insufficient balance to place this order.',
    )
  })

  it('falls back to error.message for unknown API error codes', () => {
    const error = new ApiClientError(422, 'SOME_NEW_CODE', 'Something specific happened')
    expect(getErrorMessage(error)).toBe('Something specific happened')
  })

  it('falls back to error.message for ApiClientError with no code', () => {
    const error = new ApiClientError(500, undefined, 'Server blew up')
    expect(getErrorMessage(error)).toBe('Server blew up')
  })

  it('returns message from generic Error instances', () => {
    const error = new Error('Network failure')
    expect(getErrorMessage(error)).toBe('Network failure')
  })

  it('returns default message for non-Error values', () => {
    expect(getErrorMessage('some string')).toBe('An unexpected error occurred.')
    expect(getErrorMessage(42)).toBe('An unexpected error occurred.')
    expect(getErrorMessage(null)).toBe('An unexpected error occurred.')
    expect(getErrorMessage(undefined)).toBe('An unexpected error occurred.')
  })

  it('maps RATE_LIMITED to friendly message', () => {
    const error = new ApiClientError(429, 'RATE_LIMITED', 'Rate limited')
    expect(getErrorMessage(error)).toBe('Too many requests. Please wait a moment.')
  })

  it('maps TOKEN_EXPIRED to friendly message', () => {
    const error = new ApiClientError(401, 'TOKEN_EXPIRED', 'Token expired')
    expect(getErrorMessage(error)).toBe(
      'Your session has expired. Please sign in again.',
    )
  })

  it('maps WALLET_NOT_READY to friendly message', () => {
    const error = new ApiClientError(503, 'WALLET_NOT_READY', 'Your trading wallet is being set up.')
    expect(getErrorMessage(error)).toBe(
      'Your trading wallet is being set up. Please try again in a moment.',
    )
  })

  it('prefers server message for ORDER_EXECUTION_FAILED', () => {
    const error = new ApiClientError(500, 'ORDER_EXECUTION_FAILED', 'Order execution failed: Simulation failed. Message: Transaction simulation failed: Error processing Instruction 2: custom program error: 0x1.')
    expect(getErrorMessage(error)).toBe(
      'Order execution failed: Simulation failed. Message: Transaction simulation failed: Error processing Instruction 2: custom program error: 0x1.',
    )
  })
})

describe('handleApiError()', () => {
  it('calls toast.error with the error message', async () => {
    const { toast } = await import('@/lib/toast')
    const error = new ApiClientError(401, 'UNAUTHORIZED', 'Unauthorized')
    handleApiError(error)
    expect(toast.error).toHaveBeenCalledWith(
      'You must be signed in to do this.',
    )
  })
})

describe('onMutationError()', () => {
  it('delegates to handleApiError', async () => {
    const { toast } = await import('@/lib/toast')
    vi.mocked(toast.error).mockClear()
    const error = new ApiClientError(400, 'MARKET_CLOSED', 'Market closed')
    onMutationError(error)
    expect(toast.error).toHaveBeenCalledWith(
      'This market has been resolved and is no longer tradeable.',
    )
  })
})
