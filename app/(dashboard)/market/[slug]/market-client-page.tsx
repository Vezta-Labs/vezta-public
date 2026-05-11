"use client"

import { useMemo, useState, useCallback, useEffect, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useAtomValue } from "jotai"
import { useQueryClient } from "@tanstack/react-query"
import { ExternalLink, CandlestickChart, LineChart, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Market, MarketCategory, MarketSource, OrderBook } from "@/lib/types"
import { useMarketSubscription } from "@/lib/ws/provider"
import { marketPriceAtomFamily, orderbookAtomFamily, wsStatusAtom } from "@/lib/ws/atoms"
import type { MarketDetailDto } from "@/lib/api/gen/models/MarketDetailDto"
import type { OrderBookResponseDto } from "@/lib/api/gen/models/OrderBookResponseDto"
import type { GetCombinedDetailQueryResponse } from "@/lib/api/gen/models/GetCombinedDetail"
import { useGetCombinedDetail } from "@/lib/api/gen/hooks/marketsController/useGetCombinedDetail"
import { useGetEventChart } from "@/lib/api/gen/hooks/eventsController/useGetEventChart"
import { MarketHeader } from "@/features/markets/components/market-header"
import { ProbabilityChart } from "@/features/markets/components/probability-chart"
import { CryptoPriceChart } from "@/features/markets/components/crypto-price-chart"
import { CryptoCandlestickChart } from "@/features/markets/components/crypto-candlestick-chart"
import { CountdownTimer } from "@/features/markets/components/countdown-timer"
import { TimeframeNav } from "@/features/markets/components/timeframe-nav"
import { useGetMarkets } from "@/lib/api/gen/hooks/marketsController/useGetMarkets"
import { TradingPanel } from "@/features/markets/components/trading-panel"
import { BelowChartTabs } from "@/features/markets/components/below-chart-tabs"
import { OrderBookPanel } from "@/features/markets/components/order-book-panel"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { PnlCardModalV2 } from "@/components/pnl-card/pnl-card-modal.v2"
import { PriceAlertModal } from "@/features/overlays/components/price-alert-modal"
import { MarketHeaderSkeleton } from "@/components/states/market-header-skeleton"
import { ChartSkeleton } from "@/components/states/chart-skeleton"
import { OrderBookSkeleton } from "@/components/states/order-book-skeleton"
import { TradingPanelSkeleton } from "@/components/states/trading-panel-skeleton"
import { BelowChartSkeleton } from "@/components/states/below-chart-skeleton"
import { useIsDesktop } from "@/hooks/use-media-query"
import { MobileTradeBar } from "@/features/markets/components/mobile-trade-bar"
import { TradingDrawer } from "@/features/markets/components/trading-drawer"
import { useWatchlist } from "@/hooks/use-watchlist"
import { useGetPositions } from "@/lib/api/gen/hooks/portfolioController/useGetPositions"
import { useAuth } from "@/providers/auth-provider"
import { resolveMarketImageUrl } from "@/lib/market-image"
import { api } from "@/lib/api/client"
const SHORT_DURATION_REFRESH_MS = 20_000
const BACKGROUND_REFRESH_MS = 60_000

function mapDetailToMarket(dto: MarketDetailDto): Market {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    description: dto.description,
    category: dto.category as MarketCategory,
    source: dto.source as MarketSource,
    imageUrl: resolveMarketImageUrl({ imageUrl: dto.imageUrl, source: dto.source, slug: dto.slug }),
    yesPrice: dto.currentPrice,
    noPrice: +(1 - dto.currentPrice).toFixed(4),
    volume24h: dto.volume24h,
    volumeTotal: dto.totalVolume,
    liquidity: dto.liquidity,
    openInterest: dto.openInterest,
    change24h: dto.change24h,
    createdAt: dto.startedAt ?? dto.createdAt,
    closesAt: dto.endDate,
    resolvedAt: null,
    resolution: null,
    tags: [],
    eventGroupId: (dto.eventGroupSlug as unknown as string) ?? null,
    sparklineData: (dto.sparklineData ?? []).map(Number),
    tradesToday: dto.tradesToday ?? 0,
    uniqueTraders: dto.uniqueTraders ?? 0,
    durationType: (dto as any).durationType ?? 'STANDARD',
    underlyingAsset: (dto as any).underlyingAsset ?? null,
    targetPrice: (dto as any).targetPrice ?? null,
    isTradeable: (dto as any).isTradeable ?? true,
    dflowAvailable: (dto as any).dflowAvailable ?? false,
    siblingOutcomes: (dto as any).siblingOutcomes?.map((o: any) => ({
      label: o.label,
      price: o.price,
      slug: o.slug,
    })),
  }
}

