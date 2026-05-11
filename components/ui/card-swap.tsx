"use client"

import { Children, useEffect, useRef, useMemo, useCallback } from "react"
import { animate } from "framer-motion"
import { cn } from "@/lib/utils"

interface CardSwapProps {
  width?: number
  height?: number
  cardDistance?: number
  verticalDistance?: number
  delay?: number
  pauseOnHover?: boolean
  skewAmount?: number
  children: React.ReactNode
  className?: string
}

function getSlot(
  i: number,
  cardDistance: number,
  verticalDistance: number,
  total: number
) {
  return {
    x: i * cardDistance,
    y: -i * verticalDistance,
    z: -i * cardDistance * 1.5,
    zIndex: total - i,
  }
}

function setTransform(
  el: HTMLDivElement,
  x: number,
  y: number,
  z: number,
  skewY: number,
  zIndex: number,
  opacity = 1
) {
  el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) skewY(${skewY}deg)`
  el.style.zIndex = String(zIndex)
  el.style.opacity = String(opacity)
}

const springTransition = {
  type: "spring" as const,
  stiffness: 100,
  damping: 16,
  mass: 0.8,
}

export function CardSwap({
  width = 320,
  height = 200,
  cardDistance = 30,
  verticalDistance = 30,
  delay = 4000,
  pauseOnHover = true,
  skewAmount = 6,
  children,
  className,
}: CardSwapProps) {
  const childArr = useMemo(() => Children.toArray(children), [children])
  const total = childArr.length
  const orderRef = useRef(Array.from({ length: total }, (_, i) => i))
  const pausedRef = useRef(false)
  const animatingRef = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  // Place all cards in initial positions
  useEffect(() => {
    orderRef.current.forEach((childIdx, stackPos) => {
      const el = cardRefs.current[childIdx]
      if (!el) return
      const slot = getSlot(stackPos, cardDistance, verticalDistance, total)
      setTransform(el, slot.x, slot.y, slot.z, skewAmount, slot.zIndex)
    })
  }, [cardDistance, verticalDistance, total, skewAmount])

  const swap = useCallback(async () => {
    if (pausedRef.current || animatingRef.current) return
    if (orderRef.current.length < 2) return

    animatingRef.current = true
    const order = orderRef.current
    const frontIdx = order[0]
    const rest = order.slice(1)
    const frontEl = cardRefs.current[frontIdx]

    if (!frontEl) {
      animatingRef.current = false
      return
    }

    // 1) Drop front card down
    const frontSlot = getSlot(0, cardDistance, verticalDistance, total)
    animate(frontEl, {
      y: [frontSlot.y, 500],
      opacity: [1, 0],
    }, {
      duration: 0.7,
      ease: [0.4, 0, 0.2, 1],
      // Framer Motion animate() on elements uses the Web Animations API-like syntax
    })

    // 2) After overlap, promote rest
    await new Promise((r) => setTimeout(r, 250))

    const promotePromises = rest.map((childIdx, newStackPos) => {
      const el = cardRefs.current[childIdx]
      if (!el) return Promise.resolve()
      const slot = getSlot(newStackPos, cardDistance, verticalDistance, total)
      el.style.zIndex = String(slot.zIndex)
      return animate(el, {
        x: slot.x,
        y: slot.y,
        z: slot.z,
      }, {
        ...springTransition,
        delay: newStackPos * 0.06,
      }).then(() => {})
    })

    await Promise.all(promotePromises)

    // 3) Return dropped card to back
    const backSlot = getSlot(total - 1, cardDistance, verticalDistance, total)
    frontEl.style.zIndex = String(backSlot.zIndex)
    setTransform(frontEl, backSlot.x, backSlot.y + 200, backSlot.z, skewAmount, backSlot.zIndex, 0)

    await animate(frontEl, {
      y: backSlot.y,
      opacity: 1,
    }, {
      ...springTransition,
    }).then(() => {})

    // 4) Update order
    orderRef.current = [...rest, frontIdx]
    animatingRef.current = false
  }, [cardDistance, verticalDistance, total, skewAmount])

  // Auto-swap
  useEffect(() => {
    const id = setInterval(swap, delay)
    return () => clearInterval(id)
  }, [swap, delay])

  // Pause on hover
  useEffect(() => {
    if (!pauseOnHover || !containerRef.current) return
    const node = containerRef.current
    const pause = () => { pausedRef.current = true }
    const resume = () => { pausedRef.current = false }
    node.addEventListener("mouseenter", pause)
    node.addEventListener("mouseleave", resume)
    return () => {
      node.removeEventListener("mouseenter", pause)
      node.removeEventListener("mouseleave", resume)
    }
  }, [pauseOnHover])

  return (
    <div
      ref={containerRef}
      className={cn("relative", className)}
      style={{
        width: width + cardDistance * (total - 1),
        height: height + verticalDistance * (total - 1),
        perspective: 900,
      }}
    >
      {childArr.map((child, i) => (
        <div
          key={i}
          ref={(el) => { cardRefs.current[i] = el }}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width,
            height,
            transformStyle: "preserve-3d",
            willChange: "transform",
            backfaceVisibility: "hidden",
          }}
        >
          {child}
        </div>
      ))}
    </div>
  )
}

export function SwapCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "w-full h-full rounded-lg border border-border bg-card/90 backdrop-blur-sm overflow-hidden",
        className
      )}
    >
      {children}
    </div>
  )
}
