"use client"

import { Button } from "@/components/ui/button"
import { formatPrice, formatSide } from "@/lib/utils"
import type { Market } from "@/lib/types"

export function MobileTradeBar({
  market,
  onTradeClick,
}: {
  market: Market
  onTradeClick: (side: "yes" | "no") => void
}) {
  const isShortDuration = market.durationType === "SHORT_5M" || market.durationType === "SHORT_15M"
  const yesLabel = formatSide("yes", isShortDuration)
  const noLabel = formatSide("no", isShortDuration)

  return (
    <div className="flex lg:hidden items-center gap-3 px-4 py-3 border-t border-border bg-background shrink-0 relative">
      <Button
        className="flex-1 h-12 bg-success hover:bg-success/90 text-white font-bold text-sm rounded-lg gap-2"
        onClick={() => onTradeClick("yes")}
      >
        <span>Buy {yesLabel}</span>
        <span className="font-mono">{formatPrice(market.yesPrice)}</span>
      </Button>
      <Button
        className="flex-1 h-12 bg-destructive hover:bg-destructive/90 text-white font-bold text-sm rounded-lg gap-2"
        onClick={() => onTradeClick("no")}
      >
        <span>Buy {noLabel}</span>
        <span className="font-mono">{formatPrice(market.noPrice)}</span>
      </Button>
    </div>
  )
}
