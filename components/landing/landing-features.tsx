"use client"

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useCallback,
  useState,
  useEffect,
} from "react"
import Image from "next/image"
import { motion, AnimatePresence, useIsPresent } from "framer-motion"
import { Layers, LineChart, ListOrdered, Zap } from "lucide-react"
import { FeatureGlobe } from "./feature-globe"
import { FeatureGlobeCards } from "./feature-globe-cards"
import { FeatureAiSignals } from "./feature-ai-signals"
import { Starfield } from "@/components/starfield"

const TERMINAL_CARDS = [
  {
    icon: Layers,
    title: "Unified",
    description:
      "Polymarket and Kalshi aggregated into one orderbook with smart routing.",
    side: "left" as const,
  },
  {
    icon: LineChart,
    title: "Real-Time",
    description:
      "Live probability charts and depth-of-book that update tick-by-tick.",
    side: "left" as const,
  },
  {
    icon: ListOrdered,
    title: "Multi-Outcome",
    description:
      "Trade YES/NO and N-way markets with full multi-outcome support.",
    side: "right" as const,
  },
  {
    icon: Zap,
    title: "Pro Orders",
    description:
      "Limit, TPSL, and sniper orders with the latency a serious trader needs.",
    side: "right" as const,
  },
] as const

const FEATURES = [
  {
    label: "01",
    title: "Pro Trading Terminal",
    description:
      "Aggregate and trade prediction markets from Polymarket and Kalshi in one unified terminal. Real-time charts, depth-of-book, multi-outcome support — everything a serious trader needs.",
    highlights: [
      "Unified orderbook across platforms",
      "Real-time probability charts",
      "Advanced order types (limit, TPSL, sniper)",
    ],
    layout: "terminal" as const,
  },
  {
    label: "02",
    title: "Real-Time Whale\nMonitor",
    description:
      "Track market-moving events across the globe in real-time. Our 3D monitor surfaces critical geopolitical, financial, and crypto signals with instant market impact analysis.",
    highlights: [
      "Live geopolitical signal tracking",
      "Interactive 3D globe visualization",
      "Instant market impact correlation",
    ],
    layout: "globe" as const,
  },
  {
    label: "03",
    title: "AI-Powered Trading\nSignals",
    description:
      "Our AI engine analyzes market data, news sentiment, and on-chain activity to surface high-alpha predictions before the market catches up.",
    highlights: [
      "73%+ historical accuracy",
      "Real-time alpha detection",
      "Multi-factor signal scoring",
    ],
    layout: "split-reversed" as const,
  },
] as const

export interface LandingFeaturesHandle {
  next: () => boolean
  prev: () => boolean
  isFirst: () => boolean
  isLast: () => boolean
}

export const LandingFeatures = forwardRef<LandingFeaturesHandle>(
  function LandingFeatures(_, ref) {
    const [activeIndex, setActiveIndex] = useState(0)
    const activeIndexRef = useRef(0)
    // Sub-phase only used for feature 0 (Pro Trading Terminal): 0 = intro, 1 = cards revealed
    const [terminalPhase, setTerminalPhase] = useState(0)
    const terminalPhaseRef = useRef(0)

    const next = useCallback(() => {
      // First slide has a sub-phase: advance it before moving to next feature.
      if (activeIndexRef.current === 0 && terminalPhaseRef.current === 0) {
        terminalPhaseRef.current = 1
        setTerminalPhase(1)
        return true
      }
      if (activeIndexRef.current >= FEATURES.length - 1) return false
      activeIndexRef.current += 1
      setActiveIndex(activeIndexRef.current)
      // Reset sub-phase when leaving slide 0
      terminalPhaseRef.current = 0
      setTerminalPhase(0)
      return true
    }, [])

    const prev = useCallback(() => {
      // First slide: retreat sub-phase before falling out to curtain.
      if (activeIndexRef.current === 0) {
        if (terminalPhaseRef.current === 1) {
          terminalPhaseRef.current = 0
          setTerminalPhase(0)
          return true
        }
        return false
      }
      activeIndexRef.current -= 1
      setActiveIndex(activeIndexRef.current)
      // When returning to slide 0 from a later slide, reveal cards immediately
      // (we already passed the intro phase on the way forward).
      if (activeIndexRef.current === 0) {
        terminalPhaseRef.current = 1
        setTerminalPhase(1)
      }
      return true
    }, [])

    const isFirst = useCallback(
      () => activeIndexRef.current === 0 && terminalPhaseRef.current === 0,
      []
    )
    const isLast = useCallback(
      () => activeIndexRef.current === FEATURES.length - 1,
      []
    )

    useImperativeHandle(ref, () => ({ next, prev, isFirst, isLast }), [
      next,
      prev,
      isFirst,
      isLast,
    ])

    const feature = FEATURES[activeIndex]

    // Defer mounting of the heavy 3D component so the text animation can finish
    // smoothly before Three.js work blocks the main thread. Text exit (0-600ms)
    // + text enter (600-1200ms) = 1200ms total. We mount 3D after text entrance
    // is essentially complete to avoid competing with the y-translate animation.
    const [readyToRenderDisplay, setReadyToRenderDisplay] = useState(false)
    useEffect(() => {
      setReadyToRenderDisplay(false)
      const t = setTimeout(() => setReadyToRenderDisplay(true), 1400)
      return () => clearTimeout(t)
    }, [activeIndex])

    return (
      <div className="absolute inset-0 flex items-center justify-center bg-background overflow-hidden">
        {/* Starfield background — covers all features sections */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <Starfield count={180} color="#D4FF2B" opacity={0.5} speed={0.15} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeIndex}
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -60 }}
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <FeatureSlide
              feature={feature}
              activeIndex={activeIndex}
              readyToRenderDisplay={readyToRenderDisplay}
              terminalPhase={terminalPhase}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    )
  }
)

