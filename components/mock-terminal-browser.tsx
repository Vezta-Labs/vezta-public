"use client"

import { useState, useEffect } from "react"
import { mockMarkets, mockEventGroups, mockArbitrageOpportunities } from "@/lib/mock"
import type { Market } from "@/lib/types"
import { MarketTable } from "@/features/markets/components/market-table"
import { PriceTicker } from "@/features/markets/components/price-ticker"

const LIVE_FIELDS: (keyof Market)[] = ["yesPrice", "volume24h", "change24h", "liquidity"]

export function MockTerminalBrowser() {
  const [markets, setMarkets] = useState(mockMarkets)

  useEffect(() => {
    const id = setInterval(() => {
      setMarkets(prev => {
        const idx = Math.floor(Math.random() * prev.length)
        const field = LIVE_FIELDS[Math.floor(Math.random() * LIVE_FIELDS.length)]
        return prev.map((m, i) => {
          if (i !== idx) return m
          const updated = { ...m }
          const v = m[field] as number
          const delta = v * (Math.random() * 0.02) * (Math.random() > 0.5 ? 1 : -1)
          ;(updated as Record<string, unknown>)[field] = +(v + delta).toFixed(4)
          updated.noPrice = +(1 - updated.yesPrice).toFixed(4)
          const sparkline = [...(m.sparklineData || []), updated.yesPrice]
          updated.sparklineData = sparkline.slice(-20)
          return updated
        })
      })
    }, 150)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-background text-foreground text-left pointer-events-none select-none">
      <PriceTicker />
      <div className="flex-1 overflow-hidden">
        <MarketTable
          markets={markets}
          eventGroups={mockEventGroups}
          arbitrageOpportunities={mockArbitrageOpportunities}
          skipLoading
        />
      </div>
    </div>
  )
}
