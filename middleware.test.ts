import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from '@/proxy'

function createRequest(path: string, options?: { cookies?: Record<string, string> }) {
  const url = new URL(path, 'http://localhost:3000')
  const req = new NextRequest(url)
  if (options?.cookies) {
    for (const [name, value] of Object.entries(options.cookies)) {
      req.cookies.set(name, value)
    }
  }
  return req
}

describe('proxy', () => {
  describe('protected routes without auth', () => {
    const protectedPaths = ['/terminal', '/discover', '/monitor', '/portfolio', '/settings', '/copy', '/rewards']

    it.each(protectedPaths)(
      'redirects %s to /login with redirect param when no cookie',
      (path) => {
        const req = createRequest(path)
        const res = proxy(req)
        const location = res.headers.get('location')!
        const redirectUrl = new URL(location)
        expect(redirectUrl.pathname).toBe('/login')
        expect(redirectUrl.searchParams.get('redirect')).toBe(path)
      },
    )

    it('redirects nested protected routes (e.g. /portfolio/history)', () => {
      const req = createRequest('/portfolio/history')
      const res = proxy(req)
      const location = res.headers.get('location')!
      const redirectUrl = new URL(location)
      expect(redirectUrl.pathname).toBe('/login')
      expect(redirectUrl.searchParams.get('redirect')).toBe('/portfolio/history')
    })
  })

  describe('protected routes with auth but no beta access', () => {
    const protectedPaths = ['/terminal', '/discover', '/monitor', '/portfolio', '/settings', '/copy', '/rewards']

    it.each(protectedPaths)(
      'redirects %s to /access-key when logged_in but no beta_access',
      (path) => {
        const req = createRequest(path, {
          cookies: { logged_in: '1' },
        })
        const res = proxy(req)
        const location = res.headers.get('location')!
        const redirectUrl = new URL(location)
        expect(redirectUrl.pathname).toBe('/access-key')
      },
    )
  })

  describe('protected routes with full access', () => {
    const protectedPaths = ['/terminal', '/discover', '/monitor', '/portfolio', '/settings', '/copy', '/rewards']

    it.each(protectedPaths)('allows %s through when both cookies present', (path) => {
      const req = createRequest(path, {
        cookies: { logged_in: '1', beta_access: '1' },
      })
      const res = proxy(req)
      expect(res.headers.get('location')).toBeNull()
    })
  })

  describe('/login redirects authenticated+beta users away', () => {
    it('redirects /login to /terminal when logged in with beta access', () => {
      const req = createRequest('/login', {
        cookies: { logged_in: '1', beta_access: '1' },
      })
      const res = proxy(req)
      const location = res.headers.get('location')!
      const redirectUrl = new URL(location)
      expect(redirectUrl.pathname).toBe('/terminal')
    })

    it('allows /login through when not authenticated', () => {
      const req = createRequest('/login')
      const res = proxy(req)
      expect(res.headers.get('location')).toBeNull()
    })
  })

  describe('/access-key routing', () => {
    it('redirects to /login when not authenticated', () => {
      const req = createRequest('/access-key')
      const res = proxy(req)
      const location = res.headers.get('location')!
      const redirectUrl = new URL(location)
      expect(redirectUrl.pathname).toBe('/login')
      expect(redirectUrl.searchParams.get('redirect')).toBe('/access-key')
    })

    it('redirects to /terminal when logged in with beta access', () => {
      const req = createRequest('/access-key', {
        cookies: { logged_in: '1', beta_access: '1' },
      })
      const res = proxy(req)
      const location = res.headers.get('location')!
      const redirectUrl = new URL(location)
      expect(redirectUrl.pathname).toBe('/terminal')
    })

    it('allows through when logged in without beta access', () => {
      const req = createRequest('/access-key', {
        cookies: { logged_in: '1' },
      })
      const res = proxy(req)
      expect(res.headers.get('location')).toBeNull()
    })
  })

  describe('public routes', () => {
    const publicPaths = [
      '/',
      '/waitlist',
      '/ref/abc123',
    ]

    it.each(publicPaths)('always passes through %s', (path) => {
      // Without cookie
      const req1 = createRequest(path)
      const res1 = proxy(req1)
      expect(res1.headers.get('location')).toBeNull()

      // With cookie
      const req2 = createRequest(path, {
        cookies: { logged_in: '1' },
      })
      const res2 = proxy(req2)
      expect(res2.headers.get('location')).toBeNull()
    })
  })
})