"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { telegramWebAppAuth, googleTelegramAuth } from "@/lib/api/telegram-webapp-auth"
import { getInitData, closeMiniApp } from "@/lib/telegram-webapp"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export default function TgLoginPage() {
  const router = useRouter()
  const [state, setState] = useState<"loading" | "telegram" | "google" | "success" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function init() {
      const initData = getInitData()
      if (!initData) {
        setState("error")
        setError("Not running inside Telegram Mini App")
        return
      }

      setState("telegram")
      try {
        const result = await telegramWebAppAuth()
        setState("success")
        if (result.isNewUser) {
          setTimeout(() => {
            closeMiniApp()
          }, 1500)
        } else {
          setTimeout(() => {
            closeMiniApp()
          }, 1000)
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Auth failed"
        if (msg.includes("Google")) {
          setState("google")
        } else {
          setState("error")
          setError(msg)
        }
      }
    }

    init()
  }, [])

  async function handleGoogleLogin() {
    try {
      const client = (window as any).google?.accounts?.id
      if (!client) {
        setError("Google Sign-In not available")
        return
      }

      const result = await new Promise<{ credential: string }>((resolve, reject) => {
        client.renderButton(
          document.getElementById("google-button"),
          {
            type: "standard",
            theme: "filled_black",
            size: "large",
            text: "signin_with",
            shape: "rectangular",
            width: 280,
          },
          { callback: resolve, error: reject }
        )
      })
    } catch {
      // Fall through
    }
  }

  const theme = typeof window !== "undefined" ? (window as any).Telegram?.WebApp?.themeParams : undefined

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{
        backgroundColor: theme?.bg_color ?? "#000000",
        color: theme?.text_color ?? "#ffffff",
      }}
    >
      <div className="w-full max-w-sm flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 120 40" fill="none">
              <text x="10" y="30" fontFamily="Space Grotesk" fontSize="24" fontWeight="700" fill="#000">Vezta</text>
            </svg>
          </div>
          <h1 className="text-2xl font-bold font-display">Sign in to Vezta</h1>
          <p className="text-sm text-center opacity-70">Prediction market terminal</p>
        </div>

        {state === "loading" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm opacity-70">Authenticating...</p>
          </div>
        )}

        {state === "telegram" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm opacity-70">Linking Telegram account...</p>
          </div>
        )}

        {state === "google" && (
          <div className="flex flex-col items-center gap-4 w-full">
            <p className="text-sm opacity-70">Sign in with Google to continue</p>
            <div id="google-button" className="w-full flex justify-center" />
          </div>
        )}

        {state === "success" && (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="text-sm font-medium">Welcome to Vezta!</p>
            <p className="text-xs opacity-60">Closing...</p>
          </div>
        )}

        {state === "error" && (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <p className="text-sm text-destructive">{error || "Authentication failed"}</p>
          </div>
        )}
      </div>
    </div>
  )
}