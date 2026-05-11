"use client"

import { useMemo } from "react"
import type { Market, MarketCategory, MarketSource } from "@/lib/types"
import type { MarketSummaryDto } from "@/lib/api/gen/models/MarketSummaryDto"
import { useGetMarkets } from "@/lib/api/gen/hooks/marketsController/useGetMarkets"
import { MarketTable } from "@/features/markets/components/market-table"
import { PriceTicker } from "@/features/markets/components/price-ticker"
import { MarketsSubnav } from "@/features/markets/components/markets-subnav"
import { resolveMarketImageUrl } from "@/lib/market-image"

function mapSummaryToMarket(dto: MarketSummaryDto): Market {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    description: "",
    category: dto.category as MarketCategory,
    source: dto.source as MarketSource,
    imageUrl: resolveMarketImageUrl({ imageUrl: dto.imageUrl, source: dto.source, slug: dto.slug }),
    yesPrice: dto.currentPrice,
    noPrice: +(1 - dto.currentPrice).toFixed(4),
    volume24h: dto.volume24h,
    volumeTotal: 0,
    liquidity: dto.liquidity,
    openInterest: 0,
    change24h: dto.change24h,
    createdAt: dto.startedAt,
    closesAt: dto.endDate,
    resolvedAt: null,
    resolution: null,
    tags: [],
    eventGroupId: null,
    sparklineData: dto.sparklineData.map(Number),
  }
}

export default function SportsMarketsPage() {
  const { data, isLoading } = useGetMarkets({ category: "sports", limit: 50 })
  const sportsMarkets = useMemo<Market[]>(
    () => (data?.markets ?? []).map(mapSummaryToMarket),
    [data]
  )

  return (
    <div className="h-full w-full min-w-0 flex flex-col">
      <PriceTicker />
      <MarketsSubnav />
      <div className="flex-1 overflow-hidden">
        <MarketTable markets={sportsMarkets} skipLoading={!isLoading} />
      </div>
    </div>
  )
}
