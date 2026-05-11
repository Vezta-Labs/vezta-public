"use client"

import { useState, useCallback, useMemo, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { Mail, ArrowRight, Loader2, Check, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useGoogleAuth } from "@/hooks/use-google-auth"
import { api } from "@/lib/api/client"

const SilkBackground = dynamic(
  () =>
    import("@/components/ui/silk-background").then((mod) => mod.SilkBackground),
  { ssr: false }
)

type WaitlistState = "landing" | "submitting" | "checking" | "status"

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function getEmailError(email: string): string | null {
  if (!email) return null
  if (!email.includes("@")) return "Missing @"
  const [local, domain] = email.split("@")
  if (!local) return "Missing username"
  if (!domain) return "Missing domain"
  if (!domain.includes(".")) return "Missing domain extension"
  if (domain.endsWith(".")) return "Incomplete domain"
  return null
}

export default function WaitlistPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-black" />}>
      <WaitlistContent />
    </Suspense>
  )
}

function WaitlistContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const refCode = searchParams.get("ref")
  const { loginWithGoogle, state: googleState, reset: resetGoogle } = useGoogleAuth()

  const [state, setState] = useState<WaitlistState>("landing")
  const [email, setEmail] = useState("")
  const [checkEmail, setCheckEmail] = useState("")
  const [checkStatus, setCheckStatus] = useState<{ position: number; status: string } | null>(null)

  const emailError = useMemo(() => getEmailError(email), [email])
  const emailValid = email.length > 0 && !emailError && isValidEmail(email)

  const [submitError, setSubmitError] = useState<string | null>(null)

const handleGoogleAuth = useCallback(async () => {
    resetGoogle()
    try {
      const response = await loginWithGoogle()
      const userEmail = response.email
      if (userEmail) {
        try {
          await api.post("/waitlist/join", { email: userEmail, referralCode: refCode || undefined })
        } catch (err: unknown) {
          const status = (err as { statusCode?: number }).statusCode
          if (status === 409) {
            // Already on waitlist - that's fine, continue to portfolio
          } else {
            const message = err instanceof Error ? err.message : "Failed to join waitlist"
            setSubmitError(message)
            setState("landing")
            return
          }
        }
      }
      window.location.href = "/waitlist/portfolio"
    } catch {
      // error handled by useGoogleAuth state
    }
  }, [loginWithGoogle, resetGoogle, refCode])

