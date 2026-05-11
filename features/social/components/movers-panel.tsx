"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useInfiniteQuery } from "@tanstack/react-query"
import { TrendingUp, TrendingDown, ChartColumn, ChevronRight, Loader2 } from "lucide-react"
import { cn, formatUsd, timeAgo } from "@/lib/utils"
import { MarketImage } from "@/components/ui/market-image"
import { resolveMarketImageUrl } from "@/lib/market-image"
import type { MarketSource } from "@/lib/types"
import { SourceToggle, SOURCE_OPTIONS_ALL } from "@/components/source-toggle"
import { getMarketMovers } from "@/lib/api/gen/client/getMarketMovers"
import type { MoverDto } from "@/lib/api/gen/models/MoverDto"
import type { GetMarketMoversQueryParamsPeriodEnumKey } from "@/lib/api/gen/models/GetMarketMovers"

interface MoverCard {
  id: string
  slug: string
  rank: number
  thumbnail: string
  title: string
  subtitle: string
  source: MarketSource
  movedSide: "YES" | "NO"
  detected: { price: string; time: string }
  peak: string
  now: string
  /**
   * `reliable=false` means previousPrice was below 1¢. We hide the percent
   * (which would read like 99900%) and show the final price instead.
   */
  change: { value: string; time: string; positive: boolean; reliable: boolean }
  volume?: string
  /** Parsed price timeline for sparkline. Falls back to [detected, peak, now] when empty. */
  timeline: number[]
}

const PERIODS: GetMarketMoversQueryParamsPeriodEnumKey[] = ["1H", "6H", "1D", "ALL"]

const PAGE_SIZE = 20

/** Single-column stacked list — the redesigned card is too tall for a 2-col grid. */
const MOVERS_LIST_GRID = "flex flex-col gap-3 p-3"

function normalizeMoverSource(raw: string): MarketSource {
  return raw.toLowerCase() === "kalshi" ? "kalshi" : "polymarket"
}

/** Same corner badge as market / terminal tables, repositioned for the redesigned card. */
function MoverSourceCornerIcon({ source }: { source: MarketSource }) {
  if (source === "polymarket") {
    return (
      <div className="w-[18px] h-[18px] rounded-[5px] overflow-hidden flex items-center justify-center bg-background ring-2 ring-[#141414]">
        <Image src="/polymarket/logos/icon-blue.svg" alt="" width={18} height={18} className="object-cover" />
      </div>
    )
  }
  return (
    <div className="w-[18px] h-[18px] rounded-[5px] bg-[#1a1a1a] flex items-center justify-center ring-2 ring-[#141414] overflow-hidden">
      <Image src="/kalshi/Kalshi_idXAaM9M7o_4.svg" alt="" width={11} height={8} className="object-contain" />
    </div>
  )
}

function formatCents(price: number): string {
  const cents = Math.round(price * 100)
  return `${cents}¢`
}

function parseTimeline(raw: unknown): number[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((v) => (typeof v === "number" ? v : parseFloat(String(v))))
    .filter((n) => Number.isFinite(n))
}

function mapMoverDtoToCard(dto: MoverDto, index: number): MoverCard {
  const source = normalizeMoverSource(dto.source)
  const resolved = resolveMarketImageUrl({ imageUrl: dto.imageUrl, source: dto.source, slug: dto.slug })
  const parsedTimeline = parseTimeline(dto.movementTimeline)
  const timeline =
    parsedTimeline.length >= 2 ? parsedTimeline : [dto.detectedPrice, dto.peakPrice, dto.currentPrice]
  const reliable = dto.hasReliablePercent && dto.changePercent !== null
  const positive = reliable ? (dto.changePercent ?? 0) >= 0 : dto.direction === "up"
  const changeValue = reliable
    ? `${(dto.changePercent ?? 0) >= 0 ? "+" : ""}${(dto.changePercent ?? 0).toFixed(2)}%`
    : `→ ${formatCents(dto.currentPrice)}`
  return {
    id: dto.id,
    slug: dto.slug,
    rank: index + 1,
    thumbnail: resolved || "/cover/1.png",
    title: dto.title,
    subtitle: dto.category,
    source,
    movedSide: dto.direction === "up" ? "YES" : "NO",
    detected: {
      price: formatCents(dto.detectedPrice),
      time: timeAgo(dto.detectedAt),
    },
    peak: formatCents(dto.peakPrice),
    now: formatCents(dto.currentPrice),
    change: {
      value: changeValue,
      time: timeAgo(dto.detectedAt),
      positive,
      reliable,
    },
    volume: dto.volume24h > 0 ? formatUsd(dto.volume24h) : undefined,
    timeline,
  }
}

