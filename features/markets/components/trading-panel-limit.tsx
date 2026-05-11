"use client"

import type { Market } from "@/lib/types"

export function TradingPanelLimit({
  market: _market,
  isBuy: _isBuy,
  side: _side,
  onTradeSubmit: _onTradeSubmit,
}: {
  market: Market
  isBuy: boolean
  side: "yes" | "no"
  onTradeSubmit?: () => void
}) {
  // [proprietary]
  return null
}