const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!emailValid) return
      setState("submitting")
      setSubmitError(null)

      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
        const res = await fetch(`${baseUrl}/waitlist/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, referralCode: refCode || undefined }),
        })

        if (res.ok || res.status === 409) {
          router.push("/waitlist/portfolio")
        } else {
          const data = await res.json()
          setSubmitError(data.message || "Something went wrong")
          setState("landing")
        }
      } catch {
        setSubmitError("Unable to connect to server")
        setState("landing")
      }
    },
    [emailValid, email, refCode, router],
  )

  const handleCheckStatus = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!isValidEmail(checkEmail)) return
      setState("checking")

      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
        const res = await fetch(`${baseUrl}/waitlist/status/${encodeURIComponent(checkEmail)}`)
        const data = await res.json()

        if (res.ok) {
          setCheckStatus({ position: data.position, status: data.status })
          setState("status")
        } else {
          setCheckStatus(null)
          setState("landing")
        }
      } catch {
        setState("landing")
      }
    },
    [checkEmail]
  )

  const isSubmitting = state === "submitting"

  return (
    <div className="h-screen w-screen bg-black relative overflow-hidden flex flex-col">
      {/* Animated Silk Background */}
      <SilkBackground
        speed={5}
        scale={1}
        color="#0e0c10"
        noiseIntensity={0.1}
        rotation={0}
        className="absolute inset-0"
      />

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.25, 0.4, 0, 1] as const }}
        >
          <Image
            src="/cover/1-bg-remove.png"
            alt="Vezta"
            width={120}
            height={40}
            className="h-10 w-[120px] object-contain scale-150"
          />
        </motion.div>

        {/* Headline */}
        <AnimatePresence mode="wait">
          <motion.h1
            key={(state === "status" || state === "checking") ? "status-title" : "landing-title"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, delay: 0.2, ease: [0.25, 0.4, 0, 1] as const }}
            className="text-[22px] sm:text-[28px] font-semibold text-foreground font-display text-center"
          >
            {(state === "status" || state === "checking")
              ? "Check Your Status"
              : "Join the Waitlist"}
          </motion.h1>
        </AnimatePresence>

        {/* Subhead */}
        <AnimatePresence mode="wait">
          <motion.p
            key={(state === "status" || state === "checking") ? "status-sub" : "landing-sub"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, delay: 0.3, ease: [0.25, 0.4, 0, 1] as const }}
            className="text-sm text-muted-foreground font-display text-center max-w-[360px] -mt-2"
          >
            {(state === "status" || state === "checking")
              ? "Enter the email you signed up with to check your waitlist position and status."
              : (<>The Trading Terminal for Prediction Markets.<br />Join the waitlist to get early access.</>)}
          </motion.p>
        </AnimatePresence>

        <div className="h-1" />

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45, ease: [0.25, 0.4, 0, 1] as const }}
          className="w-[calc(100%-32px)] sm:w-[420px] flex flex-col items-center gap-4"
        >
          <AnimatePresence mode="wait">
            {(state === "landing" || isSubmitting) && (
              <motion.div
                key="form-card"
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col items-center gap-3"
              >
                <span className="text-[13px] font-medium text-muted-foreground font-display">
                  Email address
                </span>

                <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col items-center gap-2.5">
                  <div
                    className={cn(
                      "w-full h-14 rounded-md bg-card/80 backdrop-blur-sm flex items-center pl-5 pr-2 border transition-all duration-200 gap-3",
                      email && emailError
                        ? "border-destructive/60"
                        : emailValid
                          ? "border-success/60"
                          : "border-border"
                    )}
                  >
                    <Mail
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        email && emailError
                          ? "text-destructive"
                          : emailValid
                            ? "text-success"
                            : "text-muted-foreground"
                      )}
                    />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      disabled={isSubmitting}
                      className={cn(
                        "bg-transparent text-[15px] font-mono placeholder:text-muted-foreground/40 outline-none w-full",
                        email && emailError ? "text-destructive" : "text-foreground",
                        isSubmitting && "opacity-50"
                      )}
                      autoFocus
                    />

                    <AnimatePresence>
                      {(emailValid || isSubmitting) && (
                        <motion.button
                          type="submit"
                          disabled={isSubmitting}
                          initial={{ opacity: 0, scale: 0.8, width: 0 }}
                          animate={{ opacity: 1, scale: 1, width: 40 }}
                          exit={{ opacity: 0, scale: 0.8, width: 0 }}
                          transition={{ duration: 0.2 }}
                          className="h-10 w-10 shrink-0 rounded-md bg-primary flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-80"
                        >
                          {isSubmitting ? (
                            <Loader2 className="h-4 w-4 text-background animate-spin" />
                          ) : (
                            <ArrowRight className="h-4 w-4 text-background" />
                          )}
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="h-5 flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      {email && emailError && (
                        <motion.span
                          key="error"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="text-xs font-medium text-destructive font-display"
                        >
                          {emailError}
                        </motion.span>
                      )}
                      {emailValid && !isSubmitting && (
                        <motion.span
                          key="valid"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="flex items-center gap-1.5 text-xs font-medium text-success font-display"
                        >
                          <Check className="h-3 w-3" />
                          Valid — press Enter to join
                        </motion.span>
                      )}
                      {isSubmitting && (
                        <motion.span
                          key="submitting"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground font-display"
                        >
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Joining waitlist...
                        </motion.span>
                      )}
                      {submitError && !isSubmitting && (
                        <motion.span
                          key="submit-error"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="text-xs font-medium text-destructive font-display"
                        >
                          {submitError}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3 w-full mt-1">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground font-display">or</span>
                  <div className="flex-1 h-px bg-border" />
                </div>

                {/* Continue with Google */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={googleState === "loading"}
                  className="flex items-center justify-center gap-2 h-11 w-full rounded-md bg-card/80 backdrop-blur-sm border border-border hover:border-primary/40 transition-colors text-sm font-semibold font-display disabled:opacity-50"
                >
                  {googleState === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                  )}
                  {googleState === "loading" ? "Connecting..." : "Continue with Google"}
                </button>

                <div className="flex items-center gap-1.5">
                  <span className="text-sm text-muted-foreground font-display">
                    Already signed up?
                  </span>
                  <button
                    type="button"
                    onClick={() => setState("status")}
                    className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display"
                  >
                    Check Status
                  </button>
                </div>
              </motion.div>
            )}
            {(state === "status" || state === "checking") && (
              <motion.div
                key="status-card"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col items-center gap-3"
              >
                <span className="text-[13px] font-medium text-muted-foreground font-display">
                  Check Waitlist Status
                </span>

                <form onSubmit={handleCheckStatus} noValidate className="w-full flex flex-col items-center gap-2.5">
                  <div
                    className={cn(
                      "w-full h-14 rounded-md bg-card/80 backdrop-blur-sm flex items-center pl-5 pr-2 border transition-all duration-200 gap-3",
                      checkEmail && !isValidEmail(checkEmail)
                        ? "border-destructive/60"
                        : isValidEmail(checkEmail)
                          ? "border-success/60"
                          : "border-border"
                    )}
                  >
                    <Mail
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        checkEmail && !isValidEmail(checkEmail)
                          ? "text-destructive"
                          : isValidEmail(checkEmail)
                            ? "text-success"
                            : "text-muted-foreground"
                      )}
                    />
                    <input
                      type="text"
                      value={checkEmail}
                      onChange={(e) => setCheckEmail(e.target.value)}
                      placeholder="you@email.com"
                      disabled={state === "checking"}
                      className={cn(
                        "bg-transparent text-[15px] font-mono placeholder:text-muted-foreground/40 outline-none w-full",
                        "text-foreground",
                        state === "checking" && "opacity-50"
                      )}
                      autoFocus
                    />

                    <AnimatePresence>
                      {(isValidEmail(checkEmail) || state === "checking") && (
                        <motion.button
                          type="submit"
                          disabled={state === "checking"}
                          initial={{ opacity: 0, scale: 0.8, width: 0 }}
                          animate={{ opacity: 1, scale: 1, width: 40 }}
                          exit={{ opacity: 0, scale: 0.8, width: 0 }}
                          transition={{ duration: 0.2 }}
                          className="h-10 w-10 shrink-0 rounded-md bg-primary flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-80"
                        >
                          {state === "checking" ? (
                            <Loader2 className="h-4 w-4 text-background animate-spin" />
                          ) : (
                            <ArrowRight className="h-4 w-4 text-background" />
                          )}
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </form>

                {checkStatus && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full p-4 bg-card/80 backdrop-blur-sm border border-border rounded-md space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-display">Position</span>
                      <span className="text-sm font-bold font-mono text-foreground">#{checkStatus.position.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-display">Status</span>
                      <span className={cn(
                        "text-xs font-bold font-mono uppercase",
                        checkStatus.status === "tweet_verified" ? "text-success" : "text-primary"
                      )}>
                        {checkStatus.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    {checkStatus.status === "pending_tweet" && (
                      <div className="pt-2">
                        <a
                          href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                            "Got on the @vezta_io waitlist"
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-md bg-card border border-border hover:border-primary/40 flex items-center justify-center gap-2 text-xs font-semibold text-primary hover:text-primary/80 transition-all font-display"
                        >
                          Post on X to unlock your key
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </motion.div>
                )}

                <button
                  type="button"
                  onClick={() => { setState("landing"); setCheckStatus(null); setCheckEmail("") }}
                  className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display mt-1"
                >
                  Back to Waitlist
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        <motion.a
          href="https://x.com/vezta_io"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.7, ease: [0.25, 0.4, 0, 1] as const }}
          className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors font-display"
        >
          What is Vezta?
          <ArrowUpRight className="h-3.5 w-3.5" />
        </motion.a>
      </div>
    </div>
  )
}
