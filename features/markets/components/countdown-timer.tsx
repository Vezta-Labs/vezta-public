"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface CountdownTimerProps {
  closesAt: string
  className?: string
}

export function CountdownTimer({ closesAt, className }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(closesAt))

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(getRemainingSeconds(closesAt))
    }, 1000)
    return () => clearInterval(interval)
  }, [closesAt])

  if (remaining <= 0) {
    return (
      <span className={cn("font-mono text-sm tabular-nums text-muted-foreground", className)}>
        RESOLVED
      </span>
    )
  }

  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60

  return (
    <span
      className={cn(
        "font-mono text-sm tabular-nums font-medium",
        remaining < 60 ? "text-destructive" : "text-primary",
        className,
      )}
    >
      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
    </span>
  )
}

function getRemainingSeconds(closesAt: string): number {
  const diff = new Date(closesAt).getTime() - Date.now()
  return Math.max(0, Math.floor(diff / 1000))
}
