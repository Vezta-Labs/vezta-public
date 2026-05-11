"use client"

import { useState, useRef, useEffect, useMemo, useCallback } from "react"
import { useQuery, useInfiniteQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import { Copy, ExternalLink, Loader2, Search } from "lucide-react"
import { formatPrice, formatUsd, timeAgo, shortenAddress, cn, getExplorerTxUrl, formatSide } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { getMarketActivity } from "@/lib/api/gen/client/getMarketActivity"
import type { GetMarketActivityQueryParamsTypeEnumKey } from "@/lib/api/gen/models/GetMarketActivity"
import type { ActivityStatsDto } from "@/lib/api/gen/models/ActivityStatsDto"
import type { ExchangeTradeDto } from "@/lib/api/gen/models/ExchangeTradeDto"
import type { MarketSource } from "@/lib/types"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import { Input } from "@/components/ui/input"
import { marketTradesAtomFamily, type MarketTrade } from "@/lib/ws/atoms"

type FilterTab = "all" | "buy" | "sell" | "large"

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "buy", label: "Buys" },
  { value: "sell", label: "Sells" },
  { value: "large", label: "Large" },
]

/** Normalize a WebSocket MarketTrade into an ExchangeTradeDto-compatible shape. */
function wsTradeToDto(t: MarketTrade, idx: number): ExchangeTradeDto {
  const key = (t.txHash as string) ?? `${t.timestamp}:${t.price}:${t.size ?? "x"}:${idx}`
  return {
    id: key,
    type: (t.side as "buy" | "sell") ?? "buy",
    side: (t.outcome as "yes" | "no") ?? "yes",
    price: t.price,
    size: t.size ?? 0,
    amount: t.amount ?? 0,
    trader: "",
    traderDisplayName: undefined,
    traderAvatar: undefined,
    txHash: (t.txHash ?? null) as unknown as object | null,
    timestamp: new Date(t.timestamp).toISOString(),
    source: (t.source as "polymarket" | "kalshi") ?? "polymarket",
  }
}

function tradeKey(trade: ExchangeTradeDto): string {
  const tx = trade.txHash ? String(trade.txHash) : ""
  return tx ? `tx:${tx}` : `id:${trade.id}`
}

function mergeTrades(
  wsTrades: ExchangeTradeDto[],
  seedTrades: ExchangeTradeDto[],
): ExchangeTradeDto[] {
  const merged: ExchangeTradeDto[] = []
  const byKey = new Map<string, ExchangeTradeDto>()

  for (const trade of wsTrades) {
    const key = tradeKey(trade)
    byKey.set(key, trade)
    merged.push(trade)
  }

  for (const trade of seedTrades) {
    const key = tradeKey(trade)
    const existing = byKey.get(key)
    if (existing) {
      if (!existing.trader && trade.trader) existing.trader = trade.trader
      if (!existing.traderDisplayName && trade.traderDisplayName) {
        existing.traderDisplayName = trade.traderDisplayName
      }
      if (!existing.traderAvatar && trade.traderAvatar) {
        existing.traderAvatar = trade.traderAvatar
      }
      if (!existing.txHash && trade.txHash) existing.txHash = trade.txHash
      if (!existing.source && trade.source) existing.source = trade.source
      continue
    }

    byKey.set(key, trade)
    merged.push(trade)
  }

  return merged
}

const typeColors: Record<string, string> = {
  buy: "text-success",
  sell: "text-destructive",
}

