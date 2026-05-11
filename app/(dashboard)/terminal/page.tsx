"use client"

import { useState, useMemo, useCallback } from "react"
import type { Market, MarketCategory, MarketSource } from "@/lib/types"
import type { GetMarketsQueryParamsSourceEnumKey } from "@/lib/api/gen/models/GetMarkets"
import type { EventGroup, EventOutcome } from "@/lib/types/event"
import type { MarketSummaryDto } from "@/lib/api/gen/models/MarketSummaryDto"
import type { EventItemDto } from "@/lib/api/gen/models/EventItemDto"
import { useInfiniteMarkets } from "@/features/markets/hooks/use-infinite-markets"
import { useInfiniteEvents } from "@/features/markets/hooks/use-infinite-events"
import { useGetArbitrage } from "@/lib/api/gen/hooks/arbitrageController/useGetArbitrage"
import { useGetMarkets } from "@/lib/api/gen/hooks/marketsController/useGetMarkets"
import { resolveMarketImageUrl } from "@/lib/market-image"
import type { ArbitrageOpportunity, ArbitrageSource } from "@/lib/types/arbitrage"
import type { ArbitrageOpportunityDto } from "@/lib/api/gen/models/ArbitrageOpportunityDto"
import { MarketTable, type ViewMode } from "@/features/markets/components/market-table"
import { PriceTicker } from "@/features/markets/components/price-ticker"

const OUTCOME_COLORS = ["#EF4444", "#3B82F6", "#F97316", "#8B5CF6", "#22C55E", "#EAB308", "#06B6D4", "#6B7280"]
const SHORT_DURATION_REFRESH_MS = 20_000
const BACKGROUND_REFRESH_MS = 60_000

function mapEventToGroup(dto: EventItemDto): EventGroup {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    description: dto.description,
    imageUrl: dto.imageUrl ?? "",
    category: dto.category,
    source: dto.source as "polymarket" | "kalshi",
      outcomes: dto.outcomes.map((o, i): EventOutcome => ({
        id: o.id,
        title: o.title,
        outcomeName: o.outcomeName,
        probability: o.probability,
        color: OUTCOME_COLORS[i % OUTCOME_COLORS.length],
        imageUrl: o.imageUrl ?? "",
        marketId: o.marketId,
        marketSlug: o.marketSlug,
        volume: o.volume,
        liquidity: o.liquidity,
        change24h: o.change24h,
        sparklineData: o.sparklineData,
      })),
    totalVolume: dto.totalVolume,
    totalLiquidity: dto.totalLiquidity,
    closesAt: dto.closesAt,
    status: dto.status as "active" | "resolved" | "upcoming",
  }
}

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
    resolvedAt: dto.status === 'resolved' ? (dto.endDate ?? new Date().toISOString()) : null,
    resolution: dto.status === 'resolved'
      ? dto.currentPrice >= 0.99 ? 'yes' : dto.currentPrice <= 0.01 ? 'no' : 'void'
      : null,
    tags: [],
    eventGroupId: null,
    sparklineData: dto.sparklineData.map(Number),
    durationType: (dto.durationType as any) ?? "STANDARD",
    underlyingAsset: (dto.underlyingAsset as any) ?? null,
    targetPrice: dto.targetPrice != null ? Number(dto.targetPrice) : null,
    bestBid: dto.bestBid != null ? Number(dto.bestBid) : null,
    bestAsk: dto.bestAsk != null ? Number(dto.bestAsk) : null,
    lastTradePrice: dto.lastTradePrice != null ? Number(dto.lastTradePrice) : null,
    dflowAvailable: (dto as any).dflowAvailable ?? false,
  }
}

