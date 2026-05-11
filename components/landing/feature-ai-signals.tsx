"use client"

import { useMemo, useState, useEffect } from "react"
import { motion } from "framer-motion"
import { ArrowRight, Lock } from "lucide-react"
import { mockAiPredictions, mockAiModelStats } from "@/lib/mock"
import { cn } from "@/lib/utils"

// ── Lookups ──────────────────────────────────────────────────────────────────

const SIGNAL_LABELS: Record<string, string> = {
  strong_buy: "Strong Buy",
  buy: "Buy",
  hold: "Hold",
  sell: "Sell",
  strong_sell: "Strong Sell",
}

const SIGNAL_STYLES: Record<string, { text: string; bg: string; ring: string }> = {
  strong_buy: { text: "text-success", bg: "bg-success/15", ring: "ring-success/30" },
  buy: { text: "text-success", bg: "bg-success/10", ring: "ring-success/20" },
  hold: { text: "text-muted-foreground", bg: "bg-muted/30", ring: "ring-muted/20" },
  sell: { text: "text-destructive", bg: "bg-destructive/10", ring: "ring-destructive/20" },
  strong_sell: { text: "text-destructive", bg: "bg-destructive/15", ring: "ring-destructive/30" },
}

// ── Types ────────────────────────────────────────────────────────────────────