function FeatureSlide({
  feature,
  activeIndex,
  readyToRenderDisplay,
  terminalPhase,
}: {
  feature: (typeof FEATURES)[number]
  activeIndex: number
  readyToRenderDisplay: boolean
  terminalPhase: number
}) {
  // Unmount the heavy 3D content as soon as this slide starts exiting, so the
  // outgoing Three.js render loop stops competing with the next slide's text
  // animation.
  const isPresent = useIsPresent()
  const showDisplay = isPresent && readyToRenderDisplay

  if (feature.layout === "terminal") {
    return (
      <TerminalFeatureSlide
        feature={feature}
        showDisplay={showDisplay}
        phase={terminalPhase}
      />
    )
  }

  // 3D globe content still waits for the deferred mount window so the text
  // animation completes before Three.js work blocks the main thread.  Cards
  // and AI signals cards are pure mock data — no heavy deps — so they render
  // immediately.
  const globeContent = showDisplay ? <FeatureGlobe /> : null

  if (feature.layout === "globe") {
    return (
      <div className="absolute inset-0">
        {/* Tablet/Mobile: globe background + vertical stack: title → desc → cards */}
        <div className="xl:hidden absolute inset-0">
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: globeContent ? 1 : 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          >
            {globeContent}
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/70 to-background/40 pointer-events-none" />
          <div className="relative z-10 h-full flex flex-col items-center justify-center gap-4 sm:gap-6 px-6 sm:px-8 overflow-y-auto">
            <FeatureText feature={feature} />
            {isPresent && (
              <motion.div
                className="shrink-0 w-full max-w-md sm:max-w-lg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
              >
                <FeatureGlobeCards />
              </motion.div>
            )}
          </div>
        </div>

        {/* Desktop: globe right 60%, text left (xl+) */}
        <div className="hidden xl:block absolute inset-0">
          <motion.div
            className="absolute top-0 right-0 bottom-0 w-[60%] z-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: globeContent ? 1 : 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          >
            {globeContent}
          </motion.div>

          {/* Left-edge fade — softens the globe boundary into the dark text area */}
          <div className="absolute inset-y-0 left-[30%] w-[25%] z-10 bg-gradient-to-r from-background via-background/70 to-transparent pointer-events-none" />

          {/* Header text — left-aligned, vertically centered */}
          <div className="relative z-20 h-full flex items-center px-6 sm:px-8 lg:px-12">
            <div className="mx-auto w-full max-w-[1440px]">
              <FeatureText feature={feature} />
            </div>
          </div>

          {isPresent && (
            <motion.div
              className="absolute inset-0 z-30 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            >
              <FeatureGlobeCards />
            </motion.div>
          )}
        </div>
      </div>
    )
  }

  // AI Signals: render immediately, no heavy 3D deps
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Mobile: fixed header with blur, scrollable cards below */}
      <div className="md:hidden absolute inset-0 flex flex-col">
        <div className="shrink-0 relative z-10 px-4 sm:px-6 pt-14 pb-4 bg-background/70 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,black_85%,transparent_100%)]">
          <FeatureText feature={feature} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 pb-6 flex flex-col items-center">
          <motion.div
            className="w-full max-w-[400px] pt-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: isPresent ? 1 : 0, y: isPresent ? 0 : 20 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
          >
            <FeatureAiSignals />
          </motion.div>
        </div>
      </div>

      {/* Tablet/Desktop: side-by-side layout */}
      <div
        className={`hidden md:flex flex-row items-center gap-8 lg:gap-12 w-full max-w-[1440px] px-12 ${
          feature.layout === "split-reversed" ? "md:flex-row-reverse" : ""
        }`}
      >
        <div className="w-[35%] shrink-0">
          <FeatureText feature={feature} />
        </div>
        <motion.div
          className="flex-1 min-w-0 w-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: isPresent ? 1 : 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <FeatureAiSignals />
        </motion.div>
      </div>
    </div>
  )
}

