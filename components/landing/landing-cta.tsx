"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"
import { useEffect, useMemo, useState } from "react"

// ── Deterministic random ──

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

// ── Grid trace generation ──

const GRID_SIZE = 80 // px between grid lines

interface Trace {
  id: number
  isHorizontal: boolean
  gridLine: number // px offset of the grid line this trace runs on
  length: number // px length of the glowing trace
  duration: number // seconds to cross the viewport
  delay: number // seconds before first run
  opacity: number // peak brightness
  reverse: boolean // travel direction
}

function generateTraces(count: number): Trace[] {
  return Array.from({ length: count }, (_, i) => {
    const seed = i * 173 + 29
    const isHorizontal = seededRandom(seed) > 0.45 // slight bias toward horizontal
    const maxLines = isHorizontal ? 12 : 18 // vertical viewport has fewer rows
    const gridLineIndex = Math.floor(seededRandom(seed + 1) * maxLines) + 1

    return {
      id: i,
      isHorizontal,
      gridLine: gridLineIndex * GRID_SIZE,
      length: seededRandom(seed + 2) * 80 + 60, // 60-140px
      duration: seededRandom(seed + 3) * 4 + 2.5, // 2.5-6.5s
      delay: seededRandom(seed + 4) * 5, // 0-5s stagger
      opacity: seededRandom(seed + 5) * 0.45 + 0.25, // 0.25-0.7
      reverse: seededRandom(seed + 6) > 0.5,
    }
  })
}

// ── Content animation variants ──
// Enter: headline → subtitle → button → social
// Exit:  social → button → subtitle → headline

const EASE = [0.25, 0.1, 0.25, 1] as [number, number, number, number]
const TOTAL_ITEMS = 4

const headlineVariants = {
  hidden: { opacity: 0, y: 40, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: EASE },
  },
  exit: {
    opacity: 0,
    y: 20,
    filter: "blur(6px)",
    transition: {
      duration: 0.4,
      ease: EASE,
      delay: (TOTAL_ITEMS - 1) * 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: EASE,
      delay: i * 0.2,
    },
  }),
  exit: (i: number) => ({
    opacity: 0,
    y: 20,
    transition: {
      duration: 0.35,
      ease: EASE,
      delay: (TOTAL_ITEMS - 1 - i) * 0.1,
    },
  }),
}

const SOCIAL_LINKS = [
  { label: "X (TWITTER)", href: "https://x.com/vezta_io" },
  { label: "DISCORD", href: "https://discord.gg/222BEdpHAt" },
]