interface Prediction {
  id: string
  title: string
  imageUrl?: string
  currentPrice: number
  aiPrediction: number
  alpha: number
  signal: string
  confidence: string
  reasoning: string
  sparklineData: number[]
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  const width = 96
  const height = 26
  const pad = 2
  const data = points.length > 1 ? points : [0.5, 0.5]
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const stepX = (width - pad * 2) / (data.length - 1)
  const path = data
    .map((v, i) => {
      const x = pad + i * stepX
      const y = pad + (1 - (v - min) / range) * (height - pad * 2)
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
  const color = up ? "rgb(34,197,94)" : "rgb(239,68,68)"
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0"
      aria-hidden
    >
      <path
        d={path}
        stroke={color}
        strokeWidth="1.4"
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity={0.85}
      />
    </svg>
  )
}

// ── Component ────────────────────────────────────────────────────────────────

export function FeatureAiSignals() {
  const predictions = useMemo(
    () => mockAiPredictions.slice(0, 3) as Prediction[],
    [],
  )
  const stats = mockAiModelStats

  const sorted = useMemo(
    () => [...predictions].sort((a, b) => Math.abs(b.alpha) - Math.abs(a.alpha)),
    [predictions],
  )
  const featured = sorted[0]
  const others = sorted.slice(1, 3)

  if (!featured) return null

  return (
    <div className="relative w-full max-w-[600px] mx-auto">
      <div className="relative rounded-2xl border border-white/[0.08] bg-[#0a0a0a]/85 backdrop-blur-xl overflow-hidden">

        {/* Header — minimal */}
        <div className="relative px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 flex items-start justify-between gap-3 sm:gap-4">
          <div>
            <h3 className="text-[16px] sm:text-[18px] font-bold tracking-tight text-foreground font-display mb-1 sm:mb-1.5">
              AI Engine
            </h3>
            <p className="text-[11px] sm:text-[12px] text-muted-foreground/80 leading-snug">
              <span className="text-foreground/90 font-mono tabular-nums font-semibold">
                {stats.overallAccuracy.toFixed(1)}%
              </span>
              {" "}accuracy ·{" "}
              <span className="text-foreground/90 font-mono tabular-nums font-semibold">
                {stats.signalsToday}
              </span>
              {" "}signals
            </p>
          </div>
          <ComingSoonBadge />
        </div>

        {/* Desktop: featured + compact rows */}
        <div className="hidden sm:block">
          <FeaturedPrediction prediction={featured} />
          <div className="relative pb-2">
            {others.map((p, i) => (
              <CompactRow key={p.id} prediction={p} index={i} />
            ))}
          </div>
        </div>

        {/* Mobile: card stack */}
        <div className="sm:hidden relative px-3 pb-3 flex flex-col gap-2.5">
          <MobileSignalCard prediction={featured} featured />
          {others.map((p, i) => (
            <MobileSignalCard key={p.id} prediction={p} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Coming Soon ───────────────────────────────────────────────────────────────

function ComingSoonBadge() {
  return (
    <span className="shrink-0 inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-full bg-primary/10 border border-primary/30">
      <Lock className="h-3 w-3 text-primary" strokeWidth={2.5} />
      <span className="text-[10px] font-bold tracking-[0.16em] text-primary uppercase">
        Coming Soon
      </span>
    </span>
  )
}

// ── Featured prediction (largest, highest-alpha) ─────────────────────────────

function ImgPlaceholder({ img }: { img: { imageUrl?: string } }) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setError(false)
  }, [img.imageUrl])

  if (!img.imageUrl || error) {
    return (
      <div className="h-11 w-11 rounded-lg shrink-0 bg-gradient-to-br from-primary/30 to-primary/5 ring-1 ring-white/15" />
    )
  }

  return (
    <div className="relative h-11 w-11 shrink-0">
      {!loaded && (
        <div className="absolute inset-0 h-11 w-11 rounded-lg bg-white/[0.06] animate-pulse" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.imageUrl}
        alt=""
        className="h-11 w-11 rounded-lg object-cover shrink-0 bg-muted ring-1 ring-white/15"
        style={{ visibility: loaded ? "visible" : "hidden" }}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
      />
    </div>
  )
}

function ImgPlaceholderSmall({ img }: { img: { imageUrl?: string } }) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setError(false)
  }, [img.imageUrl])

  if (!img.imageUrl || error) {
    return (
      <div className="h-8 w-8 rounded-md shrink-0 bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-white/10" />
    )
  }

  return (
    <div className="relative h-8 w-8 shrink-0">
      {!loaded && (
        <div className="absolute inset-0 h-8 w-8 rounded-md bg-white/[0.06] animate-pulse" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.imageUrl}
        alt=""
        className="h-8 w-8 rounded-md object-cover shrink-0 bg-muted ring-1 ring-white/10"
        style={{ visibility: loaded ? "visible" : "hidden" }}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
      />
    </div>
  )
}

function FeaturedPrediction({ prediction }: { prediction: Prediction }) {
  const sigStyle = SIGNAL_STYLES[prediction.signal] ?? SIGNAL_STYLES.hold
  const sigLabel = SIGNAL_LABELS[prediction.signal] ?? prediction.signal
  const marketPct = Math.round(prediction.currentPrice * 100)
  const aiPct = Math.round(prediction.aiPrediction * 100)
  const alphaUp = prediction.alpha > 0
  const sparkUp = prediction.alpha >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.25, 0.1, 0.25, 1] }}
      className="relative mx-4 mt-1 mb-3 rounded-xl border border-white/[0.08] p-4"
    >
      {/* Top row: image + title + signal */}
      <div className="flex items-start gap-3">
        <ImgPlaceholder img={prediction} />

        <div className="flex-1 min-w-0">
          <p className="text-[15px] text-foreground font-semibold leading-tight tracking-tight font-display line-clamp-2">
            {prediction.title}
          </p>
          <p className="text-[12px] text-muted-foreground/70 mt-1 line-clamp-1 leading-snug">
            {prediction.reasoning}
          </p>
        </div>

        <span
          className={cn(
            "shrink-0 inline-flex items-center justify-center px-2.5 h-[24px] rounded-md text-[11px] font-bold tracking-wide ring-1",
            sigStyle.bg,
            sigStyle.text,
            sigStyle.ring
          )}
        >
          {sigLabel}
        </span>
      </div>

      {/* Bottom row: prices + alpha + sparkline */}
      <div className="flex items-center gap-4 mt-4">
        <div className="flex items-baseline gap-2">
          <span className="text-[24px] font-bold font-mono text-foreground tabular-nums leading-none tracking-tight">
            {marketPct}
            <span className="text-[14px] text-muted-foreground/60 ml-0.5">¢</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50" />
          <span className="text-[24px] font-bold font-mono text-primary tabular-nums leading-none tracking-tight">
            {aiPct}
            <span className="text-[14px] text-primary/60 ml-0.5">¢</span>
          </span>
        </div>

        <span
          className={cn(
            "px-2 h-[22px] inline-flex items-center rounded-md text-[11px] font-bold font-mono tabular-nums",
            alphaUp ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
          )}
        >
          {alphaUp ? "+" : ""}
          {prediction.alpha.toFixed(1)}% α
        </span>

        <div className="ml-auto">
          <Sparkline points={prediction.sparklineData} up={sparkUp} />
        </div>
      </div>
    </motion.div>
  )
}

// ── Compact row (smaller, secondary predictions) ──────────────────────────────

