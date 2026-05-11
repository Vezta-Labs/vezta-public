"use client"

import { useEffect, useState } from "react"
import { Clock } from "lucide-react"

interface ShortDurationEmptyStateProps {
  durationType: "SHORT_5M" | "SHORT_15M"
}

const formatTimeOfDay = (date: Date) =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })

const pad = (n: number) => n.toString().padStart(2, "0")

export function ShortDurationEmptyState({ durationType }: ShortDurationEmptyStateProps) {
  const intervalMs = durationType === "SHORT_15M" ? 15 * 60 * 1000 : 5 * 60 * 1000
  const label = durationType === "SHORT_15M" ? "15-min" : "5-min"

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const nextSlot = Math.ceil(now / intervalMs) * intervalMs
  const remainingMs = Math.max(0, nextSlot - now)
  const totalSeconds = Math.floor(remainingMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  return (
    <div className="flex flex-col items-center justify-center py-16 mt-24 gap-4 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto">
      <Clock className="h-12 w-12 text-muted-foreground" />
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-lg font-bold text-foreground">Next {label} market in</h3>
        <p
          className="font-mono text-3xl font-bold text-primary tabular-nums"
          aria-live="polite"
        >
          {pad(minutes)}:{pad(seconds)}
        </p>
        <p className="text-sm text-muted-foreground text-center max-w-[280px]">
          Opens at {formatTimeOfDay(new Date(nextSlot))}
        </p>
      </div>
    </div>
  )
}
