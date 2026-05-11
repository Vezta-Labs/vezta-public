"use client"

import { useEffect, useRef } from "react"
import {
  ChartBar,
  ChevronDown,
  ChevronRight,
  X,
  Plus,
  Mic,
  Flag,
  Monitor,
  ChartLine,
  House,
  Camera,
  Star,
  Hand,
  SlidersHorizontal,
  Search,
  Calendar,
  Loader2,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { cn, formatUsd, extractOutcomeDiff } from "@/lib/utils"
import { resolveMarketImageUrl } from "@/lib/market-image"
import { useInfiniteEvents } from "@/features/markets/hooks/use-infinite-events"
import { Skeleton } from "@/components/ui/skeleton"
import type { EventItemDto, EventOutcomeDto } from "@/lib/api/gen"

const TOOLBAR_ICONS = [Mic, Flag, Monitor, ChartLine, House, Camera, Star, Hand] as const

const SOURCE_COLORS: Record<string, string> = {
  polymarket: "#6366F1",
  kalshi: "#22C55E",
}

interface MarketOutcome {
  label: string
  probability: number
  pct: string
  marketSlug: string
  isBinary: boolean
}

interface MarketItem {
  id: string
  slug: string
  thumbnail: string
  title: string
  marketsCount: number
  source: string
  sourceColor: string
  isBinary: boolean
  outcomes: MarketOutcome[]
  volume: string
  liquidity: string
  closesAt: string
}

function mapEventToMarketItem(event: EventItemDto): MarketItem {
  const isBinary = event.outcomes.length <= 2

  return {
    id: event.id,
    slug: event.slug,
    thumbnail: resolveMarketImageUrl({ imageUrl: event.imageUrl, source: event.source, slug: event.slug }),
    title: event.title,
    marketsCount: event.marketsCount,
    source: event.source.charAt(0).toUpperCase() + event.source.slice(1),
    sourceColor: SOURCE_COLORS[event.source.toLowerCase()] ?? "#6366F1",
    isBinary,
    outcomes: event.outcomes.map((o: EventOutcomeDto) => {
      const pctVal = Math.round(o.probability * 100)
      return {
        label: o.outcomeName ?? o.title,
        probability: o.probability,
        pct: `${pctVal}%`,
        marketSlug: o.marketSlug,
        isBinary,
      }
    }),
    volume: formatUsd(event.totalVolume),
    liquidity: formatUsd(event.totalLiquidity),
    closesAt: event.closesAt,
  }
}

function formatClosesAt(dateStr: string): string {
  if (!dateStr) return ""
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ""
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function MarketItemSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-3 m-2 rounded-lg border border-border/50 bg-secondary/10">
      <div className="flex items-start gap-2.5">
        <Skeleton className="w-10 h-10 rounded-lg shrink-0 bg-secondary" />
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <Skeleton className="h-3.5 w-4/5 bg-secondary" />
          <Skeleton className="h-2.5 w-1/3 bg-secondary" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-full bg-secondary rounded" />
        <Skeleton className="h-7 w-full bg-secondary rounded" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-16 bg-secondary" />
        <Skeleton className="h-3 w-16 bg-secondary" />
      </div>
    </div>
  )
}