function TraderAvatar({ src, alt }: { src?: string; alt: string }) {
  const [errored, setErrored] = useState(false)

  if (errored || !src) {
    return (
      <div className="h-5 w-5 rounded-full bg-gradient-to-b from-primary/30 to-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary shrink-0">
        {alt?.charAt(0)?.toUpperCase() || "?"}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className="h-5 w-5 rounded-full object-cover shrink-0"
      onError={() => setErrored(true)}
    />
  )
}

function TimeAgo({ timestamp }: { timestamp: string }) {
  const [, setTick] = useState(0)

  useEffect(() => {
    const time = new Date(timestamp).getTime()
    if (Number.isNaN(time)) return
    if (Math.floor((Date.now() - time) / 1000) >= 60) return

    const interval = setInterval(() => {
      setTick((t) => t + 1)
      if (Math.floor((Date.now() - time) / 1000) >= 60) {
        clearInterval(interval)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [timestamp])

  return <>{timeAgo(timestamp)}</>
}

const PAGE_SIZE = 50

/**
 * Live trade tape — fed by `market:trades:<id>` WS broadcasts. Renders the
 * most recent ~25 trades. The infinite-query REST history below this strip
 * remains the source of truth across page reloads; this is just the live tail.
 *
 * Each new row gets a one-shot `animate-row-new` flash so the user can see
 * fills land in real time, Hyperliquid-style.
 */
function formatTradeTime(
  exchangeTimestamp: string | number | null | undefined,
  fallbackTimestamp: string | number,
): string {
  let d: Date
  if (exchangeTimestamp != null && exchangeTimestamp !== "") {
    d = new Date(
      typeof exchangeTimestamp === "string"
        ? exchangeTimestamp
        : exchangeTimestamp * 1000,
    )
  } else {
    d = new Date(fallbackTimestamp)
  }
  return Number.isFinite(d.getTime()) ? d.toISOString() : "—"
}

function LiveTradesStrip({
  marketId,
  isShortDuration,
  restTrades,
}: {
  marketId: string
  isShortDuration: boolean
  /** REST trades to fall back on when the WS feed is empty (e.g. Kalshi). */
  restTrades?: ExchangeTradeDto[]
}) {
  const wsTrades = useAtomValue(marketTradesAtomFamily(marketId))
  // Prefer WS data; fall back to REST when WS hasn't delivered anything.
  const source = wsTrades.length > 0 ? wsTrades : restTrades ?? []
  const recent = useMemo(() => source.slice(0, 25), [source])
  // Track which rows we've already seen so re-renders don't re-flash old ones.
  const seenKeysRef = useRef<Set<string>>(new Set())
  const newKeysRef = useRef<Set<string>>(new Set())
  const listRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to top when new trades arrive (newest-first ordering).
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0
    }
  }, [wsTrades.length])

  // Mark the keys that are new this render so the row JSX can opt into the
  // animation. Old keys are forgotten next tick to keep the set bounded.
  newKeysRef.current = new Set()
  for (const t of recent) {
    const key = (t.txHash as string) ?? `${t.timestamp}:${t.price}:${t.size ?? "x"}`
    if (!seenKeysRef.current.has(key)) {
      newKeysRef.current.add(key)
      seenKeysRef.current.add(key)
    }
  }
  // Bound the seen set to the visible window + a small buffer.
  if (seenKeysRef.current.size > 200) {
    const keep = new Set(
      recent.slice(0, 100).map((t) => (t.txHash as string) ?? `${t.timestamp}:${t.price}:${t.size ?? "x"}`),
    )
    seenKeysRef.current = keep
  }

  if (recent.length === 0) {
    return (
      <div className="px-3 py-2 border-b border-border/50 text-[11px] text-muted-foreground">
        {wsTrades.length === 0 && (restTrades?.length ?? 0) === 0
          ? 'Waiting for live trades…'
          : 'No trades yet'}
      </div>
    )
  }

  return (
    <div className="border-b border-border/50">
      <div className="px-3 py-1.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
        </span>
        Live Trades
      </div>
      {/* header */}
      <div className="grid grid-cols-[2fr_2fr_2fr_3fr_3fr_3fr_4fr] gap-1 px-3 py-1 text-[10px] font-medium text-muted-foreground border-b border-border/30">
        <span>Type</span>
        <span>Side</span>
        <span>Price</span>
        <span className="text-right">Shares</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Time</span>
        <span className="text-right">Tx</span>
      </div>
      <div ref={listRef} className="max-h-32 overflow-y-auto">
        {recent.map((t) => {
          const key = (t.txHash as string) ?? `${t.timestamp}:${t.price}:${t.size ?? "x"}`
          const isNew = newKeysRef.current.has(key)
          const txUrl =
            t.txHash && t.source === "polymarket"
              ? getExplorerTxUrl("polygon", t.txHash as string)
              : null
          const displayTime = formatTradeTime(
            (t as { exchangeTimestamp?: string | number | null }).exchangeTimestamp,
            t.timestamp,
          )
          return (
            <div
              key={key}
              className={cn(
                "grid grid-cols-[2fr_2fr_2fr_3fr_3fr_3fr_4fr] gap-1 px-3 py-[3px] text-[11px] font-mono items-center",
                isNew && "animate-row-new",
              )}
            >
              <span
                className={cn(
                  t.side === "buy" && "text-success",
                  t.side === "sell" && "text-destructive",
                  t.side === null && "text-muted-foreground",
                )}
              >
                {t.side ? t.side.toUpperCase() : "—"}
              </span>
              <span
                className={cn(
                  (t as { outcome?: string | null }).outcome === "yes" && "text-success",
                  (t as { outcome?: string | null }).outcome === "no" && "text-destructive",
                  (t as { outcome?: string | null }).outcome === null && "text-muted-foreground",
                )}
              >
                {(t as { outcome?: string | null }).outcome ? formatSide((t as { outcome?: string | null }).outcome!, isShortDuration) : "—"}
              </span>
              <span className="text-foreground">
                {(t.price * 100).toFixed(1)}¢
              </span>
              <span className="text-right text-foreground/80">
                {t.size === null ? "—" : t.size.toFixed(2)}
              </span>
              <span className="text-right text-foreground/80">
                {t.amount == null ? "—" : formatUsd(t.amount)}
              </span>
              <span className="text-right text-muted-foreground">
                {timeAgo(displayTime)}
              </span>
              <span className="text-right text-muted-foreground flex items-center justify-end gap-0.5">
                {t.txHash ? (
                  <>
                    <span className="truncate max-w-[60px]">
                      {shortenAddress(t.txHash as string)}
                    </span>
                    <button
                      type="button"
                      className="hover:text-foreground shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigator.clipboard.writeText(t.txHash as string)
                        toast.info("Tx hash copied")
                      }}
                    >
                      <Copy className="h-2.5 w-2.5" />
                    </button>
                    {txUrl && (
                      <a
                        href={txUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-foreground shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function StatsBar({ stats }: { stats?: ActivityStatsDto }) {
  if (!stats) return null

  return (
    <div className="flex items-center gap-6 px-3 py-2 border-b border-border/50 text-xs">
      <div>
        <span className="text-muted-foreground">Volume: </span>
        <span className="font-semibold text-foreground">{formatUsd(stats.volume)}</span>
      </div>
      <div>
        <span className="text-muted-foreground">Trades: </span>
        <span className="font-semibold text-foreground">{stats.tradeCount.toLocaleString()}</span>
      </div>
      <div>
        <span className="text-muted-foreground">Avg: </span>
        <span className="font-semibold text-foreground">{formatUsd(stats.avgSize)}</span>
      </div>
      <div>
        <span className="text-muted-foreground">Traders: </span>
        <span className="font-semibold text-foreground">{stats.uniqueTraders.toLocaleString()}</span>
      </div>
    </div>
  )
}

export function ActivityTab({
  marketId,
  marketSource,
  isShortDuration = false,
}: {
  marketId: string
  marketSource?: MarketSource
  isShortDuration?: boolean
}) {
  const isKalshi = marketSource === "kalshi"
  const [selectedTraderAddress, setSelectedTraderAddress] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all")
  const [search, setSearch] = useState("")
  const observerRef = useRef<HTMLDivElement>(null)

  // Animation tracking for WS-fed trade rows (short-duration only)
  const seenKeysRef = useRef<Set<string>>(new Set())
  const initializedRef = useRef(false)

  // WebSocket trades for short-duration markets
  const wsTrades = useAtomValue(marketTradesAtomFamily(marketId))

  // Seed historical trades once on mount so the table isn't empty before WS delivers
  const { data: seedData, isLoading: isSeedLoading } = useQuery({
    queryKey: ["market-activity-seed", marketId],
    queryFn: () => getMarketActivity(marketId, { limit: 50, offset: 0 }),
    enabled: isShortDuration,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const filterType: GetMarketActivityQueryParamsTypeEnumKey | undefined =
    activeFilter === "all" ? undefined : activeFilter

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["market-activity", marketId, activeFilter],
    queryFn: ({ pageParam }) =>
      getMarketActivity(marketId, {
        limit: PAGE_SIZE,
        offset: pageParam,
        type: filterType,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const totalLoaded = allPages.reduce((sum, p) => sum + p.trades.length, 0)
      return totalLoaded < lastPage.total ? totalLoaded : undefined
    },
    enabled: !isShortDuration,
  })

  const allTrades = useMemo((): ExchangeTradeDto[] => {
    if (isShortDuration) {
      const seedTrades = (seedData?.trades ?? []) as ExchangeTradeDto[]
      const wsNormalized = wsTrades.map((t, i) => wsTradeToDto(t, i))
      return mergeTrades(wsNormalized, seedTrades)
    }
    return data?.pages.flatMap((p) => p.trades) ?? []
  }, [isShortDuration, wsTrades, seedData, data])

  const stats = useMemo(() => {
    if (isShortDuration) {
      if (allTrades.length === 0) return undefined
      const volume = allTrades.reduce((sum, t) => sum + (t.amount ?? 0), 0)
      return {
        volume,
        tradeCount: allTrades.length,
        avgSize: volume / allTrades.length,
        uniqueTraders: 0,
      } as ActivityStatsDto
    }
    return data?.pages[0]?.stats
  }, [isShortDuration, allTrades, data])

  const displayedTrades = useMemo(() => {
    let filtered = allTrades
    if (activeFilter === "buy") filtered = allTrades.filter((t) => t.type === "buy")
    else if (activeFilter === "sell") filtered = allTrades.filter((t) => t.type === "sell")
    else if (activeFilter === "large") filtered = allTrades.filter((t) => (t.amount ?? 0) >= 1000)

    if (!search) return filtered
    const q = search.toLowerCase()
    return filtered.filter(
      (t) =>
        t.trader.toLowerCase().includes(q) ||
        t.traderDisplayName?.toLowerCase().includes(q),
    )
  }, [allTrades, search, activeFilter])

  // Compute which rows are new this render (short-duration animation tracking)
  const newTradeKeys = useMemo(() => {
    if (!isShortDuration) return new Set<string>()
    const fresh = new Set<string>()
    for (const t of displayedTrades) {
      if (!initializedRef.current) {
        seenKeysRef.current.add(t.id)
      } else if (!seenKeysRef.current.has(t.id)) {
        fresh.add(t.id)
        seenKeysRef.current.add(t.id)
      }
    }
    initializedRef.current = true
    // Bound the seen set to prevent unbounded growth
    if (seenKeysRef.current.size > 400) {
      seenKeysRef.current = new Set(displayedTrades.slice(0, 200).map((t) => t.id))
    }
    return fresh
  }, [isShortDuration, displayedTrades])

  const handleFetchNext = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  useEffect(() => {
    const el = observerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          handleFetchNext()
        }
      },
      { threshold: 0.1 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [handleFetchNext])

  const isLoadingWs = isShortDuration && isSeedLoading && wsTrades.length === 0
  if (isLoading || isLoadingWs) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (allTrades.length === 0 && activeFilter === "all") {
    return (
      <>
        {/* {!isShortDuration && <LiveTradesStrip marketId={marketId} isShortDuration={isShortDuration} />}
        <div className="flex flex-col items-center justify-center flex-1 gap-3 text-muted-foreground">
          <div className="text-sm">No trade activity</div>
          <div className="text-xs">Recent exchange trades will appear here</div>
        </div> */}
      </>
    )
  }

  return (
    <>
      {!isShortDuration && <LiveTradesStrip marketId={marketId} isShortDuration={isShortDuration} restTrades={allTrades.slice(0, 25)} />}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/50">
        <div className="flex items-center gap-0.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveFilter(tab.value)}
              className={cn(
                "px-2.5 py-1 rounded text-xs transition-colors font-medium",
                activeFilter === tab.value
                  ? "bg-primary text-black"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {isShortDuration && wsTrades.length > 0 && (
          <span className="flex items-center gap-1.5 text-[10px] font-medium text-primary">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
            </span>
            LIVE
          </span>
        )}
        {stats && (
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-muted-foreground">Volume: </span>
              <span className="font-semibold text-foreground">{formatUsd(stats.volume)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Trades: </span>
              <span className="font-semibold text-foreground">{stats.tradeCount.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Avg: </span>
              <span className="font-semibold text-foreground">{formatUsd(stats.avgSize)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Traders: </span>
              <span className="font-semibold text-foreground">{stats.uniqueTraders.toLocaleString()}</span>
            </div>
          </div>
        )}
        {!isKalshi && !isShortDuration && (
          <div className="relative ml-auto w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search trader..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-7 rounded bg-secondary border border-border text-xs"
            />
          </div>
        )}
      </div>

      <div className="overflow-auto h-full">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 bg-background z-10">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Time</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Type</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Side</th>
              <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">Shares</th>
              <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">Price</th>
              <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">Amount</th>
              {!isKalshi && !isShortDuration && (
                <>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">Tx Hash</th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">Trader</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {displayedTrades.map((trade) => {
              const isNew = isShortDuration && newTradeKeys.has(trade.id)
              return (
              <tr
                key={trade.id}
                className={cn(
                  "border-b border-border/50 hover:bg-secondary/50 transition-colors",
                  isNew && "animate-row-new",
                )}
              >
                <td className="px-3 py-2 font-[family-name:var(--font-mono)] text-muted-foreground">
                  <TimeAgo timestamp={trade.timestamp} />
                </td>
                <td className={cn("px-3 py-2 font-medium capitalize", typeColors[trade.type])}>
                  {trade.type}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      "uppercase font-semibold",
                      trade.side === "yes" ? "text-success" : "text-destructive"
                    )}
                  >
                    {formatSide(trade.side, isShortDuration)}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {trade.size.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatPrice(trade.price)}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatUsd(trade.amount)}
                </td>
                {!isKalshi && !isShortDuration && (
                  <>
                    <td className="px-3 py-2 text-right">
                      {trade.txHash ? (
                        <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-muted-foreground">
                          {shortenAddress(String(trade.txHash))}
                          <button
                            className="hover:text-primary transition-colors"
                            onClick={() => {
                              navigator.clipboard.writeText(String(trade.txHash))
                              toast.success("Transaction hash copied")
                            }}
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <a
                            href={getExplorerTxUrl(trade.source === 'polymarket' ? 'polygon' : 'solana', String(trade.txHash))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary transition-colors"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </span>
                      ) : (
                        <span className="text-muted-foreground/50">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {trade.trader ? (
                        <button
                          className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                          onClick={() => setSelectedTraderAddress(trade.trader)}
                        >
                          <TraderAvatar
                            src={trade.traderAvatar}
                            alt={trade.traderDisplayName || shortenAddress(trade.trader)}
                          />
                          <span className="max-w-[80px] truncate text-xs">
                            {(trade.traderDisplayName || shortenAddress(trade.trader))}
                          </span>
                        </button>
                      ) : (
                        <span className="text-muted-foreground text-xs">{trade.traderDisplayName || "—"}</span>
                      )}
                    </td>
                  </>
                )}
              </tr>
            )})}
          </tbody>
        </table>
        {!isShortDuration && (
          <div ref={observerRef} className="h-10 flex items-center justify-center">
            {isFetchingNextPage && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            {!hasNextPage && displayedTrades.length > 0 && (
              <span className="text-xs text-muted-foreground">No more trades</span>
            )}
          </div>
        )}
      </div>
      {displayedTrades.length === 0 && allTrades.length === 0 && activeFilter !== "all" && (
        <div className="flex items-center justify-center py-8 text-muted-foreground text-xs">
          No trades match the current filter
        </div>
      )}
      <TraderProfileModal
        open={!!selectedTraderAddress}
        onOpenChange={(open) => !open && setSelectedTraderAddress(null)}
        address={selectedTraderAddress ?? undefined}
      />
    </>
  )
}
