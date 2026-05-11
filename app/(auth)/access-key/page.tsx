"use client"

import { useState, useCallback, useEffect, useMemo, Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CircleCheck, X, ExternalLink, Loader2, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { getDeviceFingerprint } from "@/lib/fingerprint"
import { useAuth } from "@/providers/auth-provider"
import { activateKey } from "@/lib/api/auth"
import { readReferralCookie, isValidReferralCode } from "@/lib/referral"

type AccessKeyState = "landing" | "validating" | "success" | "invalid" | "unauthorized"

const KEY_LENGTH = 7

function PageLoader() {
  return (
    <div className="h-screen w-screen bg-black flex items-center justify-center">
      <Loader2 className="h-8 w-8 text-primary animate-spin" />
    </div>
  )
}

export default function AccessKeyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AccessKeyPageInner />
    </Suspense>
  )
}

function AccessKeyPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isAuthenticated, isLoading, hasBetaAccess, user } = useAuth()
  const [state, setState] = useState<AccessKeyState>("landing")
  const [key, setKey] = useState("")

  // First-touch referral code: URL param wins over cookie (both set by /r/[code]).
  // Keeping this client-side — used for banner display + forwarded on activation.
  const referralCode = useMemo(() => {
    const fromUrl = searchParams.get("ref")?.trim()
    if (fromUrl && isValidReferralCode(fromUrl)) return fromUrl
    const fromCookie = readReferralCookie()?.trim()
    if (fromCookie && isValidReferralCode(fromCookie)) return fromCookie
    return null
  }, [searchParams])

  // Redirect if already has beta access
  useEffect(() => {
    if (!isLoading && isAuthenticated && hasBetaAccess) {
      router.push("/terminal")
    }
  }, [isLoading, isAuthenticated, hasBetaAccess, router])

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login?redirect=/access-key")
    }
  }, [isLoading, isAuthenticated, router])

  const validateKey = useCallback(
    async (value: string) => {
      if (value.length < KEY_LENGTH) return
      setState("validating")

      try {
        const deviceFingerprint = await getDeviceFingerprint()
        const data = await activateKey({
          accessKey: value,
          deviceFingerprint,
          referralCode,
        })

        if (data.valid && data.betaAccess) {
          setState("success")
          setTimeout(() => router.push("/terminal"), 2000)
        } else {
          setState("invalid")
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Key activation failed"
        if (message.includes("ALREADY_ACTIVATED")) {
          setState("invalid")
        } else {
          setState("invalid")
        }
      }
    },
    [router, referralCode]
  )

  function handleKeyChange(value: string) {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7)
    setKey(cleaned)
    if (state === "invalid") setState("landing")
    if (cleaned.length >= KEY_LENGTH) {
      validateKey(cleaned)
    }
  }

  function handleRetry() {
    setKey("")
    setState("landing")
  }

  // Show loading while checking auth state
  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    )
  }

  // Don't render the form if user already has beta access or isn't authenticated
  if (!isAuthenticated || hasBetaAccess) {
    return null
  }

  return (
    <div className="h-screen w-screen bg-black relative overflow-hidden flex flex-col">
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/95 to-black" />

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6">
        {/* Logo */}
        <Image
          src="/cover/1-bg-remove.png"
          alt="Vezta"
          width={120}
          height={40}
          className="h-10 w-[120px] object-contain"
        />

        {/* Headline */}
        <h1 className="text-[22px] sm:text-[28px] font-semibold text-foreground font-display text-center px-4">
          Activate Your Access Key
        </h1>
        <p className="text-sm text-muted-foreground font-display -mt-3">
          {user?.email || "Enter your key to continue"}
        </p>

        {/* Referral banner */}
        {referralCode && state !== "success" && (
          <div
            role="status"
            className="flex items-center gap-2 px-3 py-1.5 rounded-sm bg-primary/10 border border-primary/20 text-xs font-display"
          >
            <Users className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Referred via</span>
            <span className="font-mono font-semibold text-primary">{referralCode}</span>
          </div>
        )}

        {/* Spacer */}
        <div className="h-2" />

        {/* Input Wrapper */}
        <div className="w-[calc(100%-32px)] sm:w-[400px] flex flex-col items-center gap-3">
          {/* Label */}
          <span className="text-[13px] font-medium text-muted-foreground font-display">
            Enter Access Key
          </span>

          {/* Input Field */}
          <div
            className={cn(
              "w-full h-14 rounded-md bg-card/80 backdrop-blur-sm flex items-center justify-center px-5 border transition-colors relative",
              state === "success" && "border-success",
              state === "invalid" && "border-destructive",
              state === "landing" && "border-border"
            )}
          >
            {state === "success" || state === "validating" ? (
              <span className={cn(
                "text-xl font-mono font-semibold tracking-[8px]",
                state === "success" ? "text-primary" : "text-foreground animate-pulse"
              )}>
                {key}
              </span>
            ) : (
              <input
                type="text"
                value={key}
                onChange={(e) => handleKeyChange(e.target.value)}
                placeholder="VEZXXXX"
                className={cn(
                  "bg-transparent text-center text-xl font-mono font-medium tracking-[8px] placeholder:text-muted-foreground/40 outline-none w-full",
                  state === "invalid" ? "text-destructive" : "text-foreground"
                )}
                maxLength={7}
                autoFocus
              />
            )}
          </div>

          {/* Char Dots */}
          <div className="flex items-center gap-2.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-2 w-2 rounded-full transition-colors",
                  state === "success"
                    ? "bg-success"
                    : state === "invalid"
                      ? "bg-destructive"
                      : i < key.length
                        ? "bg-primary"
                        : "bg-border"
                )}
              />
            ))}
          </div>

          {/* State Messages */}
          {state === "landing" && (
            <span className="text-xs text-muted-foreground font-mono">
              Key auto-validates on entry
            </span>
          )}

          {state === "validating" && (
            <span className="text-xs text-muted-foreground font-mono animate-pulse">
              Validating key...
            </span>
          )}

          {state === "success" && (
            <>
              <div className="flex items-center gap-2">
                <CircleCheck className="h-[18px] w-[18px] text-success" />
                <span className="text-[15px] font-semibold text-success font-display">
                  Access Granted
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                Redirecting to terminal...
              </span>
            </>
          )}

          {state === "invalid" && (
            <>
              <span className="text-sm font-medium text-destructive font-display">
                Invalid or expired key
              </span>
              <button
                onClick={handleRetry}
                className="text-xs text-muted-foreground font-mono hover:text-foreground transition-colors"
              >
                Check your key and try again
              </button>
            </>
          )}
        </div>

        {/* Spacer */}
        <div className="h-1" />

        {/* Find Key Link (landing + invalid) */}
        {state !== "success" && (
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-muted-foreground font-display">
              Don&apos;t have a key?
            </span>
            <Link
              href="/waitlist"
              className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display"
            >
              Join the waitlist
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="relative z-10 h-8 flex items-center justify-center gap-4">
        <Link href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors font-display">
          Terms
        </Link>
        <span className="text-xs text-muted-foreground/40">·</span>
        <Link href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors font-display">
          Privacy
        </Link>
      </div>
    </div>
  )
}