"use client"

import { useState, useCallback } from "react"
import { ChevronDown, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MonitorSignal } from "../types"

interface ConflictEventsPanelProps {
  signals: MonitorSignal[]
  focusedSignalId: string | null
  onFocusSignal: (signal: MonitorSignal | null) => void
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return "now"
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`
  return `${Math.floor(seconds / 86400)}d`
}

function ConflictEventRow({
  signal,
  isFocused,
  onClick,
}: {
  signal: MonitorSignal
  isFocused: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 w-full px-3 py-1.5 text-left border-b border-border/50 transition-colors",
        "hover:bg-secondary/30",
        isFocused && "bg-secondary/50 border-l-2 border-l-destructive",
      )}
    >
      <span className="font-mono text-[11px] text-destructive shrink-0 w-8">
        {getTimeAgo(signal.timestamp)}
      </span>
      <span className="text-[12px] shrink-0">{signal.countryFlag}</span>
      <span className="font-display text-[12px] text-foreground truncate flex-1">
        {signal.headline}
      </span>
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full shrink-0",
          signal.severity === "critical" ? "bg-destructive" : "bg-amber-500",
        )}
      />
    </button>
  )
}

export function ConflictEventsPanel({
  signals,
  focusedSignalId,
  onFocusSignal,
}: ConflictEventsPanelProps) {
  const [collapsed, setCollapsed] = useState(false)

  const handleRowClick = useCallback(
    (signal: MonitorSignal) => {
      if (focusedSignalId === signal.id) {
        onFocusSignal(null)
      } else {
        onFocusSignal(signal)
      }
    },
    [focusedSignalId, onFocusSignal],
  )

  return (
    <div className="shrink-0 border-t border-border">
      {/* Header */}
      <button
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex items-center gap-2 w-full h-8 px-3 bg-[#080808] hover:bg-[#0f0f0f] transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="font-display text-[12px] font-semibold tracking-wide text-foreground">
          CONFLICT EVENTS
        </span>
        <span className="bg-destructive/20 text-destructive px-1.5 py-px rounded text-[9px] font-bold font-mono">
          {signals.length}
        </span>
        <div className="flex items-center gap-1.5 ml-auto">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive" />
          </span>
          <span className="text-[10px] font-mono font-semibold text-destructive">
            LIVE
          </span>
        </div>
      </button>

      {/* Rows */}
      {!collapsed && (
        <div className="overflow-y-auto max-h-[120px] lg:max-h-[200px] bg-background">
          {signals.length === 0 ? (
            <div className="flex items-center justify-center h-16 text-[12px] text-muted-foreground">
              No conflict events detected
            </div>
          ) : (
            signals.map((signal) => (
              <ConflictEventRow
                key={signal.id}
                signal={signal}
                isFocused={focusedSignalId === signal.id}
                onClick={() => handleRowClick(signal)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}
