"use client"

import type { Market, OrderBook } from "@/lib/types"

export function TradingPanel({
  market: _market,
  onTradeSubmit: _onTradeSubmit,
  defaultSide: _defaultSide,
  onSideChange: _onSideChange,
  orderBookSelection: _orderBookSelection,
  orderBook: _orderBook,
}: {
  market: Market
  onTradeSubmit?: () => void
  defaultSide?: "yes" | "no"
  onSideChange?: (side: "yes" | "no") => void
  orderBookSelection?: { priceCents: number } | null
  orderBook?: OrderBook | null
}) {
  // [proprietary]
  return null
}
