"use client"

import { Flame } from "lucide-react"

export function StreakDisplay({ streak }: { streak: number }) {
  return (
    <div className="flex items-center gap-2 p-4 bg-secondary border border-border rounded-sm">
      <Flame className="h-6 w-6 text-orange-400" />
      <div>
        <p className="text-lg font-bold font-mono">{streak} Day Streak</p>
        <p className="text-xs text-muted-foreground">
          Keep trading to maintain streak!
        </p>
      </div>
    </div>
  )
}