function mapOrderBook(dto: OrderBookResponseDto): OrderBook {
  return {
    bids: dto.bids.map((l) => ({ price: l.price, size: l.quantity, total: l.cumulative })),
    asks: dto.asks.map((l) => ({ price: l.price, size: l.quantity, total: l.cumulative })),
    spread: dto.spread,
    spreadPercent: dto.bids.length > 0 ? +(dto.spread / dto.bids[0].price * 100).toFixed(2) : 0,
  }
}

export default function MarketDetailPage({
  slug,
  initialData,
}: {
  slug: string
  initialData: GetCombinedDetailQueryResponse | undefined
}) {
  const router = useRouter()
  const [shareOpen, setShareOpen] = useState(false)
  const [priceAlertOpen, setPriceAlertOpen] = useState(false)
  const isDesktop = useIsDesktop()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerSide, setDrawerSide] = useState<"yes" | "no">("yes")
  const [selectedOutcome, setSelectedOutcome] = useState<"yes" | "no">("yes")
  const [chartView, setChartView] = useState<"price" | "probability" | "candlestick">("price")
  const [orderBookSelection, setOrderBookSelection] = useState<{ priceCents: number } | null>(null)
const { isWatchlisted, toggleWatchlist } = useWatchlist()
  const { isAuthenticated, user } = useAuth()

  const queryClient = useQueryClient()
  const wsStatus = useAtomValue(wsStatusAtom)

  // One-shot market-view beacon for missions tracking
  const beaconedRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!slug || !isAuthenticated) return
    if (beaconedRef.current.has(slug)) return
    beaconedRef.current.add(slug)
    api.post("/rewards/missions/market-view").catch(() => {})
  }, [slug, isAuthenticated])
  const { data: combinedData, isLoading, isError } = useGetCombinedDetail(slug, {
    query: {
      initialData: initialData ?? undefined,
      staleTime: 30_000,
      // WS is the primary live channel. Only fall back to REST polling when
      // the socket is *not* connected — otherwise we'd hammer the API for
      // data we already have. Hidden tab → very slow poll.
      refetchInterval: () => {
        if (wsStatus === "connected") return false
        if (typeof document !== "undefined" && document.visibilityState !== "visible") {
          return 60_000
        }
        return 10_000
      },
    },
  })
  const marketData = combinedData?.market
  const orderBookData = combinedData?.orderBook
  const baseMarket = useMemo<Market | null>(
    () => (marketData ? mapDetailToMarket(marketData) : null),
    [marketData]
  )

  // Live WS feeds for this market — atoms are populated by useMarketSubscription
  // below. Falls back to the REST snapshot when no tick has arrived yet.
  useMarketSubscription(baseMarket?.id)
  const livePrice = useAtomValue(marketPriceAtomFamily(baseMarket?.id ?? ""))
  const liveBook = useAtomValue(orderbookAtomFamily(baseMarket?.id ?? ""))

  // Overlay live yesPrice on the cached market so every consumer (header,
  // probability chart, trading panel, sibling chips) sees second-level updates
  // without their own subscription.
  const market = useMemo<Market | null>(() => {
    if (!baseMarket) return null
    if (livePrice && Number.isFinite(livePrice.yesPrice)) {
      const yesPrice = livePrice.yesPrice
      return {
        ...baseMarket,
        yesPrice,
        noPrice: +(1 - yesPrice).toFixed(4),
      }
    }
    return baseMarket
  }, [baseMarket, livePrice])

  // On reconnect (or tab return after an offline gap), re-snapshot REST data
  // once so we close any diff/snapshot drift, then resume listening on WS.
  useEffect(() => {
    if (wsStatus !== "connected" || !baseMarket?.id) return
    queryClient.invalidateQueries({ queryKey: ["market-activity", baseMarket.id] })
    // Touch the combined-detail query so the next render uses fresh data.
    queryClient.invalidateQueries({ queryKey: [{ url: `/api/v1/markets/${slug}/detail` }] })
  }, [wsStatus, baseMarket?.id, slug, queryClient])

  useEffect(() => {
    if (typeof document === "undefined") return
    const onVis = () => {
      if (document.visibilityState !== "visible" || !baseMarket?.id) return
      queryClient.invalidateQueries({ queryKey: ["market-activity", baseMarket.id] })
      queryClient.invalidateQueries({ queryKey: [{ url: `/api/v1/markets/${slug}/detail` }] })
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [baseMarket?.id, slug, queryClient])

  const isShortDuration = market?.durationType === "SHORT_5M" || market?.durationType === "SHORT_15M"
  const cryptoSymbol = market?.underlyingAsset ? `${market.underlyingAsset}USDT` : undefined

  // Fetch sibling markets for timeframe navigation (same token + duration type + source)
  const { data: siblingData } = useGetMarkets(
    { durationType: market?.durationType as any, source: market?.source as any, limit: 100 },
    {
      query: {
        enabled: isShortDuration,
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
  const siblingMarkets = useMemo<Market[]>(() => {
    if (!siblingData?.markets || !market?.underlyingAsset) return []
    return siblingData.markets
      .filter((m: any) => ((m as any).underlyingAsset ?? null) === market.underlyingAsset)
      .map((dto: any): Market => ({
        id: dto.id,
        slug: dto.slug,
        title: dto.title,
        description: "",
        category: dto.category as any,
        source: dto.source as any,
        imageUrl: resolveMarketImageUrl({ imageUrl: dto.imageUrl, source: dto.source, slug: dto.slug }),
        yesPrice: dto.currentPrice,
        noPrice: +(1 - dto.currentPrice).toFixed(4),
        volume24h: dto.volume24h ?? 0,
        volumeTotal: 0,
        liquidity: dto.liquidity ?? 0,
        openInterest: 0,
        change24h: dto.change24h ?? 0,
        createdAt: dto.startedAt ?? dto.createdAt ?? "",
        closesAt: dto.endDate ?? "",
        resolvedAt: null,
        resolution: null,
        tags: [],
        eventGroupId: null,
        sparklineData: [],
        durationType: (dto as any).durationType ?? "STANDARD",
        underlyingAsset: (dto as any).underlyingAsset ?? null,
        targetPrice: dto.targetPrice != null ? Number(dto.targetPrice) : null,
      }))
      .sort((a, b) => new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime())
  }, [siblingData, market?.underlyingAsset])

  const liveMarket = useMemo(() => {
    if (!isShortDuration) return null
    const now = Date.now()
    return siblingMarkets.find(m => new Date(m.closesAt).getTime() > now) ?? null
  }, [siblingMarkets, isShortDuration])

  const showGoToLive = !!liveMarket && liveMarket.slug !== market?.slug

  // Fetch user's positions to show real data in share card
  const { data: positionsData } = useGetPositions({
    query: { enabled: isAuthenticated },
  })
  const userPosition = useMemo(
    () => positionsData?.positions?.find((p) => p.marketId === market?.id) ?? null,
    [positionsData, market?.id]
  )

  // Fetch event chart when market belongs to an event group
  const eventGroupSlug = marketData?.eventGroupSlug as string | undefined
  const { data: eventChartData } = useGetEventChart(eventGroupSlug ?? "", {
    query: { enabled: !!eventGroupSlug },
  })

  const yesOrderBook = useMemo<OrderBook>(() => {
    // Prefer the live WS book once any tick has arrived; the REST snapshot only
    // seeds the first paint.
    if (liveBook) {
      return {
        bids: liveBook.bids.map((l) => ({ price: l.price, size: l.size, total: l.total })),
        asks: liveBook.asks.map((l) => ({ price: l.price, size: l.size, total: l.total })),
        spread: liveBook.spread,
        spreadPercent: liveBook.spreadPercent,
      }
    }
    return orderBookData
      ? mapOrderBook(orderBookData)
      : { bids: [], asks: [], spread: 0, spreadPercent: 0 }
  }, [liveBook, orderBookData])

  // For NO outcome: YES bids become NO asks (at inverted prices), YES asks become NO bids
  const noOrderBook = useMemo<OrderBook>(() => {
    if (!yesOrderBook.bids.length && !yesOrderBook.asks.length) return yesOrderBook
    return {
      bids: yesOrderBook.asks.map((l) => ({ price: +(1 - l.price).toFixed(4), size: l.size, total: l.total })),
      asks: yesOrderBook.bids.map((l) => ({ price: +(1 - l.price).toFixed(4), size: l.size, total: l.total })),
      spread: yesOrderBook.spread,
      spreadPercent: yesOrderBook.spreadPercent,
    }
  }, [yesOrderBook])

  const orderBook = selectedOutcome === "yes" ? yesOrderBook : noOrderBook

  const handleOrderBookPriceClick = useCallback((priceCents: number) => {
    setOrderBookSelection({ priceCents })
  }, [])

  const handleMobileTrade = useCallback((side: "yes" | "no") => {
    setDrawerSide(side)
    setSelectedOutcome(side)
    setDrawerOpen(true)
  }, [])

  if (isLoading) {
    return (
      <div className="h-full w-full min-w-0 flex flex-col overflow-hidden">
        <MarketHeaderSkeleton />
        <div className="flex-1 flex gap-0 min-h-0 overflow-hidden">
          {/* Center: Chart + OrderBook (top) and BelowChartTabs (bottom) */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex h-[55%] min-h-0">
              <div className="flex-1 min-w-0">
                <ChartSkeleton />
              </div>
              <div className="w-[22%] min-w-50 shrink-0">
                <OrderBookSkeleton />
              </div>
            </div>
            <div className="border-t border-border h-[45%] min-h-0">
              <BelowChartSkeleton />
            </div>
          </div>
          {/* TradingPanel skeleton */}
          <div className="w-[22%] min-w-70 shrink-0">
            <TradingPanelSkeleton />
          </div>
        </div>
      </div>
    )
  }

  if (isError || !market) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-6">
          <h2 className="text-xl font-display text-foreground">Market Not Found</h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            This market may not be available on Vezta yet. You can view it on the original platform.
          </p>

          <div className="flex items-center justify-center gap-3">
            <a
              href="https://polymarket.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-secondary hover:bg-secondary/80 text-sm text-foreground transition-colors"
            >
              <Image src="/polymarket/logos/icon-white.svg" alt="Polymarket" width={16} height={16} />
              <span>Polymarket</span>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </a>
            <a
              href="https://kalshi.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-secondary hover:bg-secondary/80 text-sm text-foreground transition-colors"
            >
              <Image src="/kalshi/Kalshi_idXAaM9M7o_4.svg" alt="Kalshi" width={16} height={16} />
              <span>Kalshi</span>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </a>
          </div>

          <Link href="/terminal" className="text-primary hover:underline text-sm block">
            Browse all markets
          </Link>
        </div>
      </div>
    )
  }

  const isStarred = isWatchlisted(market.id)

  return (
    <div className="h-full w-full min-w-0 flex flex-col overflow-hidden">
      {/* Market Header */}
      <MarketHeader
        market={market}
        isStarred={isStarred}
        onShareClick={() => setShareOpen(true)}
        onStarClick={() => {
          toggleWatchlist(market.id)
        }}
        onAlertClick={() => setPriceAlertOpen(true)}
        eventGroupSlug={eventGroupSlug}
      />

      {/* Sibling outcome chips for multi-outcome Kalshi events */}
      {market.siblingOutcomes && market.siblingOutcomes.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-background/50">
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
            {/* Current market chip (highlighted) */}
            <span
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                "bg-primary/20 text-primary border border-primary/40",
              )}
            >
              <span>{market.title.includes(' — ') ? market.title.split(' — ').slice(1).join(' — ') : market.title}</span>
              <span className="font-mono tabular-nums">{Math.round(market.yesPrice * 100)}c</span>
            </span>
            {market.siblingOutcomes.map((outcome) => (
              <Link
                key={outcome.slug}
                href={`/market/${outcome.slug}`}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                  "bg-secondary/40 text-muted-foreground border border-border hover:bg-secondary hover:text-foreground",
                )}
              >
                <span>{outcome.label}</span>
                <span className="font-mono tabular-nums">{Math.round(outcome.price * 100)}c</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
        {isDesktop ? (
          <ResizablePanelGroup orientation="horizontal" className="w-full" style={{ overflow: 'visible' }}>
            {/* Center Panel (Chart with Order Book + BelowChartTabs) */}
            <ResizablePanel defaultSize="78%" minSize="50%" className="overflow-hidden">
              <ResizablePanelGroup orientation="vertical" className="w-full">
                <ResizablePanel defaultSize="55%" minSize="20%" className="overflow-hidden">
                  <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
                    {/* Chart */}
                    <ResizablePanel defaultSize="78%" minSize="40%" className="overflow-hidden">
                      <div className="h-full w-full min-w-0 flex flex-col">
                        {isShortDuration && cryptoSymbol && (
                          <div className="h-9 px-2 border-b border-border bg-background/90 backdrop-blur-sm flex items-center justify-between gap-2">
                            <TimeframeNav
                              siblingMarkets={siblingMarkets}
                              currentSlug={market.slug}
                              durationType={market.durationType}
                              underlyingAsset={market.underlyingAsset}
                            />
                            {showGoToLive && (
                              <button
                                onClick={() => router.push(`/market/${liveMarket!.slug}`)}
                                className="shrink-0 flex items-center gap-1.5 px-2.5 h-7 rounded text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                              >
                                <span className="relative flex h-1.5 w-1.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-destructive" />
                                </span>
                                Go to live
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            )}
                            <div className="flex items-center rounded-md border border-border bg-background/90 overflow-hidden">
                              <button
                                onClick={() => setChartView("probability")}
                                className={cn(
                                  "px-2.5 h-7 text-xs font-bold transition-colors",
                                  chartView === "probability"
                                    ? "bg-primary text-background"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                %
                              </button>
                              <button
                                onClick={() => setChartView("candlestick")}
                                className={cn(
                                  "px-2 h-7 transition-colors",
                                  chartView === "candlestick"
                                    ? "bg-primary text-background"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                <CandlestickChart className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setChartView("price")}
                                className={cn(
                                  "px-2 h-7 transition-colors",
                                  chartView === "price"
                                    ? "bg-primary text-background"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                <LineChart className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex-1 min-h-0 relative">
                          {/* Show crypto price chart, candlestick chart, or probability chart */}
                          {isShortDuration && cryptoSymbol && chartView === "price" ? (
                            <CryptoPriceChart symbol={cryptoSymbol} targetPrice={market.targetPrice ?? null} closesAt={market.closesAt} />
                          ) : isShortDuration && cryptoSymbol && chartView === "candlestick" ? (
                            <CryptoCandlestickChart symbol={cryptoSymbol as "BTCUSDT"} durationType={market.durationType as "SHORT_5M" | "SHORT_15M"} />
                          ) : (
                            <ProbabilityChart baseProb={market.yesPrice} volatility={0.03} marketId={market.id} eventChartData={eventChartData ?? undefined} orderBook={orderBook ? { bids: orderBook.bids, asks: orderBook.asks } : undefined} selectedOutcome={selectedOutcome} limitPriceCents={orderBookSelection?.priceCents ?? null} isShortDuration={isShortDuration} />
                          )}
                        </div>
                      </div>
                    </ResizablePanel>

                    <ResizableHandle className="hover:after:bg-primary/50 transition-colors" />

                    {/* Order Book Panel — switches between UP and DOWN based on selectedOutcome */}
                    <ResizablePanel defaultSize="22%" minSize="12%" maxSize="40%" className="overflow-hidden">
                      <OrderBookPanel orderBook={orderBook} marketId={market?.id} selectedOutcome={selectedOutcome} onPriceClick={handleOrderBookPriceClick} isShortDuration={isShortDuration} />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </ResizablePanel>

                <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />

                <ResizablePanel defaultSize="45%" minSize="20%" className="overflow-hidden">
                  <div className="h-full w-full min-w-0 overflow-hidden">
                    <BelowChartTabs
                      market={market}
                      orderBook={orderBook}
                    />
                  </div>
                </ResizablePanel>
              </ResizablePanelGroup>
            </ResizablePanel>

            <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />

            {/* TradingPanel */}
            <ResizablePanel defaultSize="22%" minSize="18%" maxSize="40%" className="bg-background" style={{ overflow: 'visible' }}>
              <div className="h-full w-full min-w-0">
                <TradingPanel
                  market={market}
                  defaultSide={selectedOutcome}
                  onSideChange={setSelectedOutcome}
                  orderBookSelection={orderBookSelection}
                  orderBook={orderBook}
                />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          /* Mobile stacked layout */
          <div className="flex flex-col h-full overflow-auto">
            {/* Chart with toggle for short-duration markets */}
            <div className="w-full h-75 sm:h-87.5 shrink-0 flex flex-col">
              {isShortDuration && cryptoSymbol && (
                <div className="h-9 px-2 border-b border-border bg-background/90 backdrop-blur-sm flex items-center justify-between gap-2">
                  <TimeframeNav
                    siblingMarkets={siblingMarkets}
                    currentSlug={market.slug}
                    durationType={market.durationType}
                    underlyingAsset={market.underlyingAsset}
                  />
                  {showGoToLive && (
                    <button
                      onClick={() => router.push(`/market/${liveMarket!.slug}`)}
                      className="shrink-0 flex items-center gap-1.5 px-2.5 h-7 rounded text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-destructive" />
                      </span>
                      Go to live
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  )}
                  <div className="flex items-center rounded-md border border-border bg-background/90 overflow-hidden">
                    <button
                      onClick={() => setChartView("probability")}
                      className={cn(
                        "px-2.5 h-7 text-xs font-bold transition-colors",
                        chartView === "probability"
                          ? "bg-primary text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      %
                    </button>
                    <button
                      onClick={() => setChartView("candlestick")}
                      className={cn(
                        "px-2 h-7 transition-colors",
                        chartView === "candlestick"
                          ? "bg-primary text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <CandlestickChart className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setChartView("price")}
                      className={cn(
                        "px-2 h-7 transition-colors",
                        chartView === "price"
                          ? "bg-primary text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <LineChart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 relative">
                {isShortDuration && cryptoSymbol && chartView === "price" ? (
                  <CryptoPriceChart symbol={cryptoSymbol} targetPrice={market.targetPrice ?? null} closesAt={market.closesAt} />
                ) : isShortDuration && cryptoSymbol && chartView === "candlestick" ? (
                  <CryptoCandlestickChart symbol={cryptoSymbol as "BTCUSDT"} durationType={market.durationType as "SHORT_5M" | "SHORT_15M"} />
                ) : (
                  <ProbabilityChart baseProb={market.yesPrice} volatility={0.03} marketId={market.id} eventChartData={eventChartData ?? undefined} orderBook={orderBook ? { bids: orderBook.bids, asks: orderBook.asks } : undefined} selectedOutcome={selectedOutcome} isShortDuration={isShortDuration} />
                )}
              </div>
            </div>

            {/* Below chart tabs */}
            <div className="flex-1 min-h-75">
              <BelowChartTabs
                market={market}
                orderBook={orderBook}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile trade bar + drawer */}
      {!isDesktop && (
        <>
          <MobileTradeBar market={market} onTradeClick={handleMobileTrade} />
          <TradingDrawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            market={market}
            onTradeSubmit={() => {
              setDrawerOpen(false)
            }}
            defaultSide={drawerSide}
          />
        </>
      )}

      {shareOpen && (
        <PnlCardModalV2
          open={shareOpen}
          onOpenChange={setShareOpen}
          initial={{
            type: "MARKET",
            marketId: market.id,
            defaultNickname: user?.displayName?.trim() || undefined,
          }}
        />
      )}
      <PriceAlertModal open={priceAlertOpen} onOpenChange={setPriceAlertOpen} />
    </div>
  )
}
