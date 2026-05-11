"use client"

import { useEffect } from "react"
import { GoogleOAuthProvider } from "@react-oauth/google"

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""

export function GoogleAuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID && process.env.NODE_ENV === "development") {
      console.warn(
        "GoogleAuthProvider: NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set; Google sign-in will be disabled."
      )
    }
  }, [])

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {children}
    </GoogleOAuthProvider>
  )
}
