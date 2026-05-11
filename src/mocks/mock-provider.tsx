'use client'

import { useEffect, useState, type ReactNode } from 'react'

export function MockProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_API_MOCKING !== 'true') {
      setReady(true)
      return
    }

    let cancelled = false

    // Safety timeout: if MSW hangs, render anyway after 5s so the app
    // isn't permanently blank.  This should never fire in normal operation.
    const timeout = setTimeout(() => {
      if (!cancelled) setReady(true)
    }, 5000)

    import('./browser')
      .then(({ worker }) => worker.start({ onUnhandledRequest: 'bypass' }))
      .then(() => {
        if (!cancelled) {
          clearTimeout(timeout)
          setReady(true)
        }
      })
      .catch((err: unknown) => {
        console.warn('MSW failed to start — falling through to real API', err)
        if (!cancelled) {
          clearTimeout(timeout)
          setReady(true)
        }
      })

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [])

  // Gate rendering until MSW intercepts requests.  Without this, the
  // AuthProvider session restore (refreshAccessToken) fires before the
  // service worker is active and hits the real server — returning 500.
  if (!ready) return null
  return <>{children}</>
}
