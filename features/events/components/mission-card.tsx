"use client"

import { Button } from "@/components/ui/button"
import type { Mission } from "@/lib/types"
import { Check } from "lucide-react"

export function MissionCard({ mission }: { mission: Mission }) {
  const progressPct = Math.min(
    (mission.progress / mission.target) * 100,
    100
  )

  return (
    <div className="flex items-center gap-4 p-3 bg-card border border-border rounded-sm">
      <div
        className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 ${
          mission.completed
            ? "bg-primary border-primary"
            : "border-border bg-secondary"
        }`}
      >
        {mission.completed && (
          <Check className="h-3.5 w-3.5 text-primary-foreground" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium truncate">{mission.title}</p>
          <span className="text-xs font-mono text-primary shrink-0 ml-2">
            +{mission.reward} pts
          </span>
        </div>
        {!mission.completed && (
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground font-mono">
              {mission.progress}/{mission.target}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
