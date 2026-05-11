"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import Image from "next/image"
import { motion } from "framer-motion"
import { Check, CircleCheck, Copy, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useGoogleAuth } from "@/hooks/use-google-auth"
import { api } from "@/lib/api/client"
import type { ApiClientError } from "@/lib/api/client"
import { buildReferralLink } from "@/lib/referral"

const SilkBackground = dynamic(
  () =>
    import("@/components/ui/silk-background").then((mod) => mod.SilkBackground),
  { ssr: false }
)

interface WaitlistPortfolio {
  email: string
  position: number
  status: string
  referralCode: string
  referralLink: string
  totalPoints: number
  tier: string
  tierProgress: number
  nextTierPoints: number | null
  linkedToAccount: boolean
  referralStats: {
    l1Count: number
    l2Count: number
    l3Count: number
  }
  referralTree: {
    email: string
    layer: number
    totalPoints: number
    joinedAt: string
    children?: {
      email: string
      layer: number
      totalPoints: number
      joinedAt: string
      children?: any[]
    }[]
  }[]
}

type PageState = "loading" | "auth_required" | "no_entry" | "portfolio"

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: [0.25, 0.4, 0, 1] as const },
  }),
}

function TierBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = {
    bronze: "bg-amber-700/20 text-amber-400 border-amber-700/30",
    silver: "bg-gray-300/20 text-gray-300 border-gray-500/30",
    gold: "bg-yellow-500/20 text-yellow-400 border-yellow-600/30",
    diamond: "bg-blue-500/20 text-blue-400 border-blue-600/30",
  }
  return (
    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm border ${colors[tier.toLowerCase()] ?? colors.bronze}`}>
      {tier}
    </span>
  )
}

function ReferralTreeView({ tree }: { tree: WaitlistPortfolio["referralTree"] }) {
  if (tree.length === 0) {
    return (
      <div className="text-center py-6 text-sm text-muted-foreground">
        No referrals yet. Share your link to start earning points.
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {tree.map((node) => (
        <TreeNode key={node.email} node={node} />
      ))}
    </div>
  )
}

type ReferralTreeNode = WaitlistPortfolio["referralTree"][number]

function TreeNode({ node, indent = 0 }: { node: ReferralTreeNode; indent?: number }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = (node.children?.length ?? 0) > 0
  const layerColors: Record<number, string> = {
    1: "bg-primary/10 text-primary border-primary/20",
    2: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    3: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  }

  return (
    <div>
      <div
        className="flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/50 rounded-sm cursor-default"
        style={{ paddingLeft: `${12 + indent * 24}px` }}
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        <div className="w-4 flex items-center justify-center">
          {hasChildren ? (
            expanded ? (
              <svg className="h-3.5 w-3.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )
          ) : (
            <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <span className="text-sm truncate font-mono">{node.email.split("@")[0]}</span>
        </div>

        <span className={`text-[10px] font-semibold border px-1.5 py-0 ${layerColors[node.layer] ?? layerColors[1]}`}>
          L{node.layer}
        </span>

        <span className="text-xs font-mono text-muted-foreground w-20 text-right">
          {node.totalPoints.toLocaleString()} pts
        </span>
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children?.map((child) => (
            <TreeNode key={child.email} node={child} indent={indent + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

function CopyLinkButton({ referralCode }: { referralCode: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(buildReferralLink(referralCode, window.location.origin))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className="h-8 px-3 rounded-md bg-primary text-black text-xs font-bold hover:bg-primary/90 transition-colors inline-flex items-center gap-1.5"
    >
      {copied ? (
        <>
          <Check className="size-3.5" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="size-3.5" />
          Copy Link
        </>
      )}
    </button>
  )
}

export default function WaitlistPortfolioPage() {
  const router = useRouter()
  const { loginWithGoogle, state: googleState, reset: resetGoogle } = useGoogleAuth()

  const [pageState, setPageState] = useState<PageState>("loading")
  const [portfolio, setPortfolio] = useState<WaitlistPortfolio | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadPortfolio()
  }, [])

  async function loadPortfolio() {
    setPageState("loading")
    setError(null)

    try {
      const data = await api.get<WaitlistPortfolio>("/waitlist/portfolio")
      setPortfolio(data)
      setPageState("portfolio")
    } catch (err) {
      const apiErr = err as ApiClientError
      if (apiErr.statusCode === 401) {
        setPageState("auth_required")
      } else if (apiErr.statusCode === 404) {
        setPageState("no_entry")
      } else {
        setError(apiErr.message || "Something went wrong")
        setPageState("auth_required")
      }
    }
  }

  async function handleGoogleAuth() {
    resetGoogle()
    try {
      const response = await loginWithGoogle()
      // Email is available from Google auth — try to join/link waitlist entry
      const email = response.email
      if (email) {
        try {
          await api.post("/waitlist/join", { email })
        } catch {
          // Ignore — user may already be on waitlist (409) or email matched and was auto-linked
        }
      }
      // Token is already in memory from googleAuth() — no reload needed, avoids 401 race condition
      await loadPortfolio()
    } catch {
      // error handled by useGoogleAuth state
    }
  }

  return (
    <div className="min-h-screen w-screen bg-black relative flex flex-col">
      <SilkBackground
        speed={5}
        scale={1}
        color="#0e0c10"
        noiseIntensity={0.1}
        rotation={0}
        className="fixed inset-0"
      />

      <div className="relative z-10 flex-1 flex flex-col items-center py-10 gap-6">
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

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: [0.25, 0.4, 0, 1] as const }}
          className="text-[22px] sm:text-[28px] font-semibold text-foreground font-display text-center"
        >
          Waitlist Portfolio
        </motion.h1>

        <div className="w-full max-w-5xl px-4 sm:px-6">
          {pageState === "loading" && (
            <div className="flex flex-col items-center gap-4 py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground font-display">Loading...</span>
            </div>
          )}

          {pageState === "auth_required" && (
            <motion.div
              initial="hidden"
              animate="visible"
              className="flex flex-col items-center gap-6 py-8"
            >
              <div className="w-full max-w-md rounded-md bg-card/80 backdrop-blur-sm border border-border p-6 flex flex-col items-center gap-4">
                <CircleCheck className="h-8 w-8 text-primary" />
                <p className="text-sm text-muted-foreground font-display text-center leading-relaxed">
                  Connect your Google account to access your waitlist portfolio and track your referral points.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={googleState === "loading"}
                className="flex items-center gap-2 h-11 px-6 rounded-md bg-card/80 backdrop-blur-sm border border-border hover:border-primary/40 transition-colors text-sm font-semibold font-display disabled:opacity-50"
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
            </motion.div>
          )}

          {pageState === "no_entry" && (
            <motion.div
              initial="hidden"
              animate="visible"
              className="flex flex-col items-center gap-4 py-8"
            >
              <div className="w-full max-w-md rounded-md bg-card/80 backdrop-blur-sm border border-border p-6 text-center">
                <p className="text-sm text-muted-foreground font-display">
                  No waitlist entry found for your account.
                </p>
              </div>
              <Button
                onClick={() => router.push("/waitlist")}
                className="h-10 px-6 rounded-md bg-primary text-black text-sm font-bold hover:bg-primary/90 transition-colors"
              >
                Join Waitlist
              </Button>
            </motion.div>
          )}

          {pageState === "portfolio" && portfolio && (
            <motion.div
              initial="hidden"
              animate="visible"
            >
              {/* Email header */}
              <motion.div variants={fadeUp} custom={0} className="px-1 mb-6">
                <span className="text-sm text-muted-foreground font-mono truncate">{portfolio.email}</span>
              </motion.div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left column */}
                <div className="space-y-4">
                  {/* Referral link card */}
                  <motion.div variants={fadeUp} custom={0} className="p-6 bg-card/80 backdrop-blur-sm border border-border rounded-sm space-y-4">
                    <div>
                      <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium mb-1">
                        Your Referral Code
                      </p>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold font-mono tracking-widest text-primary">
                          {portfolio.referralCode}
                        </span>
<CopyLinkButton referralCode={portfolio.referralCode} />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                      {[
                        { label: "L1 (Direct)", rate: 100 },
                        { label: "L2 (Indirect)", rate: 15 },
                        { label: "L3 (3rd Degree)", rate: 10 },
                      ].map((item) => (
                        <div key={item.label} className="text-center p-2 bg-secondary rounded-sm">
                          <p className="text-[10px] text-muted-foreground">{item.label}</p>
                          <p className="text-sm font-bold font-mono text-primary">{item.rate} pts</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>

                  {/* Points + tier card */}
                  <motion.div variants={fadeUp} custom={1} className="p-6 bg-card/80 backdrop-blur-sm border border-border rounded-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium">Total Points</p>
                        <p className="text-3xl font-bold font-mono text-foreground">{portfolio.totalPoints.toLocaleString()}</p>
                      </div>
                      <TierBadge tier={portfolio.tier} />
                    </div>

                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, portfolio.tierProgress * 100)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground font-medium">
                      {portfolio.nextTierPoints
                        ? `${(portfolio.nextTierPoints - portfolio.totalPoints).toLocaleString()} pts to next tier`
                        : "Maximum tier reached"}
                    </p>
                  </motion.div>

                  {/* Referral stats */}
                  <motion.div variants={fadeUp} custom={2} className="p-6 bg-card/80 backdrop-blur-sm border border-border rounded-sm">
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium mb-3">Referrals</p>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center">
                        <p className="text-2xl font-bold font-mono text-primary">{portfolio.referralStats.l1Count}</p>
                        <p className="text-[10px] text-muted-foreground">L1 Referrals</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold font-mono text-blue-400">{portfolio.referralStats.l2Count}</p>
                        <p className="text-[10px] text-muted-foreground">L2 Referrals</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold font-mono text-purple-400">{portfolio.referralStats.l3Count}</p>
                        <p className="text-[10px] text-muted-foreground">L3 Referrals</p>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Right column - Referral tree */}
                <motion.div variants={fadeUp} custom={3} className="p-6 bg-card/80 backdrop-blur-sm border border-border rounded-sm flex flex-col min-h-0">
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium mb-3 shrink-0">Referral Tree</p>
                  <div className="overflow-y-auto flex-1 min-h-0 max-h-[520px]">
                    <ReferralTreeView tree={portfolio.referralTree} />
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Back to waitlist */}
        <motion.a
          href="/waitlist"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-[13px] text-muted-foreground hover:text-foreground transition-colors font-display"
        >
          Back to waitlist
        </motion.a>
      </div>
    </div>
  )
}