export function MoversPanel() {
  const [period, setPeriod] = useState<GetMarketMoversQueryParamsPeriodEnumKey>("1D")
  const [source, setSource] = useState<string>("All")
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError } =
    useInfiniteQuery({
      queryKey: ["market-movers", period, source],
      queryFn: ({ pageParam }) =>
        getMarketMovers({
          period,
          limit: PAGE_SIZE,
          offset: pageParam,
        }),
      initialPageParam: 0,
      getNextPageParam: (lastPage, allPages) => {
        if (!lastPage.hasMore) return undefined
        if (lastPage.nextOffset != null) return lastPage.nextOffset
        return allPages.reduce((acc, p) => acc + p.movers.length, 0)
      },
      staleTime: 15_000,
      refetchInterval: () =>
        document.visibilityState === "visible" ? 30_000 : 90_000,
    })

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

  const flatDtos = (data?.pages.flatMap((p) => p.movers) ?? []).filter((dto) => {
    if (source === "All") return true
    return normalizeMoverSource(dto.source) === source.toLowerCase()
  })
  const sorted = [...flatDtos].sort((a, b) => {
    const aVal = a.hasReliablePercent && a.changePercent != null ? Math.abs(a.changePercent) : -1
    const bVal = b.hasReliablePercent && b.changePercent != null ? Math.abs(b.changePercent) : -1
    return bVal - aVal
  })
  const movers = sorted.map((dto, i) => mapMoverDtoToCard(dto, i))

  return (
    <div className="@container flex flex-col flex-1 bg-background border-r border-border min-w-0 min-h-0">
      {/* Header */}
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border shrink-0">
        <TrendingUp className="h-4 w-4 text-muted-foreground" />
        <span className="text-[15px] font-bold font-display tracking-wider">MOVERS</span>
        <div className="flex items-center gap-1 ml-1 flex-wrap">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "h-5 px-1.5 rounded text-[10px] font-bold transition-colors",
                period === p
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-border mx-1" />
        <SourceToggle value={source} onChange={setSource} options={SOURCE_OPTIONS_ALL} />
        <div className="flex-1" />
      </div>

      {/* Scroll Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-0">
        {isPending ? (
          <MoversSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-destructive">
            <span className="text-sm">Could not load movers</span>
          </div>
        ) : movers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-muted-foreground">
            <TrendingUp className="h-8 w-8 opacity-40" />
            <span className="text-sm">No significant movers detected</span>
          </div>
        ) : (
          <>
            <div className={MOVERS_LIST_GRID}>
              {movers.map((mover) => (
                <MoverCardItem key={mover.id} mover={mover} />
              ))}
            </div>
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

function MoversSkeleton() {
  return (
    <div className={MOVERS_LIST_GRID}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-[14px] border border-[#1F1F1F] bg-[#141414] p-5 flex flex-col gap-[18px] animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[18px] bg-secondary shrink-0" />
            <div className="w-12 h-12 rounded-[10px] bg-secondary shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div className="h-4 bg-secondary rounded w-4/5" />
              <div className="h-3 bg-secondary rounded w-1/3" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="h-3 w-20 bg-secondary rounded" />
              <div className="h-10 w-32 bg-secondary rounded" />
            </div>
            <div className="h-16 w-[200px] bg-secondary rounded" />
          </div>
          <div className="h-px bg-[#1F1F1F]" />
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex flex-col gap-1">
                <div className="h-2.5 w-8 bg-secondary rounded" />
                <div className="h-4 w-10 bg-secondary rounded" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="h-2.5 w-8 bg-secondary rounded" />
                <div className="h-4 w-10 bg-secondary rounded" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="h-2.5 w-8 bg-secondary rounded" />
                <div className="h-4 w-10 bg-secondary rounded" />
              </div>
            </div>
            <div className="h-7 w-20 rounded-lg bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  )
}

function Sparkline({
  points,
  positive,
  id,
  width = 200,
  height = 64,
}: {
  points: number[]
  positive: boolean
  id: string
  width?: number
  height?: number
}) {
  const stroke = positive ? "#22C55E" : "#EF4444"
  const gradId = `mover-spark-${id}`

  const layout = useMemo(() => {
    const padTop = 4
    const padBottom = 4
    const innerH = height - padTop - padBottom
    const n = points.length
    if (n < 2) {
      return null
    }
    let min = Infinity
    let max = -Infinity
    for (const v of points) {
      if (v < min) min = v
      if (v > max) max = v
    }
    if (max === min) {
      max = min + 0.001
    }
    const range = max - min
    const xs: number[] = []
    const ys: number[] = []
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * width
      const y = padTop + innerH - ((points[i] - min) / range) * innerH
      xs.push(x)
      ys.push(y)
    }
    let peakIdx = 0
    for (let i = 1; i < n; i++) {
      if (points[i] > points[peakIdx]) peakIdx = i
    }
    const linePath = xs.map((x, i) => (i === 0 ? `M ${x} ${ys[i]}` : `L ${x} ${ys[i]}`)).join(" ")
    const fillPath = `${linePath} L ${xs[n - 1]} ${height} L ${xs[0]} ${height} Z`
    return {
      linePath,
      fillPath,
      peak: { x: xs[peakIdx], y: ys[peakIdx] },
      now: { x: xs[n - 1], y: ys[n - 1] },
    }
  }, [points, width, height])

  if (!layout) {
    return <div style={{ width, height }} aria-hidden />
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.33} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={layout.fillPath} fill={`url(#${gradId})`} />
      <path
        d={layout.linePath}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={layout.peak.x} cy={layout.peak.y} r={4} fill="#D4FF2B" stroke="#141414" strokeWidth={2} />
      <circle cx={layout.now.x} cy={layout.now.y} r={4} fill="#FFFFFF" stroke="#141414" strokeWidth={2} />
    </svg>
  )
}

function MoverCardItem({ mover }: { mover: MoverCard }) {
  const isYes = mover.movedSide === "YES"
  const positive = mover.change.positive
  const router = useRouter()
  const ChangeIcon = positive ? TrendingUp : TrendingDown

  return (
    <div
      className={cn(
        "rounded-[14px] border border-[#1F1F1F] bg-[#141414] p-5",
        "flex flex-col gap-[18px] cursor-pointer transition-colors",
        "hover:border-border"
      )}
      onClick={() => router.push(`/market/${mover.slug}`)}
    >
      {/* Header Row */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-[18px] bg-[#1C1C1C] flex items-center justify-center shrink-0">
          <span className="text-[14px] font-bold font-display leading-none">{mover.rank}</span>
        </div>
        <div className="relative w-12 h-12 shrink-0">
          <MarketImage src={mover.thumbnail} size={48} />
          <div className="absolute -bottom-1 -right-1 flex items-center justify-center">
            <MoverSourceCornerIcon source={mover.source} />
          </div>
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <span className="text-[16px] font-semibold font-display leading-[1.3] line-clamp-2">{mover.title}</span>
          <div className="flex flex-wrap items-center gap-2">
            {mover.subtitle ? (
              <span className="text-[12px] text-muted-foreground truncate max-w-[160px]">{mover.subtitle}</span>
            ) : null}
            <span className="text-[12px] text-[#444444] leading-none">·</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide shrink-0",
                isYes ? "bg-[#0F2A1A] text-success" : "bg-[#2A1414] text-destructive"
              )}
            >
              {mover.movedSide}
            </span>
            <span className="text-[12px] text-[#444444] leading-none">·</span>
            <span className="text-[12px] text-muted-foreground whitespace-nowrap">{mover.detected.time}</span>
          </div>
        </div>
      </div>

      {/* Hero Row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <ChangeIcon className="w-3 h-3 shrink-0" />
            <span className="text-[11px] font-medium tracking-wide leading-none">
              Change · {mover.change.time}
            </span>
          </div>
          <span
            className={cn(
              "leading-none font-bold font-mono tabular-nums tracking-[-0.025em]",
              mover.change.reliable ? "text-[42px]" : "text-[34px]",
              positive ? "text-success" : "text-destructive"
            )}
          >
            {mover.change.value}
          </span>
          {!mover.change.reliable ? (
            <span className="text-[10px] font-medium tracking-wide uppercase text-[#666666] leading-none">
              from sub-cent
            </span>
          ) : null}
        </div>
        <Sparkline points={mover.timeline} positive={positive} id={mover.id} />
      </div>

      {/* Divider */}
      <div className="h-px bg-[#1F1F1F]" />

      {/* Footer Row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5">
          <div className="flex flex-col gap-0.5 items-start">
            <span className="text-[10px] font-medium tracking-wide uppercase text-[#666666] leading-none">
              Entry
            </span>
            <span className="text-[15px] font-mono font-semibold tabular-nums text-[#888888] leading-none">
              {mover.detected.price}
            </span>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-[#444444] shrink-0" />
          <div className="flex flex-col gap-0.5 items-start">
            <span className="text-[10px] font-medium tracking-wide uppercase text-[#666666] leading-none">
              Peak
            </span>
            <span className="text-[15px] font-mono font-bold tabular-nums text-primary leading-none">
              {mover.peak}
            </span>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-[#444444] shrink-0" />
          <div className="flex flex-col gap-0.5 items-start">
            <span className="text-[10px] font-medium tracking-wide uppercase text-[#666666] leading-none">
              Now
            </span>
            <span className="text-[15px] font-mono font-bold tabular-nums text-foreground leading-none">
              {mover.now}
            </span>
          </div>
        </div>
        {mover.volume ? (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1C1C]">
            <ChartColumn className="w-3 h-3 text-muted-foreground" />
            <span className="text-[13px] font-mono font-semibold tabular-nums">{mover.volume}</span>
            <span className="text-[11px] text-[#666666]">vol</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
