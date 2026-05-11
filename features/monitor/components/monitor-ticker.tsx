"use client"

import { cn } from "@/lib/utils"
import type { MonitorSignal } from "@/features/monitor/types"

interface MonitorTickerProps {
  signals: MonitorSignal[]
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

function SeverityBadge({ severity }: { severity: MonitorSignal["severity"] }) {
  return (
    <span
      className={cn(
        "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0",
        severity === "critical" && "bg-destructive/20 text-destructive",
        severity === "high" && "bg-amber-500/20 text-amber-400",
        severity === "low" && "bg-muted-foreground/20 text-muted-foreground"
      )}
    >
      {severity}
    </span>
  )
}

export function MonitorTicker({ signals }: MonitorTickerProps) {
  const tickerItems = signals.filter(
    (s) => s.severity === "critical" || s.severity === "high"
  )

  return (
    <div className="flex items-center h-12 bg-background overflow-hidden">
      {/* LIVE badge */}
      {/* <div className="flex items-center gap-1.5 bg-success/20 border border-success/30 rounded-full px-2.5 py-1 ml-3 mr-3 shrink-0">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
        </span>
        <span className="text-[11px] font-bold text-success tracking-wide">LIVE</span>
      </div> */}

      {/* Marquee */}
      <div className="flex-1 overflow-hidden relative">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...tickerItems, ...tickerItems].map((signal, i) => {
            const content = (
              <>
                <SeverityBadge severity={signal.severity} />
                <span className="text-[12px] text-foreground font-medium truncate max-w-[300px]">
                  {signal.headline}
                </span>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {getTimeAgo(signal.timestamp)}
                </span>
                <span className="text-muted-foreground/50 shrink-0">·</span>
              </>
            )
            return signal.sourceUrl ? (
              <a
                key={`${signal.id}-${i}`}
                href={signal.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 mr-6 shrink-0 hover:text-primary transition-colors"
              >
                {content}
              </a>
            ) : (
              <div key={`${signal.id}-${i}`} className="flex items-center gap-2 mr-6 shrink-0">
                {content}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
