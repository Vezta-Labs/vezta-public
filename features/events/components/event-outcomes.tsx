"use client"

import { formatUsd } from "@/lib/utils"
import type { EventOutcome } from "@/lib/types"

export function EventOutcomes({ outcomes }: { outcomes: EventOutcome[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {outcomes.map((outcome) => (
        <div
          key={outcome.id}
          className="p-4 bg-card border border-border rounded-sm flex items-center gap-3"
        >
          <div
            className="h-8 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: outcome.color }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium truncate">{outcome.outcomeName ?? outcome.title}</p>
              <p className="text-lg font-bold font-mono shrink-0 ml-2">
                {(outcome.probability * 100).toFixed(0)}%
              </p>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              {formatUsd(outcome.volume)} vol
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
