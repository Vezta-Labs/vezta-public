"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { FileText, Send, TrendingUp, TrendingDown, Globe2, ArrowUpRight } from "lucide-react"
import { XIcon } from "@/components/icons/x-icon"
import { cn } from "@/lib/utils"

// ── Landing mock convergence data ─────────────────────────────────────────────
//
// Three news signals from different sources that all converge on the same
// market — a Middle East escalation scenario.  This makes the convergence
// visualization coherent: all 3 cards are about the same unfolding story
// and their connecting lines lead to the same market card.

const LANDING_CONVERGENCE_DATA = [
  {
    id: "landing-news-1",
    source: "telegram" as const,
    sourceName: "Clash Report",
    headline: "Explosions reported across Beirut southern suburbs",
    countryFlag: "🇱🇧",
    severity: "critical" as const,
    timestamp: new Date(Date.now() - 120_000),
    marketTitle: "Iran-Israel escalation",
    yesPrice: 0.82,
    side: "YES" as const,
    moveCents: +22,
  },
  {
    id: "landing-news-2",
    source: "x" as const,
    sourceName: "CENTCOM",
    headline: "Iranian fast boats swarm US destroyer in Persian Gulf",
    countryFlag: "🇰🇼",
    severity: "critical" as const,
    timestamp: new Date(Date.now() - 300_000),
    marketTitle: "Iran-Israel escalation",
    yesPrice: 0.76,
    side: "YES" as const,
    moveCents: +25,
  },
  {
    id: "landing-news-3",
    source: "news" as const,
    sourceName: "Al Jazeera",
    headline: "Houthis launch anti-ship missiles at Red Sea tanker",
    countryFlag: "🇾🇪",
    severity: "critical" as const,
    timestamp: new Date(Date.now() - 480_000),
    marketTitle: "Iran-Israel escalation",
    yesPrice: 0.79,
    side: "YES" as const,
    moveCents: +14,
  },
]

// ── Types ────────────────────────────────────────────────────────────────────

type CardSource = "x" | "telegram" | "news" | "platform"
type Severity = "critical" | "high" | "low"

interface NewsData {
  id: string
  source: CardSource
  sourceName: string
  headline: string
  countryFlag: string
  severity: Severity
  timestamp: Date
}

interface MarketData {
  title: string
  yesPrice: number
  imageUrl?: string
  source?: string
  moveCents?: number
}

// ── Card components ──────────────────────────────────────────────────────────

