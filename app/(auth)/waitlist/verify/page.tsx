"use client"

import { useState, useCallback, useMemo } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import {
  CircleCheck,
  Mail,
  Link2,
  ArrowRight,
  Loader2,
  Check,
  AlertCircle,
  ArrowUpRight,
  KeyRound,
} from "lucide-react"
import { cn } from "@/lib/utils"

const SilkBackground = dynamic(
  () =>
    import("@/components/ui/silk-background").then((mod) => mod.SilkBackground),
  { ssr: false }
)

type VerifyState = "form" | "verifying" | "success" | "error"

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidTweetUrl(url: string) {
  return /^https?:\/\/(x\.com|twitter\.com)\/\w+\/status\/\d+/.test(url)
}

function getTweetUrlError(url: string): string | null {
  if (!url) return null
  if (!url.startsWith("http")) return "URL must start with https://"
  if (!url.includes("x.com") && !url.includes("twitter.com"))
    return "Must be an X (Twitter) URL"
  if (!/\/status\/\d+/.test(url)) return "Must be a link to a specific post"
  return null
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.4,
      ease: [0.25, 0.4, 0, 1] as const,
    },
  }),
}

export default function WaitlistVerifyPage() {
  const [state, setState] = useState<VerifyState>("form")
  const [email, setEmail] = useState("")
  const [tweetUrl, setTweetUrl] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [alreadySubmitted, setAlreadySubmitted] = useState(false)

  const emailValid = email.length > 0 && isValidEmail(email)
  const tweetUrlError = useMemo(() => getTweetUrlError(tweetUrl), [tweetUrl])
  const tweetUrlValid =
    tweetUrl.length > 0 && !tweetUrlError && isValidTweetUrl(tweetUrl)
  const formValid = emailValid && tweetUrlValid

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!formValid) return
      setState("verifying")
      setErrorMessage("")

      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"
        const res = await fetch(`${baseUrl}/waitlist/verify-tweet`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, tweetUrl }),
        })
        const data = await res.json()

        if (res.ok && data.verified) {
          setAlreadySubmitted(data.message?.includes("already"))
          setState("success")
        } else {
          setErrorMessage(data.message || data.reason || "Verification failed")
          setState("error")
        }
      } catch {
        setErrorMessage("Unable to connect to server")
        setState("error")
      }
    },
    [formValid, email, tweetUrl]
  )

  const handleRetry = useCallback(() => {
    setState("form")
    setTweetUrl("")
    setErrorMessage("")
  }, [])

  const isVerifying = state === "verifying"
  const isSuccess = state === "success"
  const isError = state === "error"

  return (
    <div className="h-screen w-screen bg-black relative overflow-hidden flex flex-col">
      {/* Animated Silk Background */}
      <SilkBackground
        speed={5}
        scale={1}
        color="#0e0c10"
        targetColor={isSuccess ? "#0a2a0a" : isError ? "#2a0a0a" : undefined}
        noiseIntensity={0.1}
        rotation={0}
        className="absolute inset-0"
      />

      {/* Success radial glow */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-1000 pointer-events-none",
          isSuccess ? "opacity-100" : "opacity-0"
        )}
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, rgba(34,197,94,0.08) 0%, transparent 70%)",
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: 0.1,
            ease: [0.25, 0.4, 0, 1] as const,
          }}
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
            key={isSuccess ? "success-title" : "form-title"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{
              duration: 0.4,
              delay: 0.2,
              ease: [0.25, 0.4, 0, 1] as const,
            }}
            className="text-[28px] font-semibold text-foreground font-display text-center"
          >
            {isSuccess
              ? alreadySubmitted
                ? "Already Submitted"
                : "Post Submitted"
              : "Submit Your Post"}
          </motion.h1>
        </AnimatePresence>

        {/* Subhead */}
        <AnimatePresence mode="wait">
          <motion.p
            key={isSuccess ? "success-sub" : "form-sub"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{
              duration: 0.4,
              delay: 0.3,
              ease: [0.25, 0.4, 0, 1] as const,
            }}
            className="text-sm text-muted-foreground font-display text-center max-w-[400px] -mt-2"
          >
            {isSuccess
              ? alreadySubmitted
                ? "We\u2019ve already recorded your submission. Hang tight!"
                : "We\u2019ll review your post and send your access key to your email."
              : "Posted about Vezta on X? Paste your post link below to get your access key."}
          </motion.p>
        </AnimatePresence>

        <div className="h-1" />

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: 0.45,
            ease: [0.25, 0.4, 0, 1] as const,
          }}
          className="w-[460px] flex flex-col items-center gap-4"
        >
          <AnimatePresence mode="wait">
            {isSuccess ? (
              /* ─── Success State ─── */
              <motion.div
                key="success-card"
                initial="hidden"
                animate="visible"
                className="w-full flex flex-col items-center gap-4"
              >
                <motion.div
                  custom={0}
                  variants={fadeUp}
                  className="flex items-center gap-2.5"
                >
                  <CircleCheck className="h-5 w-5 text-success" />
                  <span className="text-[15px] font-semibold text-success font-display">
                    {alreadySubmitted ? "Already Recorded" : "Submitted"}
                  </span>
                </motion.div>

                <motion.div
                  custom={1}
                  variants={fadeUp}
                  className="w-full rounded-md bg-card/80 backdrop-blur-sm border border-success p-5 flex flex-col items-center gap-3"
                >
                  <KeyRound className="h-6 w-6 text-primary" />
                  <span className="text-[15px] font-mono text-foreground">
                    {alreadySubmitted ? "We have your post" : "You\u2019re all set"}
                  </span>
                  <span className="text-[13px] text-muted-foreground font-display text-center leading-relaxed">
                    {alreadySubmitted
                      ? "Your post is already recorded. We\u2019ll send your access key once reviewed."
                      : <>We will review your post and send your access key to{" "}
                          <span className="text-primary font-mono">{email}</span>
                        </>
                    }
                  </span>
                </motion.div>
              </motion.div>
            ) : (
              /* ─── Form State ─── */
              <motion.div
                key="form-card"
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col items-center gap-4"
              >
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="w-full flex flex-col items-center gap-3"
                >
                  {/* Email Input */}
                  <div className="w-full flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-muted-foreground font-display">
                      Waitlist email
                    </span>
                    <div
                      className={cn(
                        "w-full h-12 rounded-md bg-card/80 backdrop-blur-sm flex items-center pl-4 pr-3 border transition-all duration-200 gap-3",
                        emailValid
                          ? "border-success/60"
                          : email && !isValidEmail(email)
                            ? "border-destructive/60"
                            : "border-border"
                      )}
                    >
                      <Mail
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          emailValid
                            ? "text-success"
                            : email && !isValidEmail(email)
                              ? "text-destructive"
                              : "text-muted-foreground"
                        )}
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                        disabled={isVerifying}
                        className={cn(
                          "bg-transparent text-[14px] font-mono placeholder:text-muted-foreground/40 outline-none w-full",
                          isVerifying && "opacity-50"
                        )}
                      />
                      {emailValid && (
                        <Check className="h-4 w-4 text-success shrink-0" />
                      )}
                    </div>
                  </div>

                  {/* Tweet URL Input */}
                  <div className="w-full flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-muted-foreground font-display">
                      Tweet URL
                    </span>
                    <div
                      className={cn(
                        "w-full h-12 rounded-md bg-card/80 backdrop-blur-sm flex items-center pl-4 pr-3 border transition-all duration-200 gap-3",
                        tweetUrlValid
                          ? "border-success/60"
                          : tweetUrl && tweetUrlError
                            ? "border-destructive/60"
                            : isError
                              ? "border-destructive/60"
                              : "border-border"
                      )}
                    >
                      <Link2
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          tweetUrlValid
                            ? "text-success"
                            : tweetUrl && tweetUrlError
                              ? "text-destructive"
                              : isError
                                ? "text-destructive"
                                : "text-muted-foreground"
                        )}
                      />
                      <input
                        type="url"
                        value={tweetUrl}
                        onChange={(e) => {
                          setTweetUrl(e.target.value)
                          if (isError) setState("form")
                        }}
                        placeholder="https://x.com/you/status/123456789"
                        disabled={isVerifying}
                        className={cn(
                          "bg-transparent text-[14px] font-mono placeholder:text-muted-foreground/40 outline-none w-full",
                          isError && "text-destructive",
                          isVerifying && "opacity-50"
                        )}
                      />
                      {tweetUrlValid && !isError && (
                        <Check className="h-4 w-4 text-success shrink-0" />
                      )}
                    </div>

                    {/* Inline validation / error messages */}
                    <div className="h-5 flex items-center">
                      <AnimatePresence mode="wait">
                        {tweetUrl && tweetUrlError && (
                          <motion.span
                            key="url-error"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="text-xs font-medium text-destructive font-display"
                          >
                            {tweetUrlError}
                          </motion.span>
                        )}
                        {isError && errorMessage && (
                          <motion.span
                            key="verify-error"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center gap-1.5 text-xs font-medium text-destructive font-display"
                          >
                            <AlertCircle className="h-3 w-3" />
                            {errorMessage}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={!formValid || isVerifying}
                    className={cn(
                      "w-full h-12 rounded-md flex items-center justify-center gap-2 text-[15px] font-semibold font-display transition-all duration-200",
                      formValid && !isVerifying
                        ? "bg-primary text-background hover:bg-primary/90 cursor-pointer"
                        : "bg-card/80 text-muted-foreground border border-border cursor-not-allowed"
                    )}
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Post
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Error retry */}
                {isError && (
                  <motion.button
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={handleRetry}
                    className="text-xs text-muted-foreground font-display hover:text-foreground transition-colors"
                  >
                    Clear and try again
                  </motion.button>
                )}

                {/* Divider */}
                <div className="w-full flex items-center gap-4 mt-1">
                  <div className="flex-1 h-px bg-border/50" />
                  <span className="text-[11px] text-muted-foreground/60 font-display">
                    or
                  </span>
                  <div className="flex-1 h-px bg-border/50" />
                </div>

                {/* Haven't posted yet */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[13px] text-muted-foreground font-display">
                    Haven&apos;t posted yet?
                  </span>
                  <a
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                      "I just joined the @VeztaTerminal waitlist \u2014 the prediction market trading terminal aggregating Polymarket + Kalshi. Get early access: https://vezta.io/waitlist"
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display"
                  >
                    Post on X to get your key
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Already have a key */}
                {/* <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-sm text-muted-foreground font-display">
                    Already have a key?
                  </span>
                  <Link
                    href="/access-key"
                    className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors font-display"
                  >
                    Enter Access Key
                  </Link>
                </div> */}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="h-2" />

        {/* What is Vezta */}
        <motion.a
          href="https://x.com/vezta_io"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: 0.7,
            ease: [0.25, 0.4, 0, 1] as const,
          }}
          className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors font-display"
        >
          What is Vezta?
          <ArrowUpRight className="h-3.5 w-3.5" />
        </motion.a>
      </div>
    </div>
  )
}
