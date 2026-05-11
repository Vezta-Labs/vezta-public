"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Terminal } from "lucide-react"
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  animate,
  useMotionValueEvent,
} from "framer-motion"
import { useRef, useEffect, useState, useCallback, lazy, Suspense } from "react"
const LaserFlow = lazy(() => import("@/components/LaserFlow"))
// Preload heavy 3D modules (Three.js, react-globe.gl) as soon as the landing
// page mounts so they're cached by the time the user scrolls to feature 2.
if (typeof window !== "undefined") {
  import("@/features/monitor/components/globe-wrapper")
}
import { MockMarketTerminal, MockMarketTerminalMobile } from "@/components/mock-market-terminal"
import { CurtainReveal, type CurtainRevealHandle } from "@/components/curtain-reveal"
import {
  LandingFeatures,
  type LandingFeaturesHandle,
} from "@/components/landing/landing-features"
import { LandingCta } from "@/components/landing/landing-cta"
import { Starfield } from "@/components/starfield"

const ANIMATION_DURATION = 1.2
const ANIMATION_EASE = [0.4, 0, 0.2, 1] as [number, number, number, number]

type PageState = "hero" | "scrolled" | "curtain" | "features" | "cta"

export default function LandingPage() {
  // Progress: 0 = hero, 1 = image-centered, 2 = curtain
  const progress = useMotionValue(0)
  const isAnimatingRef = useRef(false)
  const stateRef = useRef<PageState>("hero")
  const curtainRef = useRef<CurtainRevealHandle>(null)
  const featuresRef = useRef<LandingFeaturesHandle>(null)
  // Curtain state: has the bars animation played?  Which word (0-2)?
  const curtainPlayedRef = useRef(false)
  const curtainWordRef = useRef(0)
  const [curtainWord, setCurtainWord] = useState(0)
  const [showFeatures, setShowFeatures] = useState(false)
  const [showCta, setShowCta] = useState(false)
  const lastScrollProcessedRef = useRef(0)

  // Reset the cooldown timer when any animation finishes, so the full
  // SCROLL_COOLDOWN_MS window restarts from this point — not from the
  // wheel event that started the transition.  This prevents a single
  // long-running trackpad gesture (2+ s momentum) from advancing two
  // sections.
  const endAnimation = useCallback(() => {
    isAnimatingRef.current = false
    lastScrollProcessedRef.current = Date.now()
  }, [])

  // Breakpoint-aware transform values — on mobile the terminal starts lower
  // (text wraps) so it needs far less vertical movement to center
  const [transforms, setTransforms] = useState({
    imageY: [0, -300, -500] as [number, number, number],
    textY: [0, 120] as [number, number],
  })
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      if (w < 640) {
        setTransforms({ imageY: [0, -160, -280], textY: [0, 60] })
      } else if (w < 1024) {
        setTransforms({ imageY: [0, -180, -350], textY: [0, 90] })
      } else {
        setTransforms({ imageY: [0, -300, -500], textY: [0, 120] })
      }
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  // Glow entrance: starts hidden, fades in after title text appears
  const glowEntrance = useMotionValue(0)
  useEffect(() => {
    const timer = setTimeout(() => {
      animate(glowEntrance, 1, { duration: 1.5, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] })
    }, 1500)
    return () => clearTimeout(timer)
  }, [glowEntrance])

  useEffect(() => {
    const goTo = (target: PageState) => {
      if (isAnimatingRef.current || stateRef.current === target) return
      const current = stateRef.current

      // Only allow adjacent transitions
      if (target === "hero" && current !== "scrolled") return
      if (target === "scrolled" && current !== "hero" && current !== "curtain") return
      if (target === "curtain" && current !== "scrolled" && current !== "features") return
      if (target === "features" && current !== "curtain" && current !== "cta") return
      if (target === "cta" && current !== "features") return

      isAnimatingRef.current = true
      stateRef.current = target

      if (current === "scrolled" && target === "curtain") {
        // Animate image up/out (progress 1→2), then auto-play the
        // curtain bars so the user never sees a blank dark screen.
        animate(progress, 2, {
          duration: ANIMATION_DURATION * 0.35,
          ease: ANIMATION_EASE,
          onComplete: () => {
            endAnimation()
            if (!curtainPlayedRef.current) {
              isAnimatingRef.current = true
              curtainRef.current?.play()
            }
          },
        })
      } else if (current === "curtain" && target === "scrolled") {
        // Reverse curtain first, then bring image back
        curtainPlayedRef.current = false
        curtainRef.current?.reverse()
        // The onReverseComplete callback will animate progress 2→1
      } else if (current === "curtain" && target === "features") {
        // Curtain done → fade out text, then show features
        curtainRef.current?.fadeOutContent(() => {
          setShowFeatures(true)
          stateRef.current = "features"
          setTimeout(endAnimation, 450)
        })
      } else if (current === "features" && target === "cta") {
        // Features → CTA section
        setShowCta(true)
        stateRef.current = "cta"
        setTimeout(endAnimation, 650)
      } else if (current === "cta" && target === "features") {
        // CTA → back to features (last feature)
        setShowCta(false)
        stateRef.current = "features"
        setTimeout(endAnimation, 750)
      } else if (current === "features" && target === "curtain") {
        // Features → back to curtain: show last word ("Execution.") so
        // scrolling up reverses through Analytics. → Terminal. → close.
        setShowFeatures(false)
        stateRef.current = "curtain"
        curtainPlayedRef.current = true
        curtainWordRef.current = 2
        setCurtainWord(2)
        curtainRef.current?.fadeInContent(endAnimation)
      } else {
        // hero ↔ scrolled (progress 0 ↔ 1)
        animate(progress, target === "scrolled" ? 1 : 0, {
          duration: ANIMATION_DURATION,
          ease: ANIMATION_EASE,
          onComplete: endAnimation,
        })
      }
    }

    // Fixed-interval cooldown: process the first wheel event, then deny all
    // events for SCROLL_COOLDOWN_MS. Unlike a silence-based timer, this does
    // NOT reset on subsequent events, so spam-scrolling works — each new
    // gesture is accepted as soon as the cooldown (and animation) finishes.
    //
    // Must stay >= longest progress animation (hero ↔ scrolled uses
    // ANIMATION_DURATION). If it is shorter, laptop trackpads keep emitting
    // momentum wheel events after isAnimating clears and the very next event
    // advances a second section in one physical swipe.
    const SCROLL_COOLDOWN_MS = Math.ceil(ANIMATION_DURATION * 1000) + 400

    const handleWheel = (e: WheelEvent) => {
      // Pinch-to-zoom on trackpads often maps to ctrl+wheel; don't capture.
      if (e.ctrlKey) return
      // Ignore momentum tail events from laptop trackpads so one gesture
      // cannot accidentally advance multiple landing sections.  The threshold
      // is high enough to catch the decaying tail of a 2 s+ swipe but still
      // well below a typical intentional scroll (40–150).
      if (Math.abs(e.deltaY) < 25) return

      e.preventDefault()

      if (isAnimatingRef.current) return

      const now = Date.now()
      if (now - lastScrollProcessedRef.current < SCROLL_COOLDOWN_MS) return

      lastScrollProcessedRef.current = now

      const current = stateRef.current

      if (e.deltaY > 0) {
        // Scroll down
        if (current === "hero") goTo("scrolled")
        else if (current === "scrolled") goTo("curtain")
        else if (current === "curtain" && !curtainPlayedRef.current) {
          // First scroll: play the bars reveal
          curtainPlayedRef.current = true
          isAnimatingRef.current = true
          curtainRef.current?.play()
        } else if (current === "curtain" && curtainPlayedRef.current) {
          // Advance to next word (0→1→2), or go to features when done
          if (curtainWordRef.current < 2) {
            curtainWordRef.current++
            setCurtainWord(curtainWordRef.current)
            isAnimatingRef.current = true
          } else {
            goTo("features")
          }
        } else if (current === "features") {
          const advanced = featuresRef.current?.next()
          if (advanced) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("cta")
          }
        }
      } else {
        // Scroll up
        if (current === "cta") {
          goTo("features")
        } else if (current === "features") {
          const retreated = featuresRef.current?.prev()
          if (retreated) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("curtain")
          }
        } else if (current === "curtain" && curtainPlayedRef.current && curtainWordRef.current > 0) {
          // Retreat to previous word (2→1→0)
          curtainWordRef.current--
          setCurtainWord(curtainWordRef.current)
          isAnimatingRef.current = true
        } else if (current === "curtain" && curtainPlayedRef.current) goTo("scrolled")
        else if (current === "scrolled") goTo("hero")
      }
    }

    let touchStartY = 0
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY
    }
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
    }
    const handleTouchEnd = (e: TouchEvent) => {
      if (isAnimatingRef.current) return
      const delta = touchStartY - e.changedTouches[0].clientY
      if (Math.abs(delta) < 50) return
      const current = stateRef.current

      if (delta > 0) {
        if (current === "hero") goTo("scrolled")
        else if (current === "scrolled") goTo("curtain")
        else if (current === "curtain" && !curtainPlayedRef.current) {
          curtainPlayedRef.current = true
          isAnimatingRef.current = true
          curtainRef.current?.play()
        } else if (current === "curtain" && curtainPlayedRef.current) {
          if (curtainWordRef.current < 2) {
            curtainWordRef.current++
            setCurtainWord(curtainWordRef.current)
            isAnimatingRef.current = true
          } else {
            goTo("features")
          }
        } else if (current === "features") {
          const advanced = featuresRef.current?.next()
          if (advanced) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("cta")
          }
        }
      } else {
        if (current === "cta") {
          goTo("features")
        } else if (current === "features") {
          const retreated = featuresRef.current?.prev()
          if (retreated) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("curtain")
          }
        } else if (current === "curtain" && curtainPlayedRef.current && curtainWordRef.current > 0) {
          curtainWordRef.current--
          setCurtainWord(curtainWordRef.current)
          isAnimatingRef.current = true
        } else if (current === "curtain" && curtainPlayedRef.current) goTo("scrolled")
        else if (current === "scrolled") goTo("hero")
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnimatingRef.current) return
      const current = stateRef.current

      if (e.key === "ArrowDown" || e.key === " " || e.key === "PageDown") {
        e.preventDefault()
        if (current === "hero") goTo("scrolled")
        else if (current === "scrolled") goTo("curtain")
        else if (current === "curtain" && !curtainPlayedRef.current) {
          curtainPlayedRef.current = true
          isAnimatingRef.current = true
          curtainRef.current?.play()
        } else if (current === "curtain" && curtainPlayedRef.current) {
          if (curtainWordRef.current < 2) {
            curtainWordRef.current++
            setCurtainWord(curtainWordRef.current)
            isAnimatingRef.current = true
          } else {
            goTo("features")
          }
        } else if (current === "features") {
          const advanced = featuresRef.current?.next()
          if (advanced) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("cta")
          }
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault()
        if (current === "cta") {
          goTo("features")
        } else if (current === "features") {
          const retreated = featuresRef.current?.prev()
          if (retreated) {
            isAnimatingRef.current = true
            setTimeout(endAnimation, 450)
          } else {
            goTo("curtain")
          }
        } else if (current === "curtain" && curtainPlayedRef.current && curtainWordRef.current > 0) {
          curtainWordRef.current--
          setCurtainWord(curtainWordRef.current)
          isAnimatingRef.current = true
        } else if (current === "curtain" && curtainPlayedRef.current) goTo("scrolled")
        else if (current === "scrolled") goTo("hero")
      }
    }

    window.addEventListener("wheel", handleWheel, { passive: false })
    window.addEventListener("touchstart", handleTouchStart, { passive: true })
    window.addEventListener("touchmove", handleTouchMove, { passive: false })
    window.addEventListener("touchend", handleTouchEnd, { passive: true })
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("wheel", handleWheel)
      window.removeEventListener("touchstart", handleTouchStart)
      window.removeEventListener("touchmove", handleTouchMove)
      window.removeEventListener("touchend", handleTouchEnd)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [progress])

  // Word transition done → release the scroll guard and clear the
  // cooldown so the next scroll is accepted right away.
  const handleWordChangeComplete = useCallback(() => {
    isAnimatingRef.current = false
    lastScrollProcessedRef.current = 0
  }, [])

  // Curtain animation callbacks
  const handleCurtainComplete = () => {
    // Bars split + word 0 revealed — ready for scroll-driven word advances
    curtainPlayedRef.current = true
    curtainWordRef.current = 0
    setCurtainWord(0)
    endAnimation()
  }
  const handleCurtainReverseComplete = () => {
    curtainPlayedRef.current = false
    curtainWordRef.current = 0
    setCurtainWord(0)
    // Curtain reversed — now bring image back (progress 2→1)
    animate(progress, 1, {
      duration: ANIMATION_DURATION * 0.35,
      ease: ANIMATION_EASE,
      onComplete: endAnimation,
    })
  }

  // ── Progress-driven transforms ──

  // Hero text: slides down + fades out (0→1)
  const textY = useTransform(progress, [0, 0.5], transforms.textY)
  const textOpacity = useTransform(progress, [0, 0.4], [1, 0])
  const textScale = useTransform(progress, [0, 0.5], [1, 0.95])

  // Scroll-driven word reveal: track progress in React state
  const [sp, setSp] = useState(0)
  const [entranceDone, setEntranceDone] = useState(false)
  const maxSpRef = useRef(0)
  useMotionValueEvent(progress, "change", (v) => {
    setSp(v)
    if (v > maxSpRef.current) maxSpRef.current = v
  })

  // Compute per-word reveal style based on scroll progress.
  // - Hero zone (sp < 0.02): all text fully visible
  // - Scrolling down: words reveal one-by-one, then fade out
  // - Scrolling back up: previously revealed words stay visible (sticky via maxSp)
  const wordRevealTransition = { duration: 0.15, ease: "easeOut" as const }

  function wordReveal(index: number, start: number, stagger: number) {
    const t = start + index * stagger
    const w = stagger * 0.9
    const inHero = sp < 0.02
    const mp = inHero ? 1 : Math.max(0, Math.min(1, (maxSpRef.current - t) / w))
    const fadeOut = inHero ? 1 : 1 - Math.max(0, (sp - 0.3) / 0.2)
    const opacity = mp * Math.max(0, Math.min(1, fadeOut))
    return {
      animate: { opacity, y: (1 - mp) * 20 },
      style: { filter: `blur(${(1 - mp) * 10}px)` } as React.CSSProperties,
      transition: wordRevealTransition,
    }
  }

  // CTA button: fades out quickly (0→0.25)
  const ctaOpacity = useTransform(progress, [0, 0.25], [1, 0])

  // Product image: moves up to center (0→1), then further up + fades (1→2)
  const imageY = useTransform(progress, [0, 1, 2], transforms.imageY)
  const imageScale = useTransform(progress, [0, 1, 2], [1, 1.02, 0.95])
  const imageOpacity = useTransform(progress, [1, 1.6], [1, 0])

  // Bottom gradient fades out (0.3→0.8)
  const gradientOpacity = useTransform(progress, [0.3, 0.8], [1, 0])

  // Background glow: entrance fade × scroll fade
  const glowScrollOpacity = useTransform(progress, [0, 0.5], [1, 0])
  const glowOpacity = useTransform(
    [glowEntrance, glowScrollOpacity],
    ([entrance, scroll]) => (entrance as number) * (scroll as number)
  )

  // Curtain layer: visible from progress 1.2 onwards
  const curtainOpacity = useTransform(progress, [1.2, 1.5], [0, 1])

  // Nav bar: logo slides left, button slides right, both fade out (1→2)
  const logoX = useTransform(progress, [1, 1.8], [0, -80])
  const logoOpacity = useTransform(progress, [1, 1.6], [1, 0])
  const navButtonX = useTransform(progress, [1, 1.8], [0, 80])
  const navButtonOpacity = useTransform(progress, [1, 1.6], [1, 0])

  // ── Entrance animation variants ──

  const imageContainerVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 60 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  }

  const buttonVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.5, ease: "backOut" as const, delay: 1.8 },
    },
  }

  return (
    <div className="h-dvh overflow-hidden relative bg-background font-display selection:bg-primary selection:text-primary-foreground">
      {/* Overlay Logo & Button */}
      <div className="absolute top-0 left-0 right-0 z-50 pointer-events-none">
        <div className="max-w-[1440px] mx-auto h-14 px-4 sm:px-8 lg:px-12 flex items-center justify-between">
          <motion.div
            className="flex items-center gap-1.5 pointer-events-auto"
            style={{ x: logoX, opacity: logoOpacity }}
          >
            <Image
              src="/logo/logo-full.png"
              alt="Vezta"
              width={260}
              height={46}
              className="h-7 sm:h-8 lg:h-10 w-auto object-contain"
            />
            {/* <span className="text-[10px] font-bold tracking-wider uppercase bg-primary text-primary-foreground px-1.5 py-0.5 rounded-sm leading-none">Beta</span> */}
          </motion.div>

          <motion.div
            className="flex items-center gap-3 pointer-events-auto"
            style={{ x: navButtonX, opacity: navButtonOpacity }}
          >
            <Link href="/terminal">
              <Button className="bg-primary text-primary-foreground font-bold h-8 px-4 sm:h-9 sm:px-6 rounded-sm text-xs hover:opacity-80 transition-all shadow-[0_0_15px_rgba(212,255,43,0.3)] hover:shadow-[0_0_20px_rgba(212,255,43,0.5)]">
                Launch Terminal
              </Button>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-start pt-28 sm:pt-20 lg:pt-28 pb-0 px-4 sm:px-6 lg:px-8 h-full overflow-hidden">
        {/* Corner light sources — top-left and top-right */}
        <motion.div
          className="absolute top-0 left-0 w-[250px] h-[200px] sm:w-[350px] sm:h-[300px] lg:w-[500px] lg:h-[400px] pointer-events-none overflow-hidden"
          style={{ opacity: glowOpacity }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(212,255,43,0.12)_0%,rgba(212,255,43,0.04)_35%,transparent_65%)]" />
        </motion.div>
        <motion.div
          className="absolute top-0 right-0 w-[250px] h-[200px] sm:w-[350px] sm:h-[300px] lg:w-[500px] lg:h-[400px] pointer-events-none overflow-hidden"
          style={{ opacity: glowOpacity }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,255,43,0.12)_0%,rgba(212,255,43,0.04)_35%,transparent_65%)]" />
        </motion.div>

        {/* Center top glow */}
        <motion.div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[300px] sm:w-[600px] sm:h-[450px] lg:w-[800px] lg:h-[600px] pointer-events-none"
          style={{ opacity: glowOpacity }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_center,rgba(212,255,43,0.15)_0%,rgba(212,255,43,0.05)_40%,transparent_70%)]" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200px] h-[150px] sm:w-[300px] sm:h-[225px] lg:w-[400px] lg:h-[300px] bg-[radial-gradient(ellipse_at_top_center,rgba(212,255,43,0.2)_0%,transparent_60%)]" />
        </motion.div>

        {/* Starfield background — persists across all sections */}
        <motion.div
          className="fixed inset-0 pointer-events-none z-0"
          style={{ opacity: glowEntrance }}
        >
          <Starfield count={180} color="#D4FF2B" opacity={0.5} speed={0.15} />
        </motion.div>

        {/* Hero Content — slides down + fades out */}
        <motion.div
          className="relative z-30 flex flex-col items-center text-center gap-2 sm:gap-4 lg:gap-5 max-w-[900px] px-2 sm:px-0"
          style={{ y: textY, opacity: textOpacity, scale: textScale }}
        >
          <h1 className="text-[26px] sm:text-[44px] md:text-[52px] lg:text-[64px] font-bold tracking-[-0.03em] leading-[1.05] text-foreground flex flex-wrap justify-center gap-x-1.5 sm:gap-x-3 lg:gap-x-4">
            {["The", "Prediction", "Market", "Terminal"].map((word, i) => (
              <motion.span
                key={i}
                onAnimationComplete={i === 3 ? () => setEntranceDone(true) : undefined}
                {...(entranceDone
                  ? wordReveal(i, 0.0, 0.03)
                  : {
                      initial: { opacity: 0, y: 24, filter: "blur(10px)" },
                      animate: { opacity: 1, y: 0, filter: "blur(0px)" },
                      transition: { duration: 0.55, delay: 0.6 + i * 0.1, ease: "easeOut" },
                    }
                )}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <div
            className="text-sm sm:text-lg text-white/70 font-normal leading-relaxed max-w-[300px] sm:max-w-[700px] flex flex-col items-center gap-y-0"
            style={{ textShadow: "0 0 20px rgba(0,0,0,0.9), 0 0 40px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.8)" }}
          >
            <span className="flex flex-wrap justify-center gap-x-1.5">
              {"Aggregate and trade prediction markets from Polymarket and Kalshi."
                .split(" ")
                .map((word, i) => (
                  <motion.span
                    key={i}
                    {...(entranceDone
                      ? wordReveal(i, 0.08, 0.015)
                      : {
                          initial: { opacity: 0, y: 14, filter: "blur(6px)" },
                          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
                          transition: { duration: 0.4, delay: 1.2 + i * 0.04, ease: "easeOut" },
                        }
                    )}
                  >
                    {word}
                  </motion.span>
                ))}
            </span>
            <span className="flex flex-wrap justify-center gap-x-1.5">
              {"All in one terminal."
                .split(" ")
                .map((word, i) => (
                  <motion.span
                    key={`b-${i}`}
                    {...(entranceDone
                      ? wordReveal(i, 0.16, 0.02)
                      : {
                          initial: { opacity: 0, y: 14, filter: "blur(6px)" },
                          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
                          transition: { duration: 0.4, delay: 1.4 + i * 0.05, ease: "easeOut" },
                        }
                    )}
                  >
                    {word}
                  </motion.span>
                ))}
            </span>
          </div>
        </motion.div>

        {/* Product Image — moves up to center, then further up + fades for curtain */}
        <motion.div
          className="relative z-10 w-full max-w-full sm:max-w-[550px] md:max-w-[800px] lg:max-w-[1100px] mt-14 sm:mt-12 lg:mt-14"
          style={{ y: imageY, scale: imageScale, opacity: imageOpacity }}
        >
          {/* Entrance animation layer */}
          <motion.div
            variants={imageContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* LaserFlow Background */}
            <motion.div
              className="hidden sm:block absolute left-1/2 -translate-x-1/2 bottom-[100%] mb-[-435px] pointer-events-none -z-10 w-[110%] sm:w-[108%] lg:w-[100%]"
              style={{
                height: "1080px",
                maskImage:
                  "linear-gradient(to bottom, transparent 28%, black 40%), linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, transparent 28%, black 40%), linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 2, delay: 1.5 }}
            >
              <Suspense fallback={null}>
                <LaserFlow
                  color="#d4ff2b"
                  wispDensity={1}
                  flowSpeed={0.5}
                  verticalSizing={2}
                  horizontalSizing={3}
                  fogIntensity={0.1}
                  fogScale={0.1}
                  wispSpeed={15}
                  wispIntensity={5}
                  flowStrength={0.25}
                  decay={1.1}
                  horizontalBeamOffset={0}
                  verticalBeamOffset={-0.1}
                />
              </Suspense>

              {/* Base soft blur overlay */}
              <div
                className="absolute inset-0 z-10"
                style={{
                  backdropFilter: "blur(80px)",
                  WebkitBackdropFilter: "blur(80px)",
                }}
              />

              {/* Checkerboard blur overlay */}
              <div
                className="absolute inset-0 z-10"
                style={{
                  backdropFilter: "blur(140px)",
                  WebkitBackdropFilter: "blur(140px)",
                  maskImage:
                    "repeating-conic-gradient(#000 0% 25%, transparent 0% 50%)",
                  WebkitMaskImage:
                    "repeating-conic-gradient(#000 0% 25%, transparent 0% 50%)",
                  maskSize: "500px 500px",
                  WebkitMaskSize: "500px 500px",
                }}
              />
              <div className="absolute inset-0 z-10 bg-background/5 [mask-image:radial-gradient(circle_at_center,transparent_30%,black_70%)]" />
            </motion.div>

            {/* CTA button — fades out */}
            <motion.div
              className="absolute -top-10 left-1/2 -translate-x-1/2 z-20"
              style={{ opacity: ctaOpacity }}
            >
              <motion.div variants={buttonVariants}>
                <Link href="/terminal">
                  <div className="relative group">
                    <Button
                      size="lg"
                      className="relative h-11 px-5 sm:h-14 sm:px-8 bg-primary text-primary-foreground font-bold text-sm sm:text-base rounded-full transition-all gap-2 shadow-[0_0_20px_rgba(212,255,43,0.5)] group-hover:scale-105 group-hover:shadow-[0_0_30px_rgba(212,255,43,0.6)] border-0 hover:!opacity-100"
                    >
                      <div className="bg-background text-primary rounded-full p-1.5 mr-1 flex items-center justify-center">
                        <Terminal className="h-4 w-4" strokeWidth={2.5} />
                      </div>
                      Launch App
                    </Button>
                  </div>
                </Link>
              </motion.div>
            </motion.div>

            {/* Terminal card */}
            <div className="w-full rounded-xl border border-border/50 bg-background backdrop-blur-sm overflow-hidden shadow-[0_-8px_80px_rgba(212,255,43,0.08)] relative mt-8 sm:mt-0">
              <div className="pointer-events-none">
                <div className="hidden sm:block">
                  <MockMarketTerminal />
                </div>
                <div className="block sm:hidden">
                  <MockMarketTerminalMobile />
                </div>
              </div>
              {/* Gradient overlay — fades out to reveal full terminal */}
              <motion.div
                className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent pointer-events-none z-10"
                style={{ opacity: gradientOpacity }}
              />
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Curtain Reveal — overlays full viewport */}
      <motion.div
        className="absolute inset-0 z-40 pointer-events-none"
        style={{ opacity: curtainOpacity }}
      >
        <CurtainReveal
          ref={curtainRef}
          wordIndex={curtainWord}
          onWordChangeComplete={handleWordChangeComplete}
          onComplete={handleCurtainComplete}
          onReverseComplete={handleCurtainReverseComplete}
        />
      </motion.div>

      {/* Features — overlays full viewport after curtain */}
      {showFeatures && (
        <motion.div
          className="absolute inset-0"
          style={{ zIndex: 45 }}
          animate={showCta ? { opacity: 0, y: -60 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: ANIMATION_EASE }}
        >
          <LandingFeatures ref={featuresRef} />
        </motion.div>
      )}

      {/* CTA — overlays after last feature */}
      <AnimatePresence>
        {showCta && (
          <motion.div
            key="landing-cta"
            className="absolute inset-0"
            style={{ zIndex: 46 }}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: { duration: 0.5, ease: ANIMATION_EASE },
              },
              exit: {
                opacity: 0,
                transition: { duration: 0.4, ease: ANIMATION_EASE, delay: 0.3 },
              },
            }}
          >
            <LandingCta />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