function TerminalFeatureSlide({
  feature,
  showDisplay,
  phase,
}: {
  feature: (typeof FEATURES)[number]
  showDisplay: boolean
  phase: number
}) {
  const cardsVisible = phase >= 1
  const leftCards = TERMINAL_CARDS.filter((c) => c.side === "left")
  const rightCards = TERMINAL_CARDS.filter((c) => c.side === "right")

  const displayWidth = cardsVisible ? 600 : 860

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-2 sm:px-6 lg:px-8">
      {/* Top text — title + subtitle */}
      <div className="relative z-20 flex flex-col items-center text-center max-w-[860px] shrink-0">
        <span className="font-mono text-xs text-primary tracking-widest uppercase mb-3">
          {feature.label}
        </span>
        <h2 className="text-[28px] sm:text-[36px] lg:text-[44px] font-bold leading-[1.1] tracking-tight text-foreground">
          {feature.title}
        </h2>
        <motion.p
          className="text-sm sm:text-base text-muted-foreground leading-relaxed mt-4 max-w-[640px]"
          animate={{
            opacity: cardsVisible ? 0.55 : 1,
          }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {feature.description}
        </motion.p>
      </div>

      {/* Dashboard + cards row (lg+) — cards surround the image until mobile */}
      <div className="hidden lg:flex relative w-full max-w-[1440px] items-center justify-center gap-2 lg:gap-3 xl:gap-5 mt-6">
        <AnimatePresence>
          {cardsVisible && (
            <motion.div
              className="flex flex-col gap-2 lg:gap-3 xl:gap-5 w-[140px] sm:w-[170px] lg:w-[200px] xl:w-[260px] 2xl:w-[280px] shrink-0"
              initial={{ opacity: 0, x: -60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
            >
              {leftCards.map((card, i) => (
                <FeatureCard
                  key={`left-${i}`}
                  card={card}
                  visible
                  fromX={0}
                  delay={0.05 + i * 0.08}
                  compact
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          className="relative z-10 shrink-0"
          initial={false}
          animate={{ opacity: showDisplay ? 1 : 0 }}
          transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
          style={{
            width: `min(${displayWidth}px, calc(100vw - 340px))`,
            transition: "width 700ms cubic-bezier(0.25,0.1,0.25,1)",
          }}
        >
          <div className="rounded-xl border border-border/50 bg-background overflow-hidden shadow-[0_-8px_80px_rgba(212,255,43,0.08)] pointer-events-none">
            <Image
              src="/landing/pro-trading.png"
              alt="Vezta Pro Trading Terminal"
              width={1918}
              height={960}
              priority
              className="w-full h-auto block"
            />
          </div>
          <div className="absolute inset-x-0 -bottom-10 h-32 bg-[radial-gradient(ellipse_at_center,rgba(212,255,43,0.18)_0%,transparent_70%)] pointer-events-none -z-10" />
        </motion.div>

        <AnimatePresence>
          {cardsVisible && (
            <motion.div
              className="flex flex-col gap-2 lg:gap-3 xl:gap-5 w-[140px] sm:w-[170px] lg:w-[200px] xl:w-[260px] 2xl:w-[280px] shrink-0"
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 60 }}
              transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
            >
              {rightCards.map((card, i) => (
                <FeatureCard
                  key={`right-${i}`}
                  card={card}
                  visible
                  fromX={0}
                  delay={0.05 + i * 0.08}
                  compact
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile (< lg): terminal image always shown, cards in 2-col grid below */}
      <div className="lg:hidden flex flex-col items-center gap-4 w-full px-2">
        {/* Terminal image — visible immediately */}
        <motion.div
          className="w-full rounded-lg border border-border/50 bg-background overflow-hidden shadow-[0_-4px_40px_rgba(212,255,43,0.06)] pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: showDisplay ? 1 : 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <Image
            src="/landing/pro-trading.png"
            alt="Vezta Pro Trading Terminal"
            width={1918}
            height={960}
            className="w-full h-auto block"
          />
        </motion.div>

        {/* 2-col card grid — slides in when cards become visible */}
        <AnimatePresence>
          {cardsVisible && (
            <motion.div
              key="mobile-cards"
              className="grid grid-cols-2 gap-2 w-full"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              {TERMINAL_CARDS.map((card, i) => (
                <FeatureCard
                  key={`mobile-${i}`}
                  card={card}
                  visible
                  fromX={0}
                  delay={0.05 + i * 0.08}
                  compact
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function FeatureCard({
  card,
  visible,
  fromX,
  delay,
  compact,
}: {
  card: (typeof TERMINAL_CARDS)[number]
  visible: boolean
  fromX: number
  delay: number
  compact?: boolean
}) {
  const Icon = card.icon
  return (
    <motion.div
      className={`group relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-b from-white/[0.04] via-background/60 to-background/30 backdrop-blur-md transition-[border-color,transform,box-shadow] duration-500 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_40px_-12px_rgba(212,255,43,0.28)] ${
        compact ? "p-3" : "p-5"
      }`}
      initial={{ opacity: 0, x: fromX }}
      animate={{ opacity: visible ? 1 : 0, x: visible ? 0 : fromX }}
      transition={{
        duration: 0.6,
        delay: visible ? delay : 0,
        ease: [0.25, 0.1, 0.25, 1],
      }}
    >
      {/* Top accent line */}
      <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Top-left radial glow on hover */}
      <div className="pointer-events-none absolute -top-12 -left-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(212,255,43,0.12),transparent_65%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Decorative corner mark */}
      <span className="pointer-events-none absolute right-3 top-2.5 font-mono text-[10px] text-primary/30 select-none transition-colors duration-500 group-hover:text-primary/60">
        +
      </span>

      <div className="relative">
        <div className={`flex items-center gap-3 ${compact ? "mb-2" : "mb-3"}`}>
          <div
            className={`relative flex items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-inset ring-primary/20 shrink-0 transition-shadow duration-500 group-hover:ring-primary/40 group-hover:shadow-[0_0_18px_rgba(212,255,43,0.25)] ${
              compact ? "h-8 w-8" : "h-10 w-10"
            }`}
          >
            <Icon className={compact ? "h-4 w-4" : "h-[16px] w-[16px]"} strokeWidth={2} />
            <div className="pointer-events-none absolute inset-0 rounded-lg bg-primary/0 blur-md transition-colors duration-500 group-hover:bg-primary/20" />
          </div>
          <h3
            className={`font-bold text-foreground tracking-tight transition-colors duration-500 group-hover:text-primary ${
              compact ? "text-sm" : "text-base lg:text-lg"
            }`}
          >
            {card.title}
          </h3>
        </div>
        <p
          className={`text-muted-foreground leading-relaxed ${
            compact ? "text-xs" : "text-[13px] lg:text-sm"
          }`}
        >
          {card.description}
        </p>
      </div>
    </motion.div>
  )
}

function FeatureText({
  feature,
}: {
  feature: (typeof FEATURES)[number]
}) {
  return (
    <div className="flex flex-col gap-6 max-w-[480px] text-center sm:text-left">
      <span className="font-mono text-xs text-primary tracking-widest uppercase">
        {feature.label}
      </span>
      <h2 className="text-[28px] sm:text-[36px] lg:text-[48px] font-bold leading-[1.1] tracking-tight text-foreground whitespace-pre-line">
        {feature.title}
      </h2>
      <p className="text-sm sm:text-base text-foreground/65 sm:text-muted-foreground leading-relaxed">
        {feature.description}
      </p>
      {/* <ul className="flex flex-col gap-3 mt-2">
        {feature.highlights.map((h, i) => (
          <li
            key={i}
            className="flex items-center gap-3 text-sm text-foreground/80"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
            {h}
          </li>
        ))}
      </ul> */}
    </div>
  )
}