export function MarketsSidePanel() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } = useInfiniteEvents()
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const items = data?.pages.flatMap((p) => p.events).map(mapEventToMarketItem) ?? []

  useEffect(() => {
    const root = scrollRef.current
    const target = sentinelRef.current
    if (!root || !target) return

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0]
        if (!first?.isIntersecting) return
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { root, rootMargin: "180px 0px", threshold: 0 },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, data?.pages.length])

  return (
    <div className="flex flex-col w-full bg-background h-full">
      {/* Header */}
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border">
        <ChartBar className="h-[18px] w-[18px] text-muted-foreground" />
        <span className="text-[15px] font-bold font-display tracking-wide">MARKETS</span>
        {/* <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> */}
        {/* <div className="flex-1" /> */}
        {/* <X className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors" /> */}
        {/* <Plus className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors" /> */}
      </div>

      {/* Toolbar Row */}
      {/* <div className="flex items-center gap-2.5 h-9 px-4 border-b border-border">
        {TOOLBAR_ICONS.map((Icon, i) => (
          <Icon key={i} className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors shrink-0" />
        ))}
        <div className="flex-1" />
        <SlidersHorizontal className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors shrink-0" />
        <Search className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors shrink-0" />
      </div> */}

      {/* Markets List */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
        {isPending ? (
          Array.from({ length: 5 }).map((_, i) => <MarketItemSkeleton key={i} />)
        ) : items.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
            No markets available
          </div>
        ) : (
          <>
            {items.map((item) => <MarketItemCard key={item.id} item={item} />)}
            {hasNextPage ? (
              <div
                ref={sentinelRef}
                className="h-10 w-full shrink-0 flex items-center justify-center py-2"
                aria-hidden
              >
                {isFetchingNextPage ? (
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading more" />
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

function SourceCornerIcon({ source }: { source: string }) {
  if (source.toLowerCase() === "polymarket") {
    return (
      <div className="w-[18px] h-[18px] rounded-[4px] overflow-hidden flex items-center justify-center bg-background ring-1 ring-border/60">
        <Image src="/polymarket/logos/icon-blue.svg" alt="" width={18} height={18} className="object-cover" />
      </div>
    )
  }
  return (
    <div className="w-[18px] h-[18px] rounded-[4px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center ring-1 ring-border/60 overflow-hidden">
      <Image src="/kalshi/Kalshi_idXAaM9M7o_4.svg" alt="" width={11} height={8} className="object-contain" />
    </div>
  )
}

function MarketItemCard({ item }: { item: MarketItem }) {
  const router = useRouter()
  const closesLabel = formatClosesAt(item.closesAt)
  const topOutcome = item.outcomes.reduce((max, o) => o.probability > max.probability ? o : max, item.outcomes[0])
  const topMarketHref = topOutcome?.marketSlug ? `/market/${topOutcome.marketSlug}` : null

  return (
    <div
      className="flex flex-col gap-2.5 p-3 rounded-lg border border-border/50 bg-secondary/5 hover:bg-secondary/15 hover:border-border transition-colors cursor-pointer group"
      onClick={() => {
        if (topMarketHref) router.push(topMarketHref)
      }}
    >
      {/* Header: Image + Title */}
      <div className="flex items-start gap-2.5">
        <div className="relative shrink-0">
          {item.thumbnail ? (
            <img src={item.thumbnail} alt="" className="w-10 h-10 rounded-lg object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-secondary" />
          )}
          <div className="absolute -bottom-1 -right-1">
            <SourceCornerIcon source={item.source} />
          </div>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          <span className="text-[13px] font-semibold font-display leading-tight line-clamp-2 group-hover:text-primary transition-colors">
            {item.title}
          </span>
          {item.marketsCount > 1 && (
            <span className="text-[10px] text-muted-foreground">{item.marketsCount} markets</span>
          )}
        </div>
      </div>

      {/* Outcomes */}
      <div
        className="flex flex-col gap-1.5 max-h-[200px] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
      >
        {item.isBinary ? (
          <BinaryOutcomeRow outcomes={item.outcomes} />
        ) : (
          item.outcomes.map((outcome) => (
            <MultiOutcomeRow key={outcome.label} outcome={outcome} eventTitle={item.title} />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span className="font-mono font-medium">{item.volume} Vol</span>
        <span>·</span>
        <span className="font-mono font-medium">{item.liquidity} Liq</span>
        <div className="flex-1" />
        {closesLabel && (
          <>
            <Calendar className="h-3 w-3" />
            <span>{closesLabel}</span>
          </>
        )}
        {topMarketHref && (
          <Link
            href={topMarketHref}
            className="flex items-center gap-0.5 text-muted-foreground hover:text-primary transition-colors ml-1"
            onClick={(e) => e.stopPropagation()}
          >
            <ChevronRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  )
}

function BinaryOutcomeRow({ outcomes }: { outcomes: MarketOutcome[] }) {
  const router = useRouter()
  const yesOutcome = outcomes[0]
  const noOutcome = outcomes[1]
  if (!yesOutcome) return null

  const yesPct = Math.round(yesOutcome.probability * 100)
  const noPct = noOutcome ? Math.round(noOutcome.probability * 100) : 100 - yesPct

  return (
    <div className="flex flex-col gap-1.5">
      {/* Progress bar */}
      <div className="flex h-1.5 rounded-full overflow-hidden bg-secondary">
        <div
          className="h-full bg-success rounded-l-full transition-all"
          style={{ width: `${yesPct}%` }}
        />
        <div
          className="h-full bg-destructive rounded-r-full transition-all"
          style={{ width: `${noPct}%` }}
        />
      </div>
      {/* Yes/No buttons */}
      <div className="flex items-center gap-1.5">
        <button
          className="flex-1 flex items-center justify-center gap-1 h-7 rounded bg-success/10 hover:bg-success/20 border border-success/20 text-success text-xs font-semibold font-mono transition-colors"
          onClick={() => router.push(`/market/${yesOutcome.marketSlug}`)}
        >
          Yes {yesPct}%
        </button>
        <button
          className="flex-1 flex items-center justify-center gap-1 h-7 rounded bg-destructive/10 hover:bg-destructive/20 border border-destructive/20 text-destructive text-xs font-semibold font-mono transition-colors"
          onClick={() => router.push(`/market/${(noOutcome ?? yesOutcome).marketSlug}`)}
        >
          No {noPct}%
        </button>
      </div>
    </div>
  )
}

function MultiOutcomeRow({ outcome, eventTitle }: { outcome: MarketOutcome; eventTitle: string }) {
  const router = useRouter()
  const pctVal = Math.round(outcome.probability * 100)
  const isHigh = pctVal >= 40

  return (
    <div
      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-secondary/30 transition-colors cursor-pointer"
      onClick={() => router.push(`/market/${outcome.marketSlug}`)}
    >
      <span className="text-xs text-secondary-foreground flex-1 truncate">{extractOutcomeDiff(outcome.label, eventTitle)}</span>
      <span className={cn(
        "text-xs font-mono font-bold shrink-0 tabular-nums min-w-[36px] text-right",
        isHigh ? "text-foreground" : "text-secondary-foreground"
      )}>
        {outcome.pct}
      </span>
      <div className="flex items-center gap-1">
        <button
          className="px-2 py-0.5 rounded text-[10px] font-semibold bg-success/10 hover:bg-success/20 text-success border border-success/20 transition-colors"
          onClick={(e) => { e.stopPropagation(); router.push(`/market/${outcome.marketSlug}`) }}
        >
          Yes
        </button>
        <button
          className="px-2 py-0.5 rounded text-[10px] font-semibold bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 transition-colors"
          onClick={(e) => { e.stopPropagation(); router.push(`/market/${outcome.marketSlug}`) }}
        >
          No
        </button>
      </div>
    </div>
  )
}
