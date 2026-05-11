"use client"

import { useRef, useEffect, useCallback } from "react"
import { CurtainReveal, type CurtainRevealHandle } from "@/components/curtain-reveal"

export default function CurtainPage() {
  const curtainRef = useRef<CurtainRevealHandle>(null)
  const stateRef = useRef<"before" | "playing" | "after" | "reversing">("before")

  const handleComplete = useCallback(() => {
    stateRef.current = "after"
    document.body.style.overflow = ""
  }, [])

  const handleReverseComplete = useCallback(() => {
    stateRef.current = "before"
    document.body.style.overflow = ""
  }, [])

  useEffect(() => {
    const sectionEl = document.getElementById("curtain-section")
    if (!sectionEl) return

    const handleWheel = (e: WheelEvent) => {
      const state = stateRef.current
      if (state === "playing" || state === "reversing") {
        e.preventDefault()
        return
      }

      const goingDown = e.deltaY > 0
      const rect = sectionEl.getBoundingClientRect()

      if (goingDown && state === "before" && rect.top <= window.innerHeight) {
        e.preventDefault()
        stateRef.current = "playing"
        window.scrollTo(0, sectionEl.offsetTop)
        sectionEl.style.position = "fixed"
        sectionEl.style.inset = "0"
        sectionEl.style.zIndex = "50"
        document.body.style.overflow = "hidden"
        curtainRef.current?.play()
        return
      }

      if (!goingDown && state === "after" && rect.bottom >= 0) {
        e.preventDefault()
        stateRef.current = "reversing"
        window.scrollTo(0, sectionEl.offsetTop)
        sectionEl.style.position = "fixed"
        sectionEl.style.inset = "0"
        sectionEl.style.zIndex = "50"
        document.body.style.overflow = "hidden"
        curtainRef.current?.reverse()
        return
      }
    }

    let touchStartY = 0
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY
    }
    const handleTouchMove = (e: TouchEvent) => {
      const state = stateRef.current
      if (state === "playing" || state === "reversing") {
        e.preventDefault()
        return
      }
      const deltaY = touchStartY - e.touches[0].clientY
      const goingDown = deltaY > 0
      const rect = sectionEl.getBoundingClientRect()

      if (goingDown && state === "before" && rect.top <= window.innerHeight) {
        e.preventDefault()
        stateRef.current = "playing"
        window.scrollTo(0, sectionEl.offsetTop)
        sectionEl.style.position = "fixed"
        sectionEl.style.inset = "0"
        sectionEl.style.zIndex = "50"
        document.body.style.overflow = "hidden"
        curtainRef.current?.play()
      }
      if (!goingDown && state === "after" && rect.bottom >= 0) {
        e.preventDefault()
        stateRef.current = "reversing"
        window.scrollTo(0, sectionEl.offsetTop)
        sectionEl.style.position = "fixed"
        sectionEl.style.inset = "0"
        sectionEl.style.zIndex = "50"
        document.body.style.overflow = "hidden"
        curtainRef.current?.reverse()
      }
    }

    window.addEventListener("wheel", handleWheel, { passive: false })
    window.addEventListener("touchstart", handleTouchStart, { passive: true })
    window.addEventListener("touchmove", handleTouchMove, { passive: false })

    return () => {
      window.removeEventListener("wheel", handleWheel)
      window.removeEventListener("touchstart", handleTouchStart)
      window.removeEventListener("touchmove", handleTouchMove)
      document.body.style.overflow = ""
    }
  }, [])

  return (
    <div className="bg-background font-display">
      <section className="flex h-screen flex-col items-center justify-center">
        <p className="text-lg text-muted-foreground">Scroll down</p>
        <div className="mt-4 h-8 w-[1px] animate-pulse bg-muted-foreground/40" />
      </section>

      <div id="curtain-section" className="relative h-screen w-full">
        <CurtainReveal
          ref={curtainRef}
          wordIndex={0}
          onComplete={handleComplete}
          onReverseComplete={handleReverseComplete}
        />
      </div>

      <section className="flex h-screen flex-col items-center justify-center bg-black">
        <p className="text-lg text-white/40">Content continues here...</p>
      </section>
    </div>
  )
}
