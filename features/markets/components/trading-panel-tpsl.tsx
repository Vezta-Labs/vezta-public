"use client"

import type { Market } from "@/lib/types"

export function TradingPanelTpsl({
  market: _market,
  side: _side,
  onTpSlChange: _onTpSlChange,
}: {
  market: Market
  side: "yes" | "no"
  onTpSlChange: (tp: number | null, sl: number | null) => void
}) {
  // [proprietary]
  return null
}
