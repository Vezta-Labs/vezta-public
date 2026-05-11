"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"
import { useGetMarkets } from "@/lib/api/gen/hooks/marketsController/useGetMarkets"
import type { MarketSummaryDto } from "@/lib/api/gen/models/MarketSummaryDto"

/** Shorten a market title into a compact ticker label (e.g. uppercase, ≤ 30 chars) */
function toTickerLabel(title: string) {
  return title
    .replace(/\?$/, "")
    .replace(/^Will\s+/i, "")
    .toUpperCase()
    .slice(0, 30)
}

function TickerItem({ market }: { market: MarketSummaryDto }) {
  const pct = Math.round(market.currentPrice * 100)
  const color = pct >= 50 ? "text-success" : "text-destructive"

  return (
    <Link
      href={`/market/${market.slug}`}
      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
    >
      <span className="text-[14px] font-medium text-muted-foreground font-display">
        {toTickerLabel(market.title)}:
      </span>
      <span
        className={cn(
          "text-[14px] font-medium font-display tabular-nums",
          color
        )}
      >
        {pct}% YES
      </span>
    </Link>
  )
}

export function PriceTicker({ markets: externalMarkets }: { markets?: MarketSummaryDto[] } = {}) {
  // Only fetch if no external data provided (avoids duplicate request on terminal page)
  const { data } = useGetMarkets(
    { sort: "volume", limit: 10 },
    { query: { staleTime: 30_000, refetchInterval: 30_000, enabled: !externalMarkets } },
  )

  const markets = externalMarkets ?? data?.markets ?? []

  // Nothing to render yet
  if (markets.length === 0) {
    return (
      <div className="h-9 w-full bg-[#080808] border-b border-border flex items-center overflow-hidden shrink-0" />
    )
  }

  // Duplicate for seamless marquee loop
  const allItems = [...markets, ...markets]

  return (
    <div className="h-9 w-full bg-[#080808] border-b border-border flex items-center overflow-hidden shrink-0">
      <div className="flex items-center gap-6 px-6 animate-marquee-slow whitespace-nowrap">
        {allItems.map((market, i) => (
          <div key={`${market.id}-${i}`} className="flex items-center">
            <TickerItem market={market} />
            {i < allItems.length - 1 && (
              <div className="w-1 h-1 rounded-full bg-border mx-4" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
