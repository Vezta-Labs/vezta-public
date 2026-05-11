import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

/** Matches AuthUserDto shape from lib/api/gen/models/AuthUserDto.ts */
const mockUser = {
  id: 'user-001',
  walletAddress: 'google:1234567890',
  displayName: 'TestTrader',
  avatarUrl: null,
  tier: 'pro',
  accountTier: 'pro',
  onboardingComplete: true,
  authMethod: 'google',
  betaAccess: true,
}

export const userHandlers = [
  // POST /api/v1/auth/google — Google authentication
  http.post(`${BASE_URL}/auth/google`, () => {
    return HttpResponse.json({
      accessToken: 'mock-access-token-xyz',
      refreshToken: 'mock-refresh-token-xyz',
      user: mockUser,
      betaAccess: true,
    })
  }),

  // POST /api/v1/auth/refresh — token refresh
  http.post(`${BASE_URL}/auth/refresh`, () => {
    return HttpResponse.json({
      accessToken: 'mock-refreshed-access-token-xyz',
      refreshToken: 'mock-new-refresh-token',
      user: mockUser,
      betaAccess: true,
    })
  }),

  // GET /api/v1/auth/me — current user profile
  http.get(`${BASE_URL}/auth/me`, () => {
    return HttpResponse.json(mockUser)
  }),

  // POST /api/v1/auth/activate-key — activate access key
  http.post(`${BASE_URL}/auth/activate-key`, () => {
    return HttpResponse.json({
      valid: true,
      betaAccess: true,
      referrerAddress: undefined,
    })
  }),

  // POST /api/v1/auth/logout — logout (no content)
  http.post(`${BASE_URL}/auth/logout`, () => {
    return new HttpResponse(null, { status: 204 })
  }),
]