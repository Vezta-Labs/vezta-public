import { describe, it, expect, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '@/src/mocks/node'
import { api, ApiClientError } from '@/lib/api/client'
import { setAccessToken, getAccessToken } from '@/lib/api/auth'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

describe('api client', () => {
  beforeEach(() => {
    setAccessToken(null)
  })

  describe('auth header injection', () => {
    it('adds Bearer token when authenticated', async () => {
      let capturedAuth: string | null = null
      server.use(
        http.get(`${BASE_URL}/test-auth`, ({ request }) => {
          capturedAuth = request.headers.get('Authorization')
          return HttpResponse.json({ ok: true })
        }),
      )

      setAccessToken('my-secret-token')
      await api.get('/test-auth')
      expect(capturedAuth).toBe('Bearer my-secret-token')
    })

    it('omits Authorization header when not authenticated', async () => {
      let capturedAuth: string | null = null
      server.use(
        http.get(`${BASE_URL}/test-no-auth`, ({ request }) => {
          capturedAuth = request.headers.get('Authorization')
          return HttpResponse.json({ ok: true })
        }),
      )

      await api.get('/test-no-auth')
      expect(capturedAuth).toBeNull()
    })
  })

  describe('JSON response parsing', () => {
    it('parses JSON responses', async () => {
      server.use(
        http.get(`${BASE_URL}/test-json`, () => {
          return HttpResponse.json({ name: 'Alice', age: 30 })
        }),
      )

      const data = await api.get<{ name: string; age: number }>('/test-json')
      expect(data).toEqual({ name: 'Alice', age: 30 })
    })
  })

  describe('204 No Content', () => {
    it('returns undefined for 204 responses', async () => {
      server.use(
        http.delete(`${BASE_URL}/test-delete`, () => {
          return new HttpResponse(null, { status: 204 })
        }),
      )

      const result = await api.delete('/test-delete')
      expect(result).toBeUndefined()
    })
  })

  describe('error handling', () => {
    it('throws ApiClientError for non-ok responses', async () => {
      server.use(
        http.get(`${BASE_URL}/test-error`, () => {
          return HttpResponse.json(
            { statusCode: 404, code: 'NOT_FOUND', message: 'Resource not found' },
            { status: 404 },
          )
        }),
      )

      try {
        await api.get('/test-error')
        expect.fail('Should have thrown')
      } catch (err) {
        expect(err).toBeInstanceOf(ApiClientError)
        const error = err as ApiClientError
        expect(error.statusCode).toBe(404)
        expect(error.code).toBe('NOT_FOUND')
        expect(error.message).toBe('Resource not found')
      }
    })

    it('handles non-JSON error responses gracefully', async () => {
      server.use(
        http.get(`${BASE_URL}/test-bad-response`, () => {
          return new HttpResponse('Internal Server Error', {
            status: 500,
            headers: { 'Content-Type': 'text/plain' },
          })
        }),
      )

      try {
        await api.get('/test-bad-response')
        expect.fail('Should have thrown')
      } catch (err) {
        expect(err).toBeInstanceOf(ApiClientError)
        const error = err as ApiClientError
        expect(error.statusCode).toBe(500)
      }
    })
  })

  describe('401 auto-retry with token refresh', () => {
    it('refreshes token and retries on 401', async () => {
      let callCount = 0
      server.use(
        http.get(`${BASE_URL}/test-retry`, () => {
          callCount++
          if (callCount === 1) {
            return HttpResponse.json(
              { statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' },
              { status: 401 },
            )
          }
          return HttpResponse.json({ data: 'success' })
        }),
      )

      const result = await api.get<{ data: string }>('/test-retry')
      expect(callCount).toBe(2)
      expect(result.data).toBe('success')
      // After refresh, token should be set
      expect(getAccessToken()).toBe('mock-refreshed-access-token-xyz')
    })

    it('redirects to login when refresh fails', async () => {
      // Mock the refresh endpoint to return 401 (expired refresh token)
      server.use(
        http.post(`${BASE_URL}/auth/refresh`, () => {
          return HttpResponse.json(
            { statusCode: 401, code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token.' },
            { status: 401 },
          )
        }),
        http.get(`${BASE_URL}/test-refresh-fail`, () => {
          return HttpResponse.json(
            { statusCode: 401, code: 'UNAUTHORIZED', message: 'Unauthorized' },
            { status: 401 },
          )
        }),
      )

      try {
        await api.get('/test-refresh-fail')
        expect.fail('Should have thrown')
      } catch (err) {
        expect(err).toBeInstanceOf(ApiClientError)
        const error = err as ApiClientError
        expect(error.statusCode).toBe(401)
        expect(error.code).toBe('SESSION_EXPIRED')
      }
      // Auth state should be cleared after failed refresh
      expect(getAccessToken()).toBeNull()
    })
  })

  describe('HTTP methods', () => {
    it('sends POST with JSON body', async () => {
      let capturedBody: unknown = null
      server.use(
        http.post(`${BASE_URL}/test-post`, async ({ request }) => {
          capturedBody = await request.json()
          return HttpResponse.json({ id: 1 })
        }),
      )

      const result = await api.post<{ id: number }>('/test-post', { name: 'test' })
      expect(result.id).toBe(1)
      expect(capturedBody).toEqual({ name: 'test' })
    })

    it('sends PUT with JSON body', async () => {
      let capturedBody: unknown = null
      server.use(
        http.put(`${BASE_URL}/test-put`, async ({ request }) => {
          capturedBody = await request.json()
          return HttpResponse.json({ updated: true })
        }),
      )

      const result = await api.put<{ updated: boolean }>('/test-put', { name: 'updated' })
      expect(result.updated).toBe(true)
      expect(capturedBody).toEqual({ name: 'updated' })
    })

    it('sends PATCH with JSON body', async () => {
      let capturedBody: unknown = null
      server.use(
        http.patch(`${BASE_URL}/test-patch`, async ({ request }) => {
          capturedBody = await request.json()
          return HttpResponse.json({ patched: true })
        }),
      )

      const result = await api.patch<{ patched: boolean }>('/test-patch', { field: 'value' })
      expect(result.patched).toBe(true)
      expect(capturedBody).toEqual({ field: 'value' })
    })

    it('sends GET with query params', async () => {
      let capturedUrl = ''
      server.use(
        http.get(`${BASE_URL}/test-params`, ({ request }) => {
          capturedUrl = request.url
          return HttpResponse.json({ ok: true })
        }),
      )

      await api.get('/test-params', { params: { page: 2, active: true } })
      const url = new URL(capturedUrl)
      expect(url.searchParams.get('page')).toBe('2')
      expect(url.searchParams.get('active')).toBe('true')
    })

    it('skips undefined query params', async () => {
      let capturedUrl = ''
      server.use(
        http.get(`${BASE_URL}/test-undef-params`, ({ request }) => {
          capturedUrl = request.url
          return HttpResponse.json({ ok: true })
        }),
      )

      await api.get('/test-undef-params', {
        params: { page: 1, filter: undefined },
      })
      const url = new URL(capturedUrl)
      expect(url.searchParams.get('page')).toBe('1')
      expect(url.searchParams.has('filter')).toBe(false)
    })
  })
})
