import { describe, it, expect, beforeEach } from 'vitest'
import {
  getAccessToken,
  setAccessToken,
  isAuthenticated,
  onAuthChange,
  setBetaAccess,
  logout,
  handleSessionExpired,
} from '@/lib/api/auth'

// These tests only cover the synchronous in-memory functions.
// The network functions (googleAuth, activateKey, refreshAccessToken)
// are tested via MSW integration tests.

describe('auth token management', () => {
  beforeEach(() => {
    setAccessToken(null)
  })

  describe('setAccessToken / getAccessToken', () => {
    it('stores and retrieves an access token', () => {
      setAccessToken('my-token')
      expect(getAccessToken()).toBe('my-token')
    })

    it('returns null when no token is set', () => {
      expect(getAccessToken()).toBeNull()
    })

    it('clears token when set to null', () => {
      setAccessToken('my-token')
      setAccessToken(null)
      expect(getAccessToken()).toBeNull()
    })
  })

  describe('isAuthenticated', () => {
    it('returns true when token is set', () => {
      setAccessToken('my-token')
      expect(isAuthenticated()).toBe(true)
    })

    it('returns false when token is null', () => {
      expect(isAuthenticated()).toBe(false)
    })
  })

  describe('onAuthChange', () => {
    it('calls listener when token changes to authenticated', () => {
      const listener = vi.fn()
      onAuthChange(listener)
      setAccessToken('new-token')
      expect(listener).toHaveBeenCalledWith(true, undefined)
    })

    it('calls listener when token is cleared', () => {
      setAccessToken('initial-token')
      const listener = vi.fn()
      onAuthChange(listener)
      setAccessToken(null)
      expect(listener).toHaveBeenCalledWith(false, undefined)
    })

    it('returns an unsubscribe function', () => {
      const listener = vi.fn()
      const unsubscribe = onAuthChange(listener)
      unsubscribe()
      setAccessToken('another-token')
      expect(listener).not.toHaveBeenCalled()
    })

    it('notifies multiple listeners', () => {
      const listener1 = vi.fn()
      const listener2 = vi.fn()
      onAuthChange(listener1)
      onAuthChange(listener2)
      setAccessToken('tok')
      expect(listener1).toHaveBeenCalledWith(true, undefined)
      expect(listener2).toHaveBeenCalledWith(true, undefined)
    })
  })

  describe('setBetaAccess', () => {
    it('sets the beta_access cookie to 1', () => {
      setBetaAccess(true)
      expect(document.cookie).toContain('beta_access=1')
    })

    it('clears the beta_access cookie when false', () => {
      setBetaAccess(true)
      expect(document.cookie).toContain('beta_access=1')
      setBetaAccess(false)
      expect(document.cookie).not.toContain('beta_access=1')
    })
  })

  describe('logout', () => {
    it('clears the access token', async () => {
      setAccessToken('active-token')
      await logout()
      expect(getAccessToken()).toBeNull()
      expect(isAuthenticated()).toBe(false)
    })
  })

  describe('handleSessionExpired', () => {
    it('clears access token', () => {
      setAccessToken('active-token')
      handleSessionExpired()
      expect(getAccessToken()).toBeNull()
      expect(isAuthenticated()).toBe(false)
    })

    it('clears persisted refresh token', () => {
      document.cookie = 'refresh_token_fe=test-token; path=/'
      handleSessionExpired()
      expect(document.cookie).not.toContain('refresh_token_fe=test-token')
    })

    it('clears marker cookies', () => {
      document.cookie = 'logged_in=1; path=/'
      document.cookie = 'beta_access=1; path=/'
      setBetaAccess(true)

      handleSessionExpired()

      expect(document.cookie).not.toContain('beta_access=1')
      expect(document.cookie).not.toContain('logged_in=1')
    })
  })
})