import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import { AuthProvider, useAuth } from '@/providers/auth-provider'
import { http, HttpResponse } from 'msw'
import { server } from '@/src/mocks/node'
import {
  setAccessToken,
  getAccessToken,
} from '@/lib/api/auth'

// Consumer component that displays auth state for testing
function AuthConsumer() {
  const { isAuthenticated, isLoading, logout } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <button data-testid="logout-btn" onClick={logout}>
        Logout
      </button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    setAccessToken(null)
    document.cookie = 'logged_in=; path=/; max-age=0'
    document.cookie = 'refresh_token_fe=; path=/; max-age=0'
  })

  it('starts as not authenticated when no refresh token is available', async () => {
    // No cookies set — refresh should be skipped
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    // After loading finishes, should be not authenticated
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('false')
  })

  it('exposes user as authenticated when token is pre-set', async () => {
    // Set access token directly so restore skips refresh
    setAccessToken('pre-existing-token')

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('true')
  })

  it('ends up unauthenticated when refresh fails on mount', async () => {
    // Simulate returning user with a logged_in cookie but expired refresh token
    document.cookie = 'logged_in=1; path=/'
    server.use(
      http.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'}/auth/refresh`, () => {
        return HttpResponse.json(
          { statusCode: 401, code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token.' },
          { status: 401 },
        )
      }),
    )

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('false')
  })

  it('clears auth state on logout', async () => {
    // Start with a token so restore skips refresh
    setAccessToken('pre-existing-token')

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false')
    })
    expect(screen.getByTestId('authenticated').textContent).toBe('true')

    // Click logout
    await act(async () => {
      screen.getByTestId('logout-btn').click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('false')
    })
    expect(getAccessToken()).toBeNull()
  })
})