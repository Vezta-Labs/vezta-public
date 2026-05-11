"use client"

import { useEffect } from "react"
import { X, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MonitorSignal } from "../types"

interface SignalPopupProps {
  signal: MonitorSignal
  onClose: () => void
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-destructive/20 text-destructive",
  high: "bg-amber-500/20 text-amber-500",
  low: "bg-success/20 text-success",
}

export function SignalPopup({ signal, onClose }: SignalPopupProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const elapsed = Math.floor((Date.now() - signal.timestamp.getTime()) / 60_000)
  const timeLabel = elapsed < 1 ? "just now" : `${elapsed}m ago`

  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative max-w-[400px] rounded-sm border border-border bg-card p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-2 top-2 rounded-sm p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold uppercase font-mono",
              SEVERITY_STYLES[signal.severity]
            )}
          >
            {signal.severity}
          </span>
          <span className="text-sm">
            {signal.countryFlag} {signal.countryCode}
          </span>
        </div>

        {/* Headline */}
        <h3 className="mt-2 font-display text-sm font-bold text-foreground">
          {signal.headline}
        </h3>

        {/* Separator */}
        <div className="my-3 h-px bg-border" />

        {/* Summary */}
        <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          What happened
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {signal.summary}
        </p>

        {/* Source */}
        <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          {signal.sourceUrl ? (
            <a
              href={signal.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {signal.sourceName}
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="font-medium text-foreground">
              {signal.sourceName}
            </span>
          )}
          <span>·</span>
          <span>{timeLabel}</span>
        </div>
        <p className="mt-1 font-mono text-[10px] text-muted-foreground">
          Verify before trading
        </p>

        {/* Related market move */}
        {signal.relatedMarketMove && (
          <div className="mt-3 rounded-sm border border-border bg-secondary px-2 py-1.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Related market
            </p>
            <p className="font-mono text-xs font-semibold text-success">
              {signal.relatedMarketMove}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
