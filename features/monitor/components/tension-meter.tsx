"use client"

import { HelpCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TensionLevel } from "../types"

interface TensionMeterProps {
  tension: TensionLevel
}

export function TensionMeter({ tension }: TensionMeterProps) {
  return (
    <div className="flex items-center gap-3 rounded-full border border-border bg-card/80 px-4 py-1.5 backdrop-blur">
      {/* Pulsing dot */}
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-destructive opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
      </span>

      {/* Label */}
      <span className="font-display text-xs uppercase tracking-widest text-muted-foreground">
        Global Tension
      </span>

      {/* Score */}
      <span className="font-mono text-lg font-bold text-foreground">
        {tension.score}
      </span>

      {/* Severity label */}
      <span className={cn("font-mono text-xs font-semibold", tension.color)}>
        {tension.label}
      </span>

      {/* Help icon */}
      <span title="Composite score based on signal severity and frequency">
        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
      </span>
    </div>
  )
}
