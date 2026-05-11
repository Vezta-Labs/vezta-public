"use client"

import {
  useRef,
  useMemo,
  useImperativeHandle,
  forwardRef,
  useCallback,
  useEffect,
} from "react"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP)

// Seeded pseudo-random for deterministic bar generation
function sr(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 49297
  return x - Math.floor(x)
}

function r2(v: number) {
  return Math.round(v * 100) / 100
}

interface Bar {
  grow: number
  animDuration: number
  animDelay: number
  baseHue: number
  hueShift: number
  baseLightness: number
  lightnessShift: number
  saturation: number
  opacity: number
}

function generateBars(count: number): Bar[] {
  const bars: Bar[] = []
  for (let i = 0; i < count; i++) {
    const r1 = sr(i * 3 + 1)
    const r2v = sr(i * 3 + 2)
    const r3 = sr(i * 3 + 3)
    const r4 = sr(i * 7 + 5)
    const r5 = sr(i * 11 + 7)
    const r6 = sr(i * 13 + 11)

    const widthRoll = r1
    let grow: number
    if (widthRoll < 0.3) grow = 0.02 + r2v * 0.04
    else if (widthRoll < 0.6) grow = 0.06 + r2v * 0.1
    else if (widthRoll < 0.8) grow = 0.15 + r2v * 0.2
    else if (widthRoll < 0.93) grow = 0.3 + r2v * 0.35
    else grow = 0.6 + r2v * 0.4

    const baseHue = 70 + r3 * 20
    const hueShift = 5 + r4 * 10
    const saturation = 70 + r4 * 30

    const lRoll = r5
    let baseLightness: number
    if (lRoll < 0.15) baseLightness = 2 + r2v * 5
    else if (lRoll < 0.32) baseLightness = 8 + r3 * 12
    else if (lRoll < 0.52) baseLightness = 20 + r4 * 15
    else if (lRoll < 0.72) baseLightness = 35 + r1 * 15
    else if (lRoll < 0.88) baseLightness = 48 + r2v * 14
    else baseLightness = 60 + r3 * 12

    const lightnessShift = 3 + r6 * 12
    const opacity = 0.75 + r4 * 0.25
    const animDuration = 3 + r6 * 5
    const animDelay = -(r5 * 8)

    bars.push({
      grow: r2(grow),
      animDuration: r2(animDuration),
      animDelay: r2(animDelay),
      baseHue: r2(baseHue),
      hueShift: r2(hueShift),
      baseLightness: r2(baseLightness),
      lightnessShift: r2(lightnessShift),
      saturation: r2(saturation),
      opacity: r2(opacity),
    })
  }
  return bars
}

const BAR_COUNT = 320

const WORDS = ["Terminal.", "Analytics.", "Execution."] as const

export interface CurtainRevealHandle {
  play: () => void
  reverse: () => void
  fadeOutContent: (onComplete?: () => void) => void
  fadeInContent: (onComplete?: () => void) => void
}

interface CurtainRevealProps {
  /** 0 = "Terminal.", 1 = "Analytics.", 2 = "Execution." — the word to show. */
  wordIndex: number
  /** Fires when the word transition animation completes (so the parent can
   *  release its scroll guard at the right moment, not a blind timer). */
  onWordChangeComplete?: () => void
  onComplete?: () => void
  onReverseComplete?: () => void
  /** Content to reveal behind the curtain */
  children?: React.ReactNode
}

