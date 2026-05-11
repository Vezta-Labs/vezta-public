"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Search, Star, Edit3, BarChart3 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn, formatPrice, formatPercent } from "@/lib/utils"
import type { WatchlistItem } from "@/lib/types/portfolio"
import { useGetWatchlist } from "@/lib/api/gen/hooks/portfolioController"
import { useWatchlist } from "@/hooks/use-watchlist"
import { resolveMarketImageUrl } from "@/lib/market-image"

type ViewMode = "price" | "edit"

export function SidebarWatchlist() {
  const [search, setSearch] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("price")
  const { data: watchlistData } = useGetWatchlist()
  const { isWatchlisted, toggleWatchlist } = useWatchlist()

  // Map API watchlist data to WatchlistItem format
  const watchlistItems: WatchlistItem[] = watchlistData?.markets?.length
    ? watchlistData.markets.map((m) => ({
        id: m.id,
        marketId: m.id,
        market: {
          id: m.id,
          slug: m.slug,
          title: m.title,
          description: '',
          category: 'politics' as const,
          imageUrl: resolveMarketImageUrl({ imageUrl: m.imageUrl, source: m.source, slug: m.slug }),
          source: m.source as 'polymarket' | 'kalshi',
          yesPrice: m.currentPrice,
          noPrice: 1 - m.currentPrice,
          change24h: m.change24h,
          volume24h: m.volume24h,
          volumeTotal: 0,
          liquidity: 0,
          openInterest: 0,
          createdAt: '',
          closesAt: '',
          resolvedAt: null,
          resolution: null,
          tags: [],
          eventGroupId: null,
          sparklineData: [],
        },
        addedAt: m.addedAt,
      }))
    : []

  const filtered = watchlistItems.filter((item) => {
    if (!search.trim()) return true
    return item.market.title.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="flex flex-col h-full">
      {/* Search + Controls */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-border">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search market"
            className="h-7 pl-7 text-[13px] bg-secondary border-none"
          />
        </div>
        {/* <div className="flex items-center gap-0.5">
          <button
            onClick={() => setViewMode("price")}
            className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium transition-colors",
              viewMode === "price"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Price
          </button>
          <button
            onClick={() => setViewMode("edit")}
            className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium transition-colors",
              viewMode === "edit"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </button>
        </div> */}
      </div>

      {/* Table Header */}
      <div className="flex items-center px-2 py-1 text-xs text-muted-foreground font-medium border-b border-border bg-[#080808]">
        <span className="flex-1">Market</span>
        <span className="w-20 text-right">Price / %&#8710;</span>
      </div>

      {/* Watchlist Items */}
      <div className="flex-1 overflow-y-auto">
        {filtered.map((item) => (
          <WatchlistRow
            key={item.id}
            item={item}
            viewMode={viewMode}
            isWatchlisted={isWatchlisted(item.id)}
            onToggleWatchlist={() => toggleWatchlist(item.id)}
          />
        ))}
        {filtered.length === 0 && (
          <div className="flex items-center justify-center py-8 text-[13px] text-muted-foreground">
            No markets found
          </div>
        )}
      </div>
    </div>
  )
}

function WatchlistRow({
  item,
  viewMode,
  isWatchlisted,
  onToggleWatchlist,
}: {
  item: WatchlistItem
  viewMode: ViewMode
  isWatchlisted: boolean
  onToggleWatchlist: () => void
}) {
  const router = useRouter()
  const market = item.market
  const positive = market.change24h >= 0

  return (
    <div
      className="flex items-center gap-2 px-2 py-2 hover:bg-secondary/50 transition-colors cursor-pointer border-b border-border/50"
      onClick={() => router.push(`/market/${market.slug}`)}
    >
      {/* Star */}
      <button
        className="shrink-0"
        onClick={(e) => {
          e.stopPropagation()
          onToggleWatchlist()
        }}
      >
        <Star
          className={cn(
            "h-4 w-4 transition-colors",
            isWatchlisted
              ? "text-yellow-500 fill-yellow-500"
              : "text-muted-foreground/40 hover:text-primary"
          )}
        />
      </button>

      {/* Market Info */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="relative shrink-0">
          {market.imageUrl ? (
            <img
              src={market.imageUrl}
              alt=""
              className="w-8 h-8 rounded-sm object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-sm bg-secondary" />
          )}
          <div className="absolute -bottom-1 -right-1">
            {market.source === "polymarket" ? (
              <div className="w-4 h-4 rounded-[3px] overflow-hidden">
                <Image
                  src="/polymarket/logos/icon-blue.svg"
                  alt="PM"
                  width={16}
                  height={16}
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="w-4 h-4 rounded-[3px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                <Image
                  src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                  alt="KL"
                  width={10}
                  height={7}
                  className="object-contain"
                />
              </div>
            )}
          </div>
        </div>
        <span className="text-[13px] font-medium leading-tight line-clamp-2 flex-1 min-w-0">
          {market.title}
        </span>
      </div>

      {/* Price / Change */}
      <div className="shrink-0 text-right w-20">
        <div className="text-[13px] font-mono font-semibold">
          {formatPrice(market.yesPrice)}
        </div>
        <div
          className={cn(
            "text-xs font-mono",
            positive ? "text-success" : "text-destructive"
          )}
        >
          {formatPercent(market.change24h)}
        </div>
      </div>
    </div>
  )
}
