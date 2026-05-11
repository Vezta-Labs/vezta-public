"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ExternalLink, BarChart3, TrendingUp, TrendingDown, ChevronDown, Sparkles } from "lucide-react"
import Link from "next/link"
import { XIcon } from "@/components/icons/x-icon"
import Image from "next/image"
import { cn } from "@/lib/utils"
import type { MonitorSignal, SignalSeverity } from "@/features/monitor/types"

// ── Constants ────────────────────────────────────────────────────────────────

export const SOURCE_LABELS: Record<MonitorSignal["source"], string> = {
  x: "X TWEET",
  telegram: "TELEGRAM",
  news: "NEWS",
  platform: "PLATFORM",
}

export const CATEGORY_COLORS: Record<MonitorSignal["category"], string> = {
  politics: "text-blue-400",
  military: "text-orange-400",
  financials: "text-success",
  crypto: "text-amber-400",
  tech: "text-cyan-400",
  energy: "text-yellow-400",
  macro: "text-emerald-400",
}

export const feedItemVariants = {
  initial: {
    opacity: 0,
    height: 0,
    scale: 0.95,
  },
  animate: {
    opacity: 1,
    height: "auto" as const,
    scale: 1,
    transition: {
      height: { type: "spring" as const, stiffness: 500, damping: 30, duration: 0.4 },
      opacity: { duration: 0.25, delay: 0.05 },
      scale: { type: "spring" as const, stiffness: 400, damping: 25, delay: 0.05 },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    scale: 0.95,
    transition: {
      height: { duration: 0.2 },
      opacity: { duration: 0.15 },
    },
  },
}

// ── Helpers ──────────────────────────────────────────────────────────────────

export function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

function getBadgeForSource(source: MonitorSignal["source"]): { text: string; color: string } {
  switch (source) {
    case "x":
      return { text: "VERIFIED", color: "bg-primary/20 text-primary" }
    case "telegram":
      return { text: "CHANNEL", color: "bg-blue-500/20 text-blue-400" }
    case "news":
      return { text: "NEWS", color: "bg-blue-500/20 text-blue-400" }
    case "platform":
      return { text: "OFFICIAL", color: "bg-primary/20 text-primary" }
  }
}

export function highlightTweetText(text: string) {
  const parts = text.split(/(#\w+|@\w+|https?:\/\/\S+)/g)
  return parts.map((part, i) => {
    if (part.startsWith("#") || part.startsWith("@")) {
      return (
        <span key={i} className="text-blue-400">
          {part}
        </span>
      )
    }
    if (part.startsWith("http")) {
      return (
        <span key={i} className="text-blue-400 underline">
          {part}
        </span>
      )
    }
    return part
  })
}

function cleanXSignal(signal: MonitorSignal) {
  let { sourceName, headline, summary } = signal

  headline = headline.replace(/\s*-\s*(x\.com|twitter\.com)\s*$/i, "").trim()
  summary = summary.replace(/\s*-?\s*(x\.com|twitter\.com)\s*$/i, "").trim()

  if (sourceName === "Google News") {
    const dashIdx = signal.headline.lastIndexOf(" - ")
    if (dashIdx > 0) {
      const suffix = signal.headline.slice(dashIdx + 3).trim()
      if (suffix.toLowerCase() !== "x.com" && suffix.toLowerCase() !== "twitter.com" && suffix) {
        sourceName = suffix
      } else {
        sourceName = "X Post"
      }
    } else {
      sourceName = "X Post"
    }
  }

  return { sourceName, headline, summary }
}

// ── Category color map for dropdown accents ─────────────────────────────────

const DROPDOWN_ACCENT_COLORS: Record<string, { border: string; bg: string; text: string; glow: string }> = {
  politics: { border: "border-blue-500/40", bg: "bg-blue-500/5", text: "text-blue-400", glow: "shadow-blue-500/20" },
  military: { border: "border-orange-500/40", bg: "bg-orange-500/5", text: "text-orange-400", glow: "shadow-orange-500/20" },
  financials: { border: "border-emerald-500/40", bg: "bg-emerald-500/5", text: "text-emerald-400", glow: "shadow-emerald-500/20" },
  crypto: { border: "border-amber-500/40", bg: "bg-amber-500/5", text: "text-amber-400", glow: "shadow-amber-500/20" },
  tech: { border: "border-cyan-500/40", bg: "bg-cyan-500/5", text: "text-cyan-400", glow: "shadow-cyan-500/20" },
  energy: { border: "border-yellow-500/40", bg: "bg-yellow-500/5", text: "text-yellow-400", glow: "shadow-yellow-500/20" },
  macro: { border: "border-emerald-500/40", bg: "bg-emerald-500/5", text: "text-emerald-400", glow: "shadow-emerald-500/20" },
}

// ── Related Markets Dropdown ────────────────────────────────────────────────

function RelatedMarketsDropdown({
  markets,
  category,
}: {
  markets: MonitorSignal["relatedMarketDetails"]
  category: string
}) {
  const [isVisible, setIsVisible] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const hasTriggered = useRef(false)

  const accent = DROPDOWN_ACCENT_COLORS[category] ?? DROPDOWN_ACCENT_COLORS.crypto

  // Random delay before appearing (simulate AI finding related markets)
  useEffect(() => {
    if (!markets || markets.length === 0 || hasTriggered.current) return
    hasTriggered.current = true
    const delay = 500 + Math.random() * 1000 // 0.5–1.5 seconds
    const timer = setTimeout(() => setIsVisible(true), delay)
    return () => clearTimeout(timer)
  }, [markets])

  if (!markets || markets.length === 0) return null

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, height: 0, scale: 0.95 }}
          animate={{ opacity: 1, height: "auto", scale: 1 }}
          exit={{ opacity: 0, height: 0, scale: 0.95 }}
          transition={{
            height: { type: "spring", stiffness: 400, damping: 28 },
            opacity: { duration: 0.3 },
            scale: { type: "spring", stiffness: 300, damping: 20 },
          }}
          className="overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Dropdown trigger button */}
          <button
            onClick={() => setIsOpen((prev) => !prev)}
            className={cn(
              "flex items-center gap-2 w-full px-3 py-2 rounded-lg border transition-all duration-200",
              accent.border,
              accent.bg,
              isOpen ? `shadow-md ${accent.glow}` : "hover:shadow-sm",
            )}
          >
            <Sparkles className={cn("h-3.5 w-3.5 shrink-0", accent.text)} />
            <span className={cn("text-[11px] font-semibold font-display", accent.text)}>
              AI found {markets.length} related market{markets.length > 1 ? "s" : ""}
            </span>
            <motion.div
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="ml-auto"
            >
              <ChevronDown className={cn("h-3.5 w-3.5", accent.text)} />
            </motion.div>
          </button>

          {/* Expanded market list */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{
                  height: { type: "spring", stiffness: 500, damping: 30 },
                  opacity: { duration: 0.2, delay: 0.05 },
                }}
                className="overflow-hidden"
              >
                <div className={cn(
                  "mt-1.5 rounded-lg border divide-y divide-border/30 overflow-hidden",
                  accent.border,
                  "bg-secondary/20",
                )}>
                  {markets.map((m) => {
                    const yesPercent = (m.yesPrice * 100).toFixed(0)
                    const noPercent = (m.noPrice * 100).toFixed(0)
                    const aiPercent = m.aiPrediction ? (m.aiPrediction * 100).toFixed(0) : null
                    const isAiBullish = m.aiSignal?.includes("buy")

                    return (
                      <Link
                        key={m.id}
                        href={`/market/${m.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-secondary/40 transition-colors group/market"
                      >
                        {/* Market avatar with platform badge */}
                        <div className="relative shrink-0">
                          {m.imageUrl ? (
                            <img
                              src={m.imageUrl}
                              alt=""
                              className="w-7 h-7 rounded-md object-cover"
                            />
                          ) : (
                            <div className={cn(
                              "w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold font-display border",
                              accent.border,
                              accent.bg,
                              accent.text,
                            )}>
                              {m.title.charAt(0).toUpperCase()}
                            </div>
                          )}
                          {/* Platform icon badge */}
                          <div className="absolute -bottom-0.5 -right-0.5">
                            {m.source === "polymarket" ? (
                              <div className="w-3.5 h-3.5 rounded-[2px] overflow-hidden">
                                <Image
                                  src="/polymarket/logos/icon-blue.svg"
                                  alt="PM"
                                  width={14}
                                  height={14}
                                  className="object-cover"
                                />
                              </div>
                            ) : m.source === "kalshi" ? (
                              <div className="w-3.5 h-3.5 rounded-[2px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                                <Image
                                  src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                                  alt="KL"
                                  width={8}
                                  height={6}
                                  className="object-contain"
                                />
                              </div>
                            ) : null}
                          </div>
                        </div>

                        {/* Market name */}
                        <span className="text-[11px] text-foreground font-medium flex-1 min-w-0 group-hover/market:text-white transition-colors line-clamp-2">
                          {m.title}
                        </span>

                        {/* Yes / No prices */}
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] text-muted-foreground uppercase">Yes</span>
                            <span className="text-[11px] font-mono font-bold text-success">{yesPercent}¢</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] text-muted-foreground uppercase">No</span>
                            <span className="text-[11px] font-mono font-bold text-destructive">{noPercent}¢</span>
                          </div>
                        </div>

                        {/* AI Prediction */}
                        {aiPercent && (
                          <div className={cn(
                            "flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-semibold shrink-0",
                            isAiBullish
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive"
                          )}>
                            {isAiBullish ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                            {aiPercent}%
                          </div>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Attachment image with error handling ─────────────────────────────────────

function AttachmentImage({ att }: { att: { kind: string; src: string; thumb?: string } }) {
  const [error, setError] = useState(false)
  if (error) return <div className="aspect-video bg-secondary/50" />
  return (
    <div className="relative aspect-video bg-secondary/50">
      <Image
        src={att.thumb || att.src}
        alt=""
        fill
        className="object-cover"
        unoptimized
        onError={() => setError(true)}
      />
      {att.kind === "video" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-black/60 flex items-center justify-center">
            <div className="w-0 h-0 border-l-[10px] border-l-white border-y-[6px] border-y-transparent ml-0.5" />
          </div>
        </div>
      )}
    </div>
  )
}

// ── Card Components ──────────────────────────────────────────────────────────

function XPostCard({ signal, isNew }: { signal: MonitorSignal; isNew: boolean }) {
  const [imgError, setImgError] = useState(false)
  const [contentImgError, setContentImgError] = useState(false)
  const catColor = CATEGORY_COLORS[signal.category]
  const { sourceName, headline, summary } = cleanXSignal(signal)

  const avatarUrl = signal.sourceAvatarUrl ||
    (signal.sourceHandle ? `https://unavatar.io/x/${signal.sourceHandle.replace("@", "")}` : null)

  const handleClick = () => {
    if (signal.sourceUrl) {
      window.open(signal.sourceUrl, "_blank", "noopener,noreferrer")
    }
  }

  const headlineNorm = headline.toLowerCase().trim()
  const summaryNorm = summary.toLowerCase().trim()
  const showSummary =
    summary &&
    !summaryNorm.startsWith(headlineNorm) &&
    !headlineNorm.startsWith(summaryNorm)

  return (
    <div
      className={cn(
        "relative flex gap-3 p-4 border-b border-border hover:bg-secondary/30 transition-colors",
        signal.sourceUrl ? "cursor-pointer" : "cursor-default"
      )}
      onClick={handleClick}
    >
      {isNew && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ backgroundColor: "rgba(212, 255, 43, 0.12)" }}
          animate={{ backgroundColor: "rgba(212, 255, 43, 0)" }}
          transition={{ duration: 1.8, ease: "easeOut" }}
        />
      )}
      {isNew && (
        <motion.div
          className="absolute left-0 top-0 bottom-0 w-[2px] bg-primary"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 2, ease: "easeOut", delay: 0.3 }}
        />
      )}

      <div className="relative shrink-0">
        {avatarUrl && !imgError ? (
          <Image
            src={avatarUrl}
            alt={sourceName}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-cover"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-[#1a1a2e] border border-border/50 flex items-center justify-center text-sm font-bold font-display text-foreground">
            {sourceName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-background border border-border flex items-center justify-center">
          <XIcon className="w-2.5 h-2.5 text-foreground" />
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-bold font-display truncate">{sourceName}</span>
          {signal.sourceHandle && (
            <span className="text-[13px] text-muted-foreground truncate">{signal.sourceHandle}</span>
          )}
          <span className="text-[13px] text-muted-foreground shrink-0">·</span>
          <span className="text-[13px] text-muted-foreground shrink-0">{getTimeAgo(signal.timestamp)}</span>
          {signal.sourceUrl && (
            <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={cn(
              "h-5 px-2 rounded-full border border-border text-[10px] font-semibold flex items-center uppercase",
              signal.severity === "critical"
                ? "text-destructive border-destructive/30"
                : signal.severity === "high"
                  ? "text-amber-400 border-amber-400/30"
                  : "text-muted-foreground"
            )}
          >
            {signal.severity}
          </span>
          <span
            className={cn(
              "h-5 px-2 rounded-full bg-secondary/80 text-[10px] font-semibold flex items-center gap-1 uppercase",
              catColor
            )}
          >
            {signal.category}
          </span>
        </div>

        <p className="text-[13px] text-foreground leading-relaxed">
          {highlightTweetText(headline)}
          {showSummary && (
            <>
              {" "}
              <span className="text-muted-foreground">
                {highlightTweetText(summary)}
              </span>
            </>
          )}
        </p>

        {signal.attachments && signal.attachments.length > 0 ? (
          <div className={cn(
            "grid gap-1 rounded-lg overflow-hidden border border-border/50",
            signal.attachments.length === 1 ? "grid-cols-1" : "grid-cols-2"
          )}>
            {signal.attachments.slice(0, 4).map((att, i) => (
              <AttachmentImage key={i} att={att} />
            ))}
          </div>
        ) : signal.imageUrl && !contentImgError && signal.imageUrl !== avatarUrl ? (
          <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-border/50 bg-secondary/50">
            <Image
              src={signal.imageUrl}
              alt=""
              fill
              className="object-cover"
              unoptimized
              onError={() => setContentImgError(true)}
            />
          </div>
        ) : null}

        {signal.relatedMarketMove && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border/50 bg-secondary/30 w-fit">
            <BarChart3 className="h-3 w-3 text-primary" />
            <span className="text-[11px] font-mono font-semibold text-primary">
              {signal.relatedMarketMove}
            </span>
          </div>
        )}

        <RelatedMarketsDropdown markets={signal.relatedMarketDetails} category={signal.category} />
      </div>
    </div>
  )
}

function NonXCard({ signal, isNew }: { signal: MonitorSignal; isNew: boolean }) {
  const [imgError, setImgError] = useState(false)
  const badge = getBadgeForSource(signal.source)
  const catColor = CATEGORY_COLORS[signal.category]
  const isSocialTrade = signal.type === "social_trade"
  const traderNickname = isSocialTrade ? signal.sourceName : null

  const handleClick = () => {
    if (signal.sourceUrl) {
      window.open(signal.sourceUrl, "_blank", "noopener,noreferrer")
    }
  }

  return (
    <div
      className={cn(
        "relative flex flex-col gap-2.5 p-4 border-b border-border hover:bg-secondary/30 transition-colors",
        signal.sourceUrl ? "cursor-pointer" : "cursor-default"
      )}
      onClick={handleClick}
    >
      {isNew && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ backgroundColor: "rgba(212, 255, 43, 0.12)" }}
          animate={{ backgroundColor: "rgba(212, 255, 43, 0)" }}
          transition={{ duration: 1.8, ease: "easeOut" }}
        />
      )}
      {isNew && (
        <motion.div
          className="absolute left-0 top-0 bottom-0 w-[2px] bg-primary"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 2, ease: "easeOut", delay: 0.3 }}
        />
      )}

      <div className="flex gap-3">
        {signal.imageUrl && !imgError ? (
          <div className="relative w-[72px] h-[72px] rounded overflow-hidden border border-border/50 bg-secondary/50 shrink-0">
            <Image
              src={signal.imageUrl}
              alt=""
              fill
              className="object-cover"
              unoptimized
              onError={() => setImgError(true)}
            />
          </div>
        ) : signal.sourceAvatarUrl && !imgError ? (
          <Image
            src={signal.sourceAvatarUrl}
            alt={signal.sourceName}
            width={32}
            height={32}
            className="w-8 h-8 rounded-full object-cover shrink-0"
            unoptimized
            onError={() => setImgError(true)}
          />
        ) : isSocialTrade ? (
          <div className="w-8 h-8 rounded-full bg-secondary border border-border/50 flex items-center justify-center text-[11px] font-bold text-[#D4FF2B] shrink-0 font-display">
            {signal.sourceName.replace(/^@/, "").charAt(0).toUpperCase()}
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-[13px] font-bold text-muted-foreground shrink-0">
            {signal.countryFlag}
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {traderNickname ? (
              <span className="text-[11px] font-medium text-[#D4FF2B]">
                {traderNickname.startsWith("@") ? traderNickname : `@${traderNickname}`}
              </span>
            ) : (
              <span className="text-sm font-bold font-display">{signal.sourceName}</span>
            )}
            {signal.sourceHandle && (
              <span className="text-[13px] text-muted-foreground">{signal.sourceHandle}</span>
            )}
            {!isSocialTrade && (
              <span className={cn("h-[18px] px-1.5 rounded text-[9px] font-bold flex items-center", badge.color)}>
                {badge.text}
              </span>
            )}
            <span className="text-[13px] text-muted-foreground">·</span>
            <span className="text-[13px] text-muted-foreground">{getTimeAgo(signal.timestamp)}</span>
            {signal.sourceUrl && (
              <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground/50" />
            )}
          </div>

          <p className="text-[13px] text-foreground font-medium leading-snug line-clamp-2">
            {signal.headline}
          </p>

          {signal.summary && signal.summary !== signal.headline && (
            <p className="text-[12px] text-muted-foreground leading-relaxed line-clamp-2">
              {signal.summary}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {isSocialTrade ? (
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-semibold">
            Kalshi
          </span>
        ) : (
          <span className="h-5 px-2 rounded-full bg-secondary text-[10px] font-semibold text-muted-foreground flex items-center gap-1">
            {SOURCE_LABELS[signal.source]}
          </span>
        )}
        <span
          className={cn(
            "h-5 px-2 rounded-full border border-border text-[10px] font-semibold flex items-center uppercase",
            signal.severity === "critical"
              ? "text-destructive"
              : signal.severity === "high"
                ? "text-amber-400"
                : "text-muted-foreground"
          )}
        >
          {signal.severity}
        </span>
        <span
          className={cn(
            "h-5 px-2 rounded-full bg-success/10 text-[10px] font-semibold flex items-center gap-1 uppercase",
            catColor
          )}
        >
          {signal.category}
        </span>
      </div>

      {signal.relatedMarketMove && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono font-semibold text-primary">
            📈 {signal.relatedMarketMove}
          </span>
        </div>
      )}

      <RelatedMarketsDropdown markets={signal.relatedMarketDetails} category={signal.category} />
    </div>
  )
}

export function SignalFeedCard({ signal, isNew }: { signal: MonitorSignal; isNew: boolean }) {
  if (signal.source === "x") {
    return <XPostCard signal={signal} isNew={isNew} />
  }
  return <NonXCard signal={signal} isNew={isNew} />
}