export default function MarketsPage() {
  const [sourceFilter, setSourceFilter] = useState("All")
  const [viewMode, setViewMode] = useState<ViewMode>("markets")
  const sourceParam = sourceFilter !== "All" ? sourceFilter.toLowerCase() as GetMarketsQueryParamsSourceEnumKey : undefined
  const {
    data: marketsData,
    isLoading,
    isFetching,
    hasNextPage: hasMoreMarkets,
    fetchNextPage: fetchMoreMarkets,
    isFetchingNextPage: isFetchingMoreMarkets,
  } = useInfiniteMarkets(sourceParam ? { source: sourceParam } : undefined)
  const markets = useMemo<Market[]>(
    () => (marketsData?.pages ?? []).flatMap((p) => p.markets.map(mapSummaryToMarket)),
    [marketsData]
  )

  // Only fetch events when the events tab is active (or has been activated)
  const [eventsActivated, setEventsActivated] = useState(false)
  const [arbActivated, setArbActivated] = useState(false)
  // Defer 5min/15min queries until their tab is selected — these were firing
  // on every dashboard load even when the user stayed on the default
  // "markets" tab, doubling the initial query fan-out.
  const [short5mActivated, setShort5mActivated] = useState(true)
  const [short15mActivated, setShort15mActivated] = useState(true)

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode)
    if (mode === "events") setEventsActivated(true)
    if (mode === "arb") setArbActivated(true)
    if (mode === "5min") setShort5mActivated(true)
    if (mode === "15min") setShort15mActivated(true)
  }, [])

  const {
    data: eventsData,
    hasNextPage: hasMoreEvents,
    fetchNextPage: fetchMoreEvents,
    isFetchingNextPage: isFetchingMoreEvents,
  } = useInfiniteEvents({ enabled: eventsActivated })

  const eventGroups = useMemo<EventGroup[]>(
    () => (eventsData?.pages ?? []).flatMap((p) => p.events.map(mapEventToGroup)),
    [eventsData]
  )

  const { data: arbData } = useGetArbitrage(
    { sort: "spread" },
    { query: { enabled: arbActivated } },
  )
  const arbitrageOpportunities = useMemo<ArbitrageOpportunity[]>(
    () => (arbData?.opportunities ?? []).map((dto): ArbitrageOpportunity => ({
      id: dto.id,
      slug: dto.slug,
      title: dto.title,
      category: dto.category as MarketCategory,
      imageUrl: typeof dto.imageUrl === "string" ? dto.imageUrl : "",
      closesAt: dto.closesAt,
      createdAt: dto.createdAt,
      sources: dto.sources.map((s: any): ArbitrageSource => ({
        source: s.source as MarketSource,
        marketId: s.marketId ?? dto.id,
        slug: s.slug ?? dto.slug,
        yesPrice: s.yesPrice,
        noPrice: s.noPrice,
        volume24h: s.volume24h,
        liquidity: s.liquidity,
        change24h: s.change24h,
        sparklineData: s.sparklineData ?? [],
      })),
      spread: dto.spread,
      roi: dto.roi,
      combinedVolume: dto.combinedVolume,
      combinedLiquidity: dto.combinedLiquidity,
      direction: dto.direction,
    })),
    [arbData]
  )
  // Short-duration markets (5-min from Polymarket, 15-min from Kalshi).
  // 5M is Polymarket-only — skip when user filters to Kalshi.
  // 15M is Kalshi-only — Polymarket's "15M" markets are actually 3 stacked 5-min
  // markets per Polymarket's design, so we don't surface them under the 15 Min tab.
  // Also deferred until the 5min/15min tab is selected to avoid eager queries
  // on the default markets tab (~2 extra round-trips per dashboard load).
  const skip5min = sourceFilter === "Kalshi"
  const skip15min = sourceFilter === "Polymarket"
  const { data: markets5minData } = useGetMarkets(
    {
      durationType: "SHORT_5M" as any,
      // 5M is Polymarket-only; the source param is intentional, not a leftover bug.
      source: "polymarket" as any,
      limit: 50,
    },
    {
      query: {
        enabled: !skip5min && short5mActivated,
        staleTime: 15_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
        refetchInterval: () =>
          document.visibilityState === "visible"
            ? SHORT_DURATION_REFRESH_MS
            : BACKGROUND_REFRESH_MS,
      },
    },
  )
  const markets5min = useMemo<Market[]>(
    () => (markets5minData?.markets ?? []).map(mapSummaryToMarket),
    [markets5minData],
  )

  const { data: markets15minData } = useGetMarkets(
    {
      durationType: "SHORT_15M" as any,
      // 15M is Kalshi-only; the source param is intentional, not a leftover bug.
      source: "kalshi" as any,
      limit: 50,
    },
    {
      query: {
        enabled: !skip15min && short15mActivated,
        staleTime: 15_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
        refetchInterval: () =>
          document.visibilityState === "visible"
            ? SHORT_DURATION_REFRESH_MS
            : BACKGROUND_REFRESH_MS,
      },
    },
  )
  const markets15min = useMemo<Market[]>(
    () => (markets15minData?.markets ?? []).map(mapSummaryToMarket),
    [markets15minData],
  )

  // Top 10 markets by volume for the ticker — reuses the same query data
  const tickerMarkets = useMemo(
    () => (marketsData?.pages?.[0]?.markets ?? []).slice(0, 10),
    [marketsData]
  )

  return (
    <div className="w-full min-w-0 flex flex-col">
      <PriceTicker markets={tickerMarkets} />
      <MarketTable
          markets={markets}
          eventGroups={eventGroups}
          arbitrageOpportunities={arbitrageOpportunities}
          skipLoading={!isLoading}
          hasMoreMarkets={!!hasMoreMarkets}
          onLoadMoreMarkets={() => fetchMoreMarkets()}
          isFetchingMoreMarkets={isFetchingMoreMarkets}
          hasMoreEvents={!!hasMoreEvents}
          onLoadMoreEvents={() => fetchMoreEvents()}
          isFetchingMoreEvents={isFetchingMoreEvents}
          markets5min={markets5min}
          markets15min={markets15min}
          sourceFilter={sourceFilter}
          onSourceFilterChange={setSourceFilter}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
        />
    </div>
  )
}
