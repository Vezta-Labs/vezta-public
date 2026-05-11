"use client"

import { useState, useCallback, useRef } from "react"
import { useGoogleLogin } from "@react-oauth/google"
import { googleAuth, type AuthUser } from "@/lib/api/auth"

type GoogleAuthState = "idle" | "loading" | "success" | "error"

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""

export function useGoogleAuth() {
  const [state, setState] = useState<GoogleAuthState>("idle")
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [betaAccess, setBetaAccessState] = useState<boolean | null>(null)
  const resolveRef = useRef<((user: AuthUser) => void) | null>(null)
  const rejectRef = useRef<((error: Error) => void) | null>(null)

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const response = await googleAuth({
          accessToken: tokenResponse.access_token,
        })
        setState("success")
        setUser(response.user)
        setBetaAccessState(!!response.betaAccess)
        resolveRef.current?.(response.user)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Google authentication failed"
        setState("error")
        setError(message)
        rejectRef.current?.(err instanceof Error ? err : new Error(message))
      }
    },
    onError: (errorResponse) => {
      const message = errorResponse.error_description || "Google login cancelled"
      setState("error")
      setError(message)
      rejectRef.current?.(new Error(message))
    },
    onNonOAuthError: () => {
      // User closed popup without completing
      setState("idle")
      rejectRef.current?.(new Error("Login cancelled"))
    },
    flow: "implicit",
    scope: "openid email profile",
  })

  const loginWithGoogle = useCallback((): Promise<AuthUser> => {
    if (!GOOGLE_CLIENT_ID) {
      const message = "Google login is not configured on this environment."
      setState("error")
      setError(message)
      return Promise.reject(new Error(message))
    }

    setState("loading")
    setError(null)

    return new Promise<AuthUser>((resolve, reject) => {
      // Watchdog: if the GIS popup is silently blocked (third-party cookies
      // disabled, popup-blocker, Brave shields), `useGoogleLogin().login()`
      // invokes none of its callbacks — the spinner would otherwise hang
      // forever. After 60s, surface a timeout so the user can recover.
      const timeout = setTimeout(() => {
        const message =
          "Google sign-in timed out. Allow pop-ups and third-party cookies, then try again."
        setState("error")
        setError(message)
        resolveRef.current = null
        rejectRef.current = null
        reject(new Error(message))
      }, 60_000)

      resolveRef.current = (u) => {
        clearTimeout(timeout)
        resolve(u)
      }
      rejectRef.current = (e) => {
        clearTimeout(timeout)
        reject(e)
      }
      login()
    })
  }, [login])

  const reset = useCallback(() => {
    setState("idle")
    setError(null)
    setUser(null)
    setBetaAccessState(null)
  }, [])

  const isConfigured = GOOGLE_CLIENT_ID.length > 0

  return { loginWithGoogle, state, error, user, betaAccess, reset, isConfigured }
}