export const CurtainReveal = forwardRef<CurtainRevealHandle, CurtainRevealProps>(
  function CurtainReveal({ wordIndex, onWordChangeComplete, onComplete, onReverseComplete, children }, ref) {
    const sectionRef = useRef<HTMLDivElement>(null)
    const tlRef = useRef<gsap.core.Timeline | null>(null)
    const bars = useMemo(() => generateBars(BAR_COUNT), [])

    // Track previous wordIndex so we can animate transitions
    const prevWordRef = useRef(wordIndex)

    // Store latest callbacks in refs to avoid stale closures
    const onWordChangeCompleteRef = useRef(onWordChangeComplete)
    const onCompleteRef = useRef(onComplete)
    const onReverseCompleteRef = useRef(onReverseComplete)
    onWordChangeCompleteRef.current = onWordChangeComplete
    onCompleteRef.current = onComplete
    onReverseCompleteRef.current = onReverseComplete

    useGSAP(
      () => {
        gsap.set(".curtain-bar", { yPercent: 100, opacity: 0 })
        gsap.set(".curtain-revealed-content", { opacity: 0, y: 30 })

        const tl = gsap.timeline({
          paused: true,
          onComplete: () => onCompleteRef.current?.(),
          onReverseComplete: () => onReverseCompleteRef.current?.(),
        })

        // Phase 1: Bars rise from bottom
        tl.to(".curtain-bar", {
          yPercent: 0,
          opacity: 1,
          duration: 0.35,
          stagger: { each: 0.001, from: "center" },
          ease: "power2.out",
        })

        // Phase 2: Hold
        tl.to({}, { duration: 0.15 })

        // Phase 3: Bars split apart
        tl.to(
          ".curtain-bar-left",
          {
            xPercent: -160,
            opacity: 0,
            duration: 0.7,
            stagger: { each: 0.004, from: "end" },
            ease: "power3.inOut",
          },
          "split"
        )
        tl.to(
          ".curtain-bar-right",
          {
            xPercent: 160,
            opacity: 0,
            duration: 0.7,
            stagger: { each: 0.004, from: "start" },
            ease: "power3.inOut",
          },
          "split"
        )

        // Fade in revealed content during split
        tl.to(
          ".curtain-revealed-content",
          { opacity: 1, duration: 0.01 },
          "split+=0.12"
        )
        // Word 0: "Terminal." revealed
        tl.to(
          ".curtain-word-0",
          { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, ease: "power3.out" },
          "split+=0.15"
        )

        tlRef.current = tl
      },
      { scope: sectionRef }
    )

    // ── Animate word transitions whenever wordIndex changes ──
    useEffect(() => {
      const prev = prevWordRef.current
      if (prev === wordIndex) return
      prevWordRef.current = wordIndex

      // Determine direction: forward (0→1, 1→2) or backward (1→0, 2→1)
      if (wordIndex > prev) {
        // Forward: fade out prev word, fade in next word
        gsap.to(`.curtain-word-${prev}`, {
          opacity: 0,
          y: -20,
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.3,
          ease: "power3.in",
        })
        gsap.to(`.curtain-word-${wordIndex}`, {
          opacity: 1,
          y: 0,
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.3,
          ease: "power3.out",
          delay: 0.05,
          onComplete: () => onWordChangeCompleteRef.current?.(),
        })
      } else {
        // Backward: fade out current word, fade in previous word
        gsap.to(`.curtain-word-${prev}`, {
          opacity: 0,
          y: 20,
          clipPath: "inset(100% 0% 0% 0%)",
          duration: 0.3,
          ease: "power3.in",
        })
        gsap.to(`.curtain-word-${wordIndex}`, {
          opacity: 1,
          y: 0,
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.3,
          ease: "power3.out",
          delay: 0.05,
          onComplete: () => onWordChangeCompleteRef.current?.(),
        })
      }
    }, [wordIndex])

    const play = useCallback(() => {
      tlRef.current?.play()
    }, [])

    const reverse = useCallback(() => {
      tlRef.current?.reverse()
    }, [])

    const fadeOutContent = useCallback((onComplete?: () => void) => {
      const el = sectionRef.current?.querySelector(".curtain-revealed-content")
      if (!el) { onComplete?.(); return }
      gsap.to(el, {
        opacity: 0,
        y: -40,
        scale: 0.97,
        duration: 0.45,
        ease: "power2.in",
        onComplete,
      })
    }, [])

    const fadeInContent = useCallback((onComplete?: () => void) => {
      const el = sectionRef.current?.querySelector(".curtain-revealed-content")
      if (!el) { onComplete?.(); return }
      gsap.fromTo(
        el,
        { opacity: 0, y: -40, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: "power2.out", onComplete }
      )
    }, [])

    useImperativeHandle(ref, () => ({ play, reverse, fadeOutContent, fadeInContent }), [play, reverse, fadeOutContent, fadeInContent])

    const halfCount = Math.floor(BAR_COUNT / 2)

    return (
      <div ref={sectionRef} className="absolute inset-0 overflow-hidden">
        {/* Content revealed behind the curtain */}
        <div className="absolute inset-0 z-0 bg-black">
          <div className="curtain-revealed-content flex h-full flex-col items-center justify-center gap-10 opacity-0">
            {children ?? (
              <>
                <div className="flex flex-col items-center gap-4">
                  <h2 className="font-display text-[36px] sm:text-[52px] lg:text-[72px] font-bold leading-[1.05] tracking-tight text-white text-center px-4 relative w-full flex items-center justify-center" style={{ minHeight: "1.1em" }}>
                    {WORDS.map((word, i) => (
                      <span
                        key={i}
                        className={`curtain-word curtain-word-${i} absolute inset-0 flex items-center justify-center`}
                        style={{
                          opacity: 0,
                          transform: "translateY(30px)",
                          clipPath: "inset(100% 0% 0% 0%)",
                        }}
                      >
                        {word}
                      </span>
                    ))}
                    <span className="invisible">Execution.</span>
                  </h2>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Curtain bars overlay */}
        <div className="absolute inset-0 z-10 flex items-stretch">
          {bars.map((bar, i) => {
            const isLeft = i < halfCount

            const barVars = {
              "--bar-h1": `${bar.baseHue}`,
              "--bar-h2": `${r2(bar.baseHue + bar.hueShift)}`,
              "--bar-h3": `${r2(bar.baseHue - bar.hueShift * 0.5)}`,
              "--bar-s": `${bar.saturation}%`,
              "--bar-l1": `${bar.baseLightness}%`,
              "--bar-l2": `${r2(Math.min(bar.baseLightness + bar.lightnessShift, 75))}%`,
              "--bar-l3": `${r2(Math.max(bar.baseLightness - bar.lightnessShift * 0.6, 1))}%`,
              "--bar-o": `${bar.opacity}`,
              "--bar-dur": `${bar.animDuration}s`,
              "--bar-delay": `${bar.animDelay}s`,
              "--bar-glow":
                bar.baseLightness > 35
                  ? `0 0 ${r2(6 + bar.baseLightness * 0.2)}px hsla(${bar.baseHue},100%,${r2(bar.baseLightness + 10)}%,0.3)`
                  : "none",
            } as React.CSSProperties

            return (
              <div
                key={i}
                className={`curtain-bar curtain-bar-animate ${
                  isLeft ? "curtain-bar-left" : "curtain-bar-right"
                }`}
                style={{
                  flexGrow: bar.grow,
                  flexShrink: 0,
                  flexBasis: 0,
                  minWidth: 0,
                  ...barVars,
                }}
              />
            )
          })}
        </div>

        {/* Center dark vignette for depth */}
        <div className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(ellipse_40%_80%_at_50%_50%,rgba(0,0,0,0.35)_0%,transparent_100%)]" />
      </div>
    )
  }
)
