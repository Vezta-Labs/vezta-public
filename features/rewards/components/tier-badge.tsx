"use client"

import { Badge } from "@/components/ui/badge"
import type { RewardTier } from "@/lib/types"
import { cn } from "@/lib/utils"

const tierConfig: Record<
  RewardTier,
  { label: string; color: string; bg: string }
> = {
  bronze: { label: "Bronze", color: "text-orange-400", bg: "bg-orange-400/10" },
  silver: { label: "Silver", color: "text-gray-300", bg: "bg-gray-300/10" },
  gold: { label: "Gold", color: "text-yellow-400", bg: "bg-yellow-400/10" },
  diamond: { label: "Diamond", color: "text-cyan-400", bg: "bg-cyan-400/10" },
}

export function TierBadge({ tier }: { tier: RewardTier }) {
  const config = tierConfig[tier]
  return (
    <Badge
      variant="outline"
      className={cn("font-semibold border-0", config.bg, config.color)}
    >
      {config.label}
    </Badge>
  )
}
