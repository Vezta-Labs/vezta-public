"use client"

import { useEffect, useRef } from "react"

interface StarfieldProps {
  count?: number
  color?: string
  opacity?: number
  speed?: number
  className?: string
}

export function Starfield({
  count = 200,
  color = "#D4FF2B",
  opacity = 0.6,
  speed = 0.3,
  className,
}: StarfieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const stars: { x: number; y: number; r: number; twinkleSpeed: number; twinkleOffset: number }[] = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.offsetWidth
      const h = canvas.offsetHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const initStars = () => {
      stars.length = 0
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * canvas.offsetWidth,
          y: Math.random() * canvas.offsetHeight,
          r: Math.random() * 1.2 + 0.3,
          twinkleSpeed: Math.random() * 2 + 1,
          twinkleOffset: Math.random() * Math.PI * 2,
        })
      }
    }

    resize()
    initStars()

    let raf = 0
    let lastTime = performance.now()
    let elapsedSinceInit = 0

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)

      const dt = Math.min((now - lastTime) / 1000, 0.1)
      lastTime = now
      elapsedSinceInit += dt

      // Clear with full transparency so the background shows through
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight)

      for (const star of stars) {
        const twinkle = Math.sin(elapsedSinceInit * star.twinkleSpeed + star.twinkleOffset) * 0.5 + 0.5
        const alpha = twinkle * opacity

        // Slow drift upward
        star.y -= speed * dt * (0.5 + twinkle * 0.5)
        if (star.y < -5) {
          star.y = canvas.offsetHeight + 5
          star.x = Math.random() * canvas.offsetWidth
        }

        ctx.beginPath()
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.globalAlpha = alpha
        ctx.fill()

        // Glow for larger stars
        if (star.r > 0.8) {
          ctx.beginPath()
          ctx.arc(star.x, star.y, star.r * 3, 0, Math.PI * 2)
          const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.r * 3)
          glow.addColorStop(0, color)
          glow.addColorStop(1, "transparent")
          ctx.fillStyle = glow
          ctx.globalAlpha = alpha * 0.3
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    raf = requestAnimationFrame(animate)

    const ro = new ResizeObserver(() => {
      resize()
      initStars()
    })
    ro.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [count, color, opacity, speed])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    />
  )
}