function timeAgoShort(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

function sourceMeta(source: CardSource): {
  Icon: React.ComponentType<{ className?: string }>
  label: string
  pillBg: string
  pillText: string
} {
  if (source === "x")
    return { Icon: XIcon, label: "X", pillBg: "bg-foreground/10", pillText: "text-foreground" }
  if (source === "telegram")
    return {
      Icon: Send,
      label: "TELEGRAM",
      pillBg: "bg-blue-500/15",
      pillText: "text-blue-400",
    }
  return {
    Icon: FileText,
    label: "NEWS",
    pillBg: "bg-blue-500/15",
    pillText: "text-blue-400",
  }
}

function severityMeta(severity: Severity): {
  label: string
  text: string
  dot: string
  accent: string
} {
  if (severity === "critical")
    return {
      label: "CRITICAL",
      text: "text-destructive",
      dot: "bg-destructive",
      accent: "from-destructive/70",
    }
  if (severity === "high")
    return {
      label: "HIGH",
      text: "text-orange-400",
      dot: "bg-orange-400",
      accent: "from-orange-400/70",
    }
  return {
    label: "LOW",
    text: "text-muted-foreground",
    dot: "bg-muted-foreground",
    accent: "from-muted-foreground/40",
  }
}

const NewsCard = ({ news }: { news: NewsData }) => {
  const src = sourceMeta(news.source)
  const sev = severityMeta(news.severity)

  return (
    <div className="relative w-[240px] rounded-xl border border-white/10 bg-[#0a0a0a]/85 backdrop-blur-xl p-3.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden">
      <div
        className={cn(
          "absolute left-0 top-3 bottom-3 w-[2px] rounded-full bg-gradient-to-b to-transparent",
          sev.accent
        )}
      />
      <div className="absolute -top-12 -right-8 h-24 w-24 rounded-full bg-primary/10 blur-2xl pointer-events-none" />

      <div className="flex items-center gap-1.5 mb-2 min-w-0 relative">
        <span
          className={cn(
            "inline-flex items-center gap-1 h-[18px] px-1.5 rounded-md text-[9px] font-bold font-mono tracking-wider",
            src.pillBg,
            src.pillText
          )}
        >
          <src.Icon className="h-2.5 w-2.5" />
          {src.label}
        </span>
        <span className="text-[10px] text-muted-foreground/80 truncate font-mono">
          {news.sourceName}
        </span>
        <span className="text-[10px] text-muted-foreground/50 ml-auto shrink-0 tabular-nums">
          {timeAgoShort(news.timestamp)}
        </span>
      </div>

      <p className="text-[12.5px] text-foreground font-semibold leading-[1.35] line-clamp-2 tracking-tight relative">
        {news.headline}
      </p>

      <div className="flex items-center gap-2 mt-2.5 relative">
        <span className="text-sm leading-none">{news.countryFlag}</span>
        <span className="flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span
              className={cn("absolute inset-0 rounded-full opacity-75 animate-ping", sev.dot)}
            />
            <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", sev.dot)} />
          </span>
          <span
            className={cn(
              "text-[9px] uppercase tracking-[0.12em] font-bold font-mono",
              sev.text
            )}
          >
            {sev.label}
          </span>
        </span>
      </div>
    </div>
  )
}

const MarketCard = ({ market, count }: { market: MarketData; count: number }) => {
  // Clamp away from 0/100 so display reads as a real prediction market price.
  const clamped = Math.min(0.99, Math.max(0.01, market.yesPrice))
  const yesPct = Math.round(clamped * 100)
  const noPct = 100 - yesPct
  const leadingYes = yesPct >= noPct
  const sourceLabel = market.source
    ? market.source === "polymarket"
      ? "Polymarket"
      : market.source === "kalshi"
        ? "Kalshi"
        : market.source.charAt(0).toUpperCase() + market.source.slice(1)
    : null
  const move = market.moveCents
  const moveUp = typeof move === "number" && move > 0

  return (
    <div className="relative w-[280px] rounded-xl border border-primary/30 bg-[#0a0a0a]/90 backdrop-blur-xl p-4 shadow-[0_25px_70px_-15px_rgba(212,255,43,0.25)] overflow-hidden">
      <div className="absolute inset-0 rounded-xl ring-1 ring-primary/20 pointer-events-none" />
      <div className="absolute -top-16 -right-10 h-36 w-36 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="flex items-center gap-1.5 mb-3 relative">
        <span className="inline-flex items-center gap-1 h-[18px] px-1.5 rounded-md text-[9px] font-bold font-mono tracking-wider bg-primary/15 text-primary">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 rounded-full bg-primary opacity-60 animate-ping" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          MARKET
        </span>
        <span className="text-[10px] text-primary/80 font-mono uppercase tracking-wider">
          {count} signals
        </span>
        <span className="text-[9px] text-muted-foreground/60 font-mono uppercase tracking-wider ml-auto">
          Converging
        </span>
      </div>

      <div className="flex items-start gap-2.5 mb-3 relative">
        {market.imageUrl ? (
          <img
            src={market.imageUrl}
            alt=""
            className="h-10 w-10 rounded-lg object-cover shrink-0 bg-muted ring-1 ring-white/15"
          />
        ) : (
          <div className="relative h-10 w-10 rounded-lg shrink-0 overflow-hidden ring-1 ring-primary/25 bg-gradient-to-br from-primary/25 via-primary/10 to-background flex items-center justify-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_28%,rgba(212,255,43,0.35),transparent_65%)]" />
            <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(212,255,43,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(212,255,43,0.12)_1px,transparent_1px)] [background-size:6px_6px]" />
            <Globe2 className="relative h-5 w-5 text-primary drop-shadow-[0_0_6px_rgba(212,255,43,0.5)]" strokeWidth={1.75} />
          </div>
        )}
        <p className="text-[14px] text-foreground font-semibold leading-[1.25] line-clamp-2 min-w-0 tracking-tight">
          {market.title}
        </p>
      </div>

      <div className="relative h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-3">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-success/70 to-success rounded-full"
          style={{ width: `${yesPct}%` }}
        />
      </div>

      <div className="flex items-end justify-between gap-2 relative">
        <div className="flex items-end gap-3">
          <div
            className={cn(
              "flex flex-col gap-0.5 transition-opacity",
              leadingYes ? "opacity-100" : "opacity-60"
            )}
          >
            <span className="text-[9px] uppercase tracking-[0.12em] font-mono text-success/70">
              YES
            </span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-[22px] font-bold font-mono tabular-nums leading-none tracking-tight text-success">
                {yesPct}
              </span>
              <span className="text-[11px] font-bold font-mono leading-none text-success/70">
                ¢
              </span>
            </div>
          </div>
          <span className="text-muted-foreground/30 text-[11px] font-mono leading-none mb-0.5">
            /
          </span>
          <div
            className={cn(
              "flex flex-col gap-0.5 transition-opacity",
              !leadingYes ? "opacity-100" : "opacity-60"
            )}
          >
            <span className="text-[9px] uppercase tracking-[0.12em] font-mono text-destructive/70">
              NO
            </span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-[22px] font-bold font-mono tabular-nums leading-none tracking-tight text-destructive">
                {noPct}
              </span>
              <span className="text-[11px] font-bold font-mono leading-none text-destructive/70">
                ¢
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          {typeof move === "number" && move !== 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 px-1.5 h-[20px] rounded text-[11px] font-bold font-mono tabular-nums",
                moveUp
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              )}
            >
              {moveUp ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {moveUp ? "+" : ""}
              {move}¢
            </span>
          )}
          {sourceLabel && (
            <span className="text-[9px] text-muted-foreground/70 uppercase tracking-[0.12em] font-mono">
              {sourceLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Convergence layout ───────────────────────────────────────────────────────
//
// 3 news cards stack vertically on the left; one larger market card on the
// right. SVG paths are computed from the actual rendered DOM positions of
// each card via refs + ResizeObserver, so curves visually connect to the
// right edge of each news card and the left edge of the market card.

// Tight cluster floating in front of the globe (right ~60% of viewport).
// 3 news cards stacked close together; single market card to their right.
const NEWS_POSITIONS = [
  { className: "top-[22%] left-[52%]", delay: 0.25 },
  { className: "top-[44%] left-[50%]", delay: 0.5 },
  { className: "top-[66%] left-[52%]", delay: 0.75 },
] as const

interface PathPoints {
  from: { x: number; y: number }
  to: { x: number; y: number }
}

// ── Mobile convergence layout ──────────────────────────────────────────────
//
// Market card centered at top → SVG branch lines → 3 news cards in a row below.
// Compact single-column design for small screens.

function MobileConvergence({
  newsItems,
  market,
}: {
  newsItems: NewsData[]
  market: MarketData
}) {
  const branchPath = useMemo(() => {
    const topX = 150
    const topY = 0
    const bottomY = 96
    return [
      { d: `M ${topX} ${topY} Q ${topX} ${bottomY * 0.5}, 30 ${bottomY}`, cx: 30 },
      { d: `M ${topX} ${topY} Q ${topX + 8} ${bottomY * 0.5}, 150 ${bottomY}`, cx: 150 },
      { d: `M ${topX} ${topY} Q ${topX} ${bottomY * 0.5}, 270 ${bottomY}`, cx: 270 },
    ]
  }, [])

  return (
    <div className="xl:hidden w-full">
      <div className="flex flex-col items-center gap-0 w-full">
        {/* Market card — compact, links to terminal */}
        <motion.div
          className="w-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
        >
          <Link href="/terminal" className="block pointer-events-auto">
            <CompactMarketCard market={market} count={newsItems.length} />
          </Link>
        </motion.div>

        {/* SVG branch lines — same style as desktop */}
        <motion.svg
          className="w-full h-24 -mt-1 -mb-1"
          viewBox="0 0 300 96"
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8, ease: "easeOut" }}
        >
          <defs>
            <linearGradient id="mobile-branch" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(212,255,43,0.05)" />
              <stop offset="60%" stopColor="rgba(212,255,43,0.6)" />
              <stop offset="100%" stopColor="rgba(212,255,43,0.95)" />
            </linearGradient>
            <radialGradient id="mobile-pulse" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="rgba(212,255,43,0.6)" />
              <stop offset="100%" stopColor="rgba(212,255,43,0)" />
            </radialGradient>
          </defs>
          {branchPath.map((p, i) => (
            <g key={i}>
              <path
                d={p.d}
                stroke="url(#mobile-branch)"
                strokeWidth="1.5"
                fill="none"
                strokeDasharray="5 5"
                strokeLinecap="round"
                opacity={0.9}
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="10"
                  to="0"
                  dur={`${0.9 + i * 0.15}s`}
                  repeatCount="indefinite"
                />
              </path>
              {/* Dot at news card (bottom) */}
              <circle cx={p.cx} cy="96" r="3.5" fill="rgb(212,255,43)" opacity={0.8}>
                <animate attributeName="opacity" values="0.4;1;0.4" dur="2s" repeatCount="indefinite" />
              </circle>
            </g>
          ))}
          {/* Pulse + dot at convergence point (top center) */}
          <circle cx="150" cy="0" r="14" fill="url(#mobile-pulse)">
            <animate attributeName="r" values="10;22;10" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.35;0.9;0.35" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <circle cx="150" cy="0" r="5" fill="rgb(212,255,43)" />
        </motion.svg>

        {/* 3 news cards in a row */}
        <motion.div
          className="flex flex-row gap-2 w-full justify-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.6, ease: "easeOut" }}
        >
          {newsItems.map((news, i) => (
            <Link key={news.id} href="/terminal" className="flex-1 min-w-0 pointer-events-auto">
              <CompactNewsCard news={news} index={i} />
            </Link>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

function CompactMarketCard({ market, count }: { market: MarketData; count: number }) {
  const clamped = Math.min(0.99, Math.max(0.01, market.yesPrice))
  const yesPct = Math.round(clamped * 100)
  const noPct = 100 - yesPct
  const move = market.moveCents
  const moveUp = typeof move === "number" && move > 0

  return (
    <div className="relative w-full rounded-xl border border-primary/25 bg-[#0a0a0a]/90 backdrop-blur-md p-3 shadow-[0_12px_40px_-8px_rgba(212,255,43,0.2)] overflow-hidden pointer-events-auto">
      <div className="absolute -top-10 -right-6 h-20 w-20 rounded-full bg-primary/12 blur-2xl pointer-events-none" />
      <div className="flex items-center gap-1.5 mb-1.5 relative">
        <span className="inline-flex items-center gap-1 h-[16px] px-1.5 rounded-md text-[8px] font-bold font-mono tracking-wider bg-primary/15 text-primary">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 rounded-full bg-primary opacity-60 animate-ping" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          MARKET · {count} signals
        </span>
      </div>
      <p className="text-[12px] text-foreground font-semibold leading-tight line-clamp-1 mb-2">
        {market.title}
      </p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
          <span className="text-success font-bold">{yesPct}¢ YES</span>
          <span className="text-muted-foreground/40">/</span>
          <span className="text-destructive font-bold">{noPct}¢ NO</span>
        </div>
        {typeof move === "number" && move !== 0 && (
          <span className={cn(
            "inline-flex items-center gap-0.5 px-1.5 h-[18px] rounded text-[10px] font-bold font-mono tabular-nums",
            moveUp ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
          )}>
            {moveUp ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
            {moveUp ? "+" : ""}{move}¢
          </span>
        )}
      </div>
    </div>
  )
}

function CompactNewsCard({ news, index }: { news: NewsData; index: number }) {
  const src = sourceMeta(news.source)
  const sev = severityMeta(news.severity)

  return (
    <motion.div
      className="relative rounded-xl border border-white/08 bg-[#0a0a0a]/80 backdrop-blur-md p-2 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)] overflow-hidden"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.7 + index * 0.08, ease: "easeOut" }}
    >
      <div
        className={cn(
          "absolute left-0 top-1.5 bottom-1.5 w-[1.5px] rounded-full bg-gradient-to-b to-transparent",
          sev.accent
        )}
      />
      <div className="flex items-center gap-1 mb-1">
        <span className={cn(
          "inline-flex items-center gap-0.5 h-[14px] px-1 rounded text-[7px] font-bold font-mono tracking-wider",
          src.pillBg,
          src.pillText
        )}>
          <src.Icon className="h-2 w-2" />
          {src.label}
        </span>
        <span className="text-[8px] text-muted-foreground/60 ml-auto tabular-nums">
          {timeAgoShort(news.timestamp)}
        </span>
      </div>
      <p className="text-[9.5px] text-foreground/90 font-medium leading-[1.25] line-clamp-2">
        {news.headline}
      </p>
      <div className="flex items-center gap-1 mt-1">
        <span className="text-[10px] leading-none">{news.countryFlag}</span>
        <span className={cn("text-[7px] uppercase tracking-wider font-bold font-mono", sev.text)}>
          {sev.label}
        </span>
      </div>
    </motion.div>
  )
}

export function FeatureGlobeCards() {
  const { newsItems, market } = useMemo(() => {
    // All 3 signals converge on the same market — use the one with the
    // largest move as the market card display value.
    const best =
      LANDING_CONVERGENCE_DATA.reduce((best, d, i) =>
        Math.abs(d.moveCents) > Math.abs(LANDING_CONVERGENCE_DATA[best].moveCents) ? i : best,
        0,
      )
    const bestSignal = LANDING_CONVERGENCE_DATA[best]

    return {
      newsItems: LANDING_CONVERGENCE_DATA.map((d) => ({
        id: d.id,
        source: d.source,
        sourceName: d.sourceName,
        headline: d.headline,
        countryFlag: d.countryFlag,
        severity: d.severity,
        timestamp: d.timestamp,
      })),
      market: {
        title: bestSignal.marketTitle,
        yesPrice: bestSignal.yesPrice,
        moveCents: bestSignal.moveCents,
      },
    }
  }, [])

  // Refs + measured pixel paths for the SVG connectors
  const containerRef = useRef<HTMLDivElement>(null)
  const newsRefs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ]
  const marketRef = useRef<HTMLDivElement>(null)
  const [paths, setPaths] = useState<PathPoints[]>([])
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  // News cards finish entering ~1.3s, market card ~1.7s. Reveal connectors
  // afterwards so the line draw doesn't compete with the card entrance.
  const [connectorsVisible, setConnectorsVisible] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setConnectorsVisible(true), 1800)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const recalc = () => {
      const container = containerRef.current
      const marketEl = marketRef.current
      if (!container || !marketEl) return
      const cRect = container.getBoundingClientRect()
      setSize({ w: cRect.width, h: cRect.height })
      const mRect = marketEl.getBoundingClientRect()
      const target = {
        x: mRect.left - cRect.left,
        y: mRect.top + mRect.height / 2 - cRect.top,
      }
      const next: PathPoints[] = []
      for (const ref of newsRefs) {
        if (!ref.current) continue
        const r = ref.current.getBoundingClientRect()
        next.push({
          from: { x: r.right - cRect.left, y: r.top + r.height / 2 - cRect.top },
          to: target,
        })
      }
      setPaths(next)
    }
    recalc()
    const ro = new ResizeObserver(recalc)
    if (containerRef.current) ro.observe(containerRef.current)
    if (marketRef.current) ro.observe(marketRef.current)
    for (const r of newsRefs) {
      if (r.current) ro.observe(r.current)
    }
    window.addEventListener("resize", recalc)
    // Re-measure after framer-motion entrance settles
    const t = setTimeout(recalc, 1200)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", recalc)
      clearTimeout(t)
    }
    // newsRefs is stable across renders (refs created once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newsItems.length, market])

  if (!market || newsItems.length < 3) return null

  return (
    <>
      {/* Mobile: vertical layout — market on top, 3 news cards in a row below */}
      <MobileConvergence newsItems={newsItems} market={market} />

      {/* Desktop: horizontal layout — news left, market right, SVG connectors */}
      <div
        ref={containerRef}
        className="absolute inset-0 z-30 pointer-events-none hidden xl:block"
      >
      {/* SVG connectors layer — uses pixel-accurate path coordinates */}
      {size.w > 0 && size.h > 0 && paths.length > 0 && (
        <motion.svg
          className="absolute inset-0"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: connectorsVisible ? 1 : 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <defs>
            <linearGradient id="convergence-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(212,255,43,0.05)" />
              <stop offset="60%" stopColor="rgba(212,255,43,0.6)" />
              <stop offset="100%" stopColor="rgba(212,255,43,0.95)" />
            </linearGradient>
            <radialGradient id="convergence-pulse" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="rgba(212,255,43,0.6)" />
              <stop offset="100%" stopColor="rgba(212,255,43,0)" />
            </radialGradient>
          </defs>

          {paths.map((p, i) => {
            const dx = p.to.x - p.from.x
            const c1 = { x: p.from.x + dx * 0.55, y: p.from.y }
            const c2 = { x: p.from.x + dx * 0.45, y: p.to.y }
            const d = `M ${p.from.x} ${p.from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p.to.x} ${p.to.y}`
            return (
              <g key={i}>
                <path
                  d={d}
                  stroke="url(#convergence-gradient)"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                  opacity={0.9}
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="10"
                    to="0"
                    dur={`${0.9 + i * 0.15}s`}
                    repeatCount="indefinite"
                  />
                </path>
                <circle cx={p.from.x} cy={p.from.y} r="3.5" fill="rgb(212,255,43)" opacity={0.8}>
                  <animate
                    attributeName="opacity"
                    values="0.4;1;0.4"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            )
          })}
          {/* Pulse + dot at the convergence point (market card left edge) */}
          {paths[0] && (
            <>
              <circle cx={paths[0].to.x} cy={paths[0].to.y} r="14" fill="url(#convergence-pulse)">
                <animate
                  attributeName="r"
                  values="10;22;10"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.35;0.9;0.35"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx={paths[0].to.x} cy={paths[0].to.y} r="5" fill="rgb(212,255,43)" />
            </>
          )}
        </motion.svg>
      )}

      {/* News cards */}
      {newsItems.map((news, i) => {
        const pos = NEWS_POSITIONS[i]
        return (
          <motion.div
            key={news.id}
            ref={newsRefs[i]}
            className={`absolute ${pos.className}`}
            initial={{ opacity: 0, x: -24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: pos.delay, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <NewsCard news={news} />
          </motion.div>
        )
      })}

      {/* Market card — vertical center matches middle news card */}
      <motion.div
        ref={marketRef}
        className="absolute top-[44%] right-[5%]"
        initial={{ opacity: 0, x: 28, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 1.0, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <MarketCard market={market} count={newsItems.length} />
      </motion.div>
    </div>
    </>
  )
}