function CompactRow({ prediction, index }: { prediction: Prediction; index: number }) {
  const sigStyle = SIGNAL_STYLES[prediction.signal] ?? SIGNAL_STYLES.hold
  const sigLabel = SIGNAL_LABELS[prediction.signal] ?? prediction.signal
  const marketPct = Math.round(prediction.currentPrice * 100)
  const aiPct = Math.round(prediction.aiPrediction * 100)
  const alphaUp = prediction.alpha > 0

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.3 + index * 0.07, ease: [0.25, 0.1, 0.25, 1] }}
      className="relative px-6 py-3 flex items-center gap-3 border-t border-white/[0.05] hover:bg-white/[0.015] transition-colors"
    >
      <ImgPlaceholderSmall img={prediction} />

      <div className="flex-1 min-w-0">
        <p className="text-[12.5px] text-foreground/95 font-medium leading-snug truncate tracking-tight">
          {prediction.title}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 text-[12px] font-mono tabular-nums w-[100px] justify-end">
        <span className="text-muted-foreground/80">{marketPct}¢</span>
        <ArrowRight className="h-3 w-3 text-muted-foreground/40" />
        <span className="text-primary font-semibold">{aiPct}¢</span>
      </div>

      <span
        className={cn(
          "shrink-0 w-[52px] text-right text-[11px] font-mono font-bold tabular-nums",
          alphaUp ? "text-success" : "text-destructive"
        )}
      >
        {alphaUp ? "+" : ""}
        {prediction.alpha.toFixed(1)}%
      </span>

      <span
        className={cn(
          "shrink-0 inline-flex items-center justify-center w-[72px] h-[20px] rounded text-[10px] font-bold tracking-wide",
          sigStyle.bg,
          sigStyle.text
        )}
      >
        {sigLabel}
      </span>
    </motion.div>
  )
}

// ── Mobile signal card ────────────────────────────────────────────────────────

function MobileSignalCard({
  prediction,
  featured,
}: {
  prediction: Prediction
  featured?: boolean
}) {
  const sigStyle = SIGNAL_STYLES[prediction.signal] ?? SIGNAL_STYLES.hold
  const sigLabel = SIGNAL_LABELS[prediction.signal] ?? prediction.signal
  const marketPct = Math.round(prediction.currentPrice * 100)
  const aiPct = Math.round(prediction.aiPrediction * 100)
  const alphaUp = prediction.alpha > 0
  const sparkUp = prediction.alpha >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.15, ease: [0.25, 0.1, 0.25, 1] }}
      className={cn(
        "relative rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 overflow-hidden",
        featured && "border-primary/20 bg-primary/[0.03] ring-1 ring-primary/15"
      )}
    >
      {/* Accent glow top-right */}
      <div className="absolute -top-10 -right-8 h-20 w-20 rounded-full bg-primary/8 blur-2xl pointer-events-none" />

      {/* Top: image + title */}
      <div className="flex items-start gap-3 mb-3 relative">
        <ImgPlaceholder img={prediction} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] text-foreground font-semibold leading-snug tracking-tight line-clamp-2">
            {prediction.title}
          </p>
          <p className="text-[11px] text-muted-foreground/60 mt-0.5 line-clamp-1">
            {prediction.reasoning}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 inline-flex items-center justify-center px-2 h-[22px] rounded-md text-[10px] font-bold tracking-wide ring-1",
            sigStyle.bg,
            sigStyle.text,
            sigStyle.ring
          )}
        >
          {sigLabel}
        </span>
      </div>

      {/* Bottom: prices → alpha + sparkline */}
      <div className="flex items-center justify-between relative">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[20px] font-bold font-mono text-foreground/80 tabular-nums leading-none tracking-tight">
            {marketPct}
            <span className="text-[12px] text-muted-foreground/50 ml-0.5">¢</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50" />
          <span className="text-[20px] font-bold font-mono text-primary tabular-nums leading-none tracking-tight">
            {aiPct}
            <span className="text-[12px] text-primary/50 ml-0.5">¢</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              "px-2 h-[20px] inline-flex items-center rounded-md text-[11px] font-bold font-mono tabular-nums",
              alphaUp
                ? "bg-success/15 text-success"
                : "bg-destructive/15 text-destructive"
            )}
          >
            {alphaUp ? "+" : ""}
            {prediction.alpha.toFixed(1)}% α
          </span>
          <Sparkline points={prediction.sparklineData} up={sparkUp} />
        </div>
      </div>
    </motion.div>
  )
}