export function LandingCta() {
  const traces = useMemo(() => generateTraces(20), [])
  const [showTraces, setShowTraces] = useState(false)

  // Delay rendering traces until after mount so CSS animations start fresh
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShowTraces(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="absolute inset-0 bg-background overflow-hidden">
      {/* ── Animated grid background ── */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Static grid lines */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(212,255,43,0.07) 1px, transparent 1px),
              linear-gradient(90deg, rgba(212,255,43,0.07) 1px, transparent 1px)
            `,
            backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
          }}
        />

        {/* Running traces — rendered after mount so animations start fresh */}
        {showTraces && traces.map((trace) => (
          <div
            key={trace.id}
            className="absolute overflow-hidden"
            style={
              trace.isHorizontal
                ? { top: trace.gridLine, left: 0, right: 0, height: 1 }
                : { left: trace.gridLine, top: 0, bottom: 0, width: 1 }
            }
          >
            <div
              className="absolute"
              style={
                trace.isHorizontal
                  ? {
                      width: trace.length,
                      height: 3,
                      top: -1,
                      background: trace.reverse
                        ? `linear-gradient(90deg, rgba(212,255,43,${trace.opacity}) 0%, rgba(212,255,43,${trace.opacity * 0.4}) 40%, transparent 100%)`
                        : `linear-gradient(90deg, transparent 0%, rgba(212,255,43,${trace.opacity * 0.4}) 60%, rgba(212,255,43,${trace.opacity}) 100%)`,
                      boxShadow: `0 0 8px rgba(212,255,43,${trace.opacity * 0.3}), 0 0 3px rgba(212,255,43,${trace.opacity * 0.5})`,
                      borderRadius: 2,
                      animation: `grid-trace-h ${trace.duration}s ${trace.delay}s linear infinite`,
                      animationDirection: trace.reverse ? "reverse" : "normal",
                      animationFillMode: "backwards",
                    }
                  : {
                      height: trace.length,
                      width: 3,
                      left: -1,
                      background: trace.reverse
                        ? `linear-gradient(180deg, rgba(212,255,43,${trace.opacity}) 0%, rgba(212,255,43,${trace.opacity * 0.4}) 40%, transparent 100%)`
                        : `linear-gradient(180deg, transparent 0%, rgba(212,255,43,${trace.opacity * 0.4}) 60%, rgba(212,255,43,${trace.opacity}) 100%)`,
                      boxShadow: `0 0 8px rgba(212,255,43,${trace.opacity * 0.3}), 0 0 3px rgba(212,255,43,${trace.opacity * 0.5})`,
                      borderRadius: 2,
                      animation: `grid-trace-v ${trace.duration}s ${trace.delay}s linear infinite`,
                      animationDirection: trace.reverse ? "reverse" : "normal",
                      animationFillMode: "backwards",
                    }
              }
            />
          </div>
        ))}

        {/* Fade overlay — edges blend into black */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.6)_70%,rgba(0,0,0,0.95)_100%)]" />
      </div>

      {/* Ambient gradient blob */}
      <div
        className="absolute rounded-full blur-[100px] sm:blur-[150px] pointer-events-none"
        style={{
          width: "min(600px, 80vw)",
          height: "min(600px, 80vw)",
          background:
            "radial-gradient(circle, rgba(212,255,43,0.04), transparent 70%)",
          top: "15%",
          left: "0%",
          animation: "cta-drift-1 25s ease-in-out infinite",
        }}
      />

      {/* ── Content ── */}
      <div className="relative z-10 w-full h-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col pt-[10vh] sm:pt-[12vh] pb-12 sm:pb-16">
        {/* Massive headline */}
        <motion.h2
          className="text-[64px] sm:text-[100px] lg:text-[180px] font-bold leading-[1.1] tracking-[-0.04em] cta-headline-shine"
          variants={headlineVariants}
        >
          Ready.
        </motion.h2>

        {/* Bottom area */}
        <div className="mt-auto flex flex-col sm:flex-row items-start sm:items-end justify-between gap-8 sm:gap-4">
          {/* Left: Subtitle + CTA */}
          <div className="flex flex-col gap-6 sm:gap-8">
            <motion.p
              className="text-[24px] sm:text-[30px] lg:text-[36px] font-normal leading-[1.3] text-white/60"
              custom={1}
              variants={itemVariants}
            >
              Trade every outcome.
              <br />
              One terminal.
            </motion.p>

            <motion.div custom={2} variants={itemVariants}>
              <Link href="/terminal">
                <Button
                  size="lg"
                  className="h-12 px-6 sm:h-14 sm:px-8 bg-primary text-primary-foreground font-bold text-sm sm:text-base rounded-full hover:bg-primary/90 transition-all gap-2 shadow-[0_0_15px_rgba(212,255,43,0.3)] hover:shadow-[0_0_25px_rgba(212,255,43,0.5)] hover:scale-105 border-0"
                >
                  Launch App
                  {/* <ArrowRight className="h-4 w-4" /> */}
                </Button>
              </Link>
            </motion.div>
          </div>

          {/* Right: Tagline + Social links */}
          <motion.div
            className="flex flex-col items-start sm:items-end gap-4 sm:gap-6 pb-1"
            custom={3}
            variants={itemVariants}
          >
            <p className="text-sm text-white/30 sm:text-right leading-relaxed whitespace-nowrap">
              The prediction market terminal.
            </p>

            <div className="flex sm:flex-col items-start sm:items-end gap-4 sm:gap-3">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="text-xs font-bold tracking-[0.2em] uppercase text-white/50 hover:text-primary transition-colors duration-300"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
