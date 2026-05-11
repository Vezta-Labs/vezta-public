"use client"

import { Suspense, useState, useEffect, useCallback } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  CircleCheck,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { useGoogleAuth } from "@/hooks/use-google-auth"
import { cn } from "@/lib/utils"
import { getDeviceFingerprint } from "@/lib/fingerprint"
import { activateKey } from "@/lib/api/auth"
import { Starfield } from "@/components/starfield"

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
  },
} as const

type AccessKeyState = "landing" | "validating" | "success" | "invalid"
const KEY_LENGTH = 7

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  )
}

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect")
  const sessionExpired = searchParams.get("expired") === "true"

  const {
    loginWithGoogle,
    state: googleState,
    error: googleError,
    reset: resetGoogle,
    isConfigured: isGoogleConfigured,
    user: googleUser,
    betaAccess: googleBetaAccess,
  } = useGoogleAuth()

  const [view, setView] = useState<"login" | "access-key">("login")
  const [accessKeyState, setAccessKeyState] = useState<AccessKeyState>("landing")
  const [accessKey, setAccessKey] = useState("")

  const isGoogleProcessing = googleState === "loading"
  const redirectTarget = redirect || "/terminal"

  // Handle Google auth success
  useEffect(() => {
    if (googleState !== "success") return
    if (googleBetaAccess) {
      const timer = setTimeout(() => { window.location.href = redirectTarget }, 800)
      return () => clearTimeout(timer)
    } else {
      setView("access-key")
    }
  }, [googleState, googleBetaAccess, redirectTarget])

  const validateKey = useCallback(
    async (value: string) => {
      if (value.length < KEY_LENGTH) return
      setAccessKeyState("validating")
      try {
        const deviceFingerprint = await getDeviceFingerprint()
        const data = await activateKey({ accessKey: value, deviceFingerprint })
        if (data.valid && data.betaAccess) {
          setAccessKeyState("success")
          setTimeout(() => { window.location.href = redirectTarget }, 2000)
        } else {
          setAccessKeyState("invalid")
        }
      } catch {
        setAccessKeyState("invalid")
      }
    },
    [redirectTarget]
  )

  function handleKeyChange(value: string) {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7)
    setAccessKey(cleaned)
    if (accessKeyState === "invalid") setAccessKeyState("landing")
    if (cleaned.length >= KEY_LENGTH) validateKey(cleaned)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">
      <div className="absolute inset-0 z-0" aria-hidden>
        <Starfield count={180} color="#D4FF2B" opacity={0.5} speed={0.15} />
      </div>

      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        aria-hidden
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_40%,transparent_20%,rgba(0,0,0,0.75)_100%)]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[min(100vw,900px)] h-[min(55vh,520px)] bg-[radial-gradient(ellipse_at_top,rgba(212,255,43,0.14)_0%,rgba(212,255,43,0.05)_38%,transparent_72%)]" />
        <div className="absolute bottom-0 inset-x-0 h-[40%] bg-[radial-gradient(ellipse_90%_100%_at_50%_100%,rgba(212,255,43,0.06)_0%,transparent_55%)]" />
      </div>

      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 w-[calc(100%-32px)] sm:w-[480px] bg-card border border-border rounded-xl p-6 sm:p-10 flex flex-col items-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.4 }}
        >
          <Image
            src="/cover/1-bg-remove.png"
            alt="Vezta"
            width={120}
            height={40}
            className="h-10 w-[120px] object-contain"
          />
        </motion.div>

        <AnimatePresence mode="wait">
          {view === "login" ? (
            <motion.div
              key="login"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col items-center"
            >
              <motion.h1
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.4 }}
                className="mt-2 text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight font-display"
              >
                Welcome to Vezta
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.4 }}
                className="mt-2 text-sm text-muted-foreground font-display"
              >
                The Prediction Market Terminal
              </motion.p>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="w-full mt-6 flex flex-col gap-4"
              >
                {sessionExpired && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="flex items-center gap-2 text-amber-400 text-[13px] bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-2.5"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>Your session has expired. Please sign in again.</span>
                  </motion.div>
                )}

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={async () => {
                    resetGoogle()
                    try {
                      await loginWithGoogle()
                    } catch {
                      // error handled by hook
                    }
                  }}
                  disabled={
                    isGoogleProcessing || googleState === "success" || !isGoogleConfigured
                  }
                  className="w-full flex items-center justify-center gap-2.5 bg-primary text-black font-semibold text-[15px] py-3.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {!isGoogleConfigured ? (
                    <>
                      <AlertCircle className="h-[18px] w-[18px] text-muted-foreground" />
                      Google not configured
                    </>
                  ) : isGoogleProcessing ? (
                    <>
                      <Loader2 className="h-[18px] w-[18px] animate-spin" />
                      Signing in...
                    </>
                  ) : googleState === "success" && googleUser ? (
                    <>
                      {googleUser.avatarUrl ? (
                        <Image
                          src={googleUser.avatarUrl}
                          alt={googleUser.displayName || "Avatar"}
                          width={20}
                          height={20}
                          className="rounded-full"
                        />
                      ) : (
                        <CheckCircle2 className="h-[18px] w-[18px] text-success" />
                      )}
                      <span className="text-black">
                        {googleUser.displayName || googleUser.email}
                      </span>
                    </>
                  ) : (
                    <>
                      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      Continue with Google
                    </>
                  )}
                </motion.button>

                <AnimatePresence>
                  {googleError && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center gap-2 text-destructive text-[13px] bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{googleError}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="access-key"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full flex flex-col items-center"
            >
              <h1 className="mt-6 text-[22px] sm:text-[28px] font-bold text-foreground tracking-tight font-display text-center">
                Activate Your Access Key
              </h1>
              <p className="mt-2 text-sm text-muted-foreground font-display">
                {googleUser?.email || "Enter your key to continue"}
              </p>

              <div className="w-full mt-8 flex flex-col items-center gap-3">
                <span className="text-[13px] font-medium text-muted-foreground font-display">
                  Enter Access Key
                </span>

                <div
                  className={cn(
                    "w-full h-14 rounded-md bg-secondary flex items-center justify-center px-5 border transition-colors",
                    accessKeyState === "success" && "border-success",
                    accessKeyState === "invalid" && "border-destructive",
                    (accessKeyState === "landing" || accessKeyState === "validating") && "border-border"
                  )}
                >
                  {accessKeyState === "success" || accessKeyState === "validating" ? (
                    <span
                      className={cn(
                        "text-xl font-mono font-semibold tracking-[8px]",
                        accessKeyState === "success" ? "text-primary" : "text-foreground animate-pulse"
                      )}
                    >
                      {accessKey}
                    </span>
                  ) : (
                    <input
                      type="text"
                      value={accessKey}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      placeholder="VEZXXXX"
                      className={cn(
                        "bg-transparent text-center text-xl font-mono font-medium tracking-[8px] placeholder:text-muted-foreground/40 outline-none w-full",
                        accessKeyState === "invalid" ? "text-destructive" : "text-foreground"
                      )}
                      maxLength={7}
                      autoFocus
                    />
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-2 w-2 rounded-full transition-colors",
                        accessKeyState === "success"
                          ? "bg-success"
                          : accessKeyState === "invalid"
                            ? "bg-destructive"
                            : i < accessKey.length
                              ? "bg-primary"
                              : "bg-border"
                      )}
                    />
                  ))}
                </div>

                {accessKeyState === "landing" && (
                  <span className="text-xs text-muted-foreground font-mono">
                    Key auto-validates on entry
                  </span>
                )}

                {accessKeyState === "validating" && (
                  <span className="text-xs text-muted-foreground font-mono animate-pulse">
                    Validating key...
                  </span>
                )}

                {accessKeyState === "success" && (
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

                {accessKeyState === "invalid" && (
                  <>
                    <span className="text-sm font-medium text-destructive font-display">
                      Invalid or expired key
                    </span>
                    <button
                      onClick={() => {
                        setAccessKey("")
                        setAccessKeyState("landing")
                      }}
                      className="text-xs text-muted-foreground font-mono hover:text-foreground transition-colors"
                    >
                      Check your key and try again
                    </button>
                  </>
                )}

                {accessKeyState !== "success" && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-sm text-muted-foreground font-display">
                      Don&apos;t have a key?
                    </span>
                    <Link
                      href="/waitlist"
                      className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display"
                    >
                      Join the waitlist
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-xs text-muted-foreground/50 text-center font-display w-full mt-4"
        >
          By continuing, you agree to our{" "}
          <Link
            href="#"
            className="text-muted-foreground/70 hover:text-foreground transition-colors"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="#"
            className="text-muted-foreground/70 hover:text-foreground transition-colors"
          >
            Privacy Policy
          </Link>
        </motion.p>
      </motion.div>
    </div>
  )
}
