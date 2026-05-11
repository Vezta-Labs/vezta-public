"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Challenge } from "@/lib/types"
import { Users, Clock } from "lucide-react"

const difficultyColors: Record<string, string> = {
  easy: "text-green-400 bg-green-400/10",
  medium: "text-yellow-400 bg-yellow-400/10",
  hard: "text-red-400 bg-red-400/10",
}

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const progressPct = Math.min(
    (challenge.progress / challenge.target) * 100,
    100
  )

  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(challenge.endsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
  )

  return (
    <div className="p-4 bg-card border border-border rounded-sm space-y-3">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h3 className="font-semibold text-sm">{challenge.title}</h3>
          <p className="text-xs text-muted-foreground">
            {challenge.description}
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn(
            "text-xs capitalize border-0",
            difficultyColors[challenge.difficulty]
          )}
        >
          {challenge.difficulty}
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground font-mono">
          {challenge.progress}/{challenge.target}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {challenge.participants.toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {daysLeft}d left
          </span>
        </div>
        <span className="font-mono text-primary font-medium">
          {challenge.rewardType === "points"
            ? `+${challenge.reward} pts`
            : `+$${challenge.reward}`}
        </span>
      </div>
    </div>
  )
}
