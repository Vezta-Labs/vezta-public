"use client"

import { useMemo, useState, useEffect, useRef, useCallback } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  Search, ChevronDown, ChevronUp, ChevronsUpDown, SlidersHorizontal,
  Eye, BarChart3, Droplets, Calendar, RotateCcw, Globe, Clock, Activity,
  TrendingUp, CircleDollarSign, ArrowUpDown, X, Flame,
} from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import type { Market } from "@/lib/types"
import type { EventGroup } from "@/lib/types/event"
import type { ArbitrageOpportunity } from "@/lib/types/arbitrage"
import { Input } from "@/components/ui/input"
import { MarketTableRow } from "./market-table-row"
import { EventTableRow } from "./event-table-row"
import { ArbScannerRow } from "./arb-scanner-row"
import { TableSkeleton, MARKET_SKELETON_COLUMNS } from "@/components/states/table-skeleton"
import { EmptyNoResults } from "@/components/states/empty-no-results"
import { ShortDurationCard } from "./short-duration-card"
import { ShortDurationEmptyState } from "./short-duration-empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { SourceToggle, SOURCE_OPTIONS_ALL } from "@/components/source-toggle"
import { cn } from "@/lib/utils"
import {
  CATEGORIES, VOLUME_FILTERS, PROBABILITY_FILTERS, LIQUIDITY_FILTERS,
  END_DATE_FILTERS, PROVIDER_FILTERS, MARKET_AGE_FILTERS, STATUS_FILTERS,
  SPREAD_FILTERS, CHANGE_24H_FILTERS, OPEN_INTEREST_FILTERS, SORT_OPTIONS,
  QUICK_SORT_OPTIONS, SORT_PARAM_TO_OPTION, SORT_OPTION_TO_PARAM,
} from "@/lib/constants"
import { useWatchlist } from "@/hooks/use-watchlist"

export type ViewMode = "markets" | "events" | "arb" | "5min" | "15min"
type SortField = "volume24h" | "volumeTotal" | "liquidity" | "change24h" | "yesPrice"
type SortDir = "asc" | "desc"
// "preset" = sortOption (Hot/Newest/Ending Soon/etc) drives ordering.
// "column" = user clicked a column header; sortField + sortDir override sortOption.
type SortMode = "preset" | "column"

const THRESHOLD_MAP: Record<string, number> = {
  "All": 0, ">$1K": 1_000, ">$10K": 10_000, ">$100K": 100_000, ">$1M": 1_000_000,
}

const SORT_FIELD_MAP: Record<string, { field: SortField; dir: SortDir }> = {
  "Hot": { field: "volume24h", dir: "desc" }, // hot composite score is computed in filter logic
  "Volume 24h": { field: "volume24h", dir: "desc" },
  "Total Volume": { field: "volumeTotal", dir: "desc" },
  "Liquidity": { field: "liquidity", dir: "desc" },
  "Newest": { field: "volume24h", dir: "desc" }, // sorts by createdAt in filter logic
  "Ending Soon": { field: "volume24h", dir: "desc" }, // sorts by closesAt in filter logic
  "Price": { field: "yesPrice", dir: "desc" },
}

/**
 * "Hot now" composite score — bigger is hotter.
 *
 *   hotScore = volume24h_normalized
 *            + closingSoonScore × 0.5
 *            - priceExtremeness  × 1.5
 *
 * Where:
 *   volume24h_normalized = clamp(volume24h / 100_000, 0, 1)
 *   closingSoonScore     = clamp(1 - (hoursToClose / 168), 0, 1)   // 168h = 1 week window
 *   priceExtremeness     = abs(yesPrice - 0.5) / 0.5                // 0 at 50/50, 1 at the extremes
 *
 * The score punishes markets that have already resolved to ~99/1 (price too
 * extreme = uninteresting) and rewards markets with real volume and a near
 * close — exactly the rows people want to see first.
 */
function computeHotScore(m: Market, now: number): number {
  const volumeNorm = Math.min(1, Math.max(0, m.volume24h / 100_000))
  const hoursToClose = (new Date(m.closesAt).getTime() - now) / 3_600_000
  const closingSoon = hoursToClose <= 0 ? 0 : Math.min(1, Math.max(0, 1 - hoursToClose / 168))
  const priceExtreme = Math.abs(m.yesPrice - 0.5) / 0.5
  return volumeNorm + closingSoon * 0.5 - priceExtreme * 1.5
}

const MARKET_COLUMNS: { label: string; sortKey: SortField | null; align: "left" | "right"; width?: string; hideClass?: string }[] = [
  { label: "", sortKey: null, align: "left", width: "40px" },
  { label: "Market", sortKey: null, align: "left" },
  { label: "Price", sortKey: "yesPrice", align: "right", width: "140px" },
  { label: "Prob (%)", sortKey: null, align: "right", width: "80px", hideClass: "hidden @min-[600px]:table-cell" },
  { label: "Volume 24h", sortKey: "volume24h", align: "right", width: "120px", hideClass: "hidden @min-[500px]:table-cell" },
  { label: "24h Change", sortKey: "change24h", align: "right", width: "110px", hideClass: "hidden @min-[700px]:table-cell" },
  { label: "Liquidity", sortKey: "liquidity", align: "right", width: "120px", hideClass: "hidden @min-[850px]:table-cell" },
  { label: "Age", sortKey: null, align: "right", width: "70px", hideClass: "hidden @min-[950px]:table-cell" },
  { label: "Closing In", sortKey: null, align: "right", width: "100px", hideClass: "hidden @min-[1050px]:table-cell" },
  { label: "Chart", sortKey: null, align: "left", width: "180px", hideClass: "hidden @min-[1200px]:table-cell" },
  { label: "Action", sortKey: null, align: "right", width: "80px", hideClass: "hidden @min-[1350px]:table-cell" },
]

const EVENT_COLUMNS: { label: string; align: "left" | "right"; width?: string; hideClass?: string }[] = [
  { label: "", align: "left", width: "40px" },
  { label: "Event", align: "left" },
  { label: "Price", align: "right", width: "140px" },
  { label: "Prob (%)", align: "right", width: "80px", hideClass: "hidden @min-[600px]:table-cell" },
  { label: "Volume 24h", align: "right", width: "120px", hideClass: "hidden @min-[500px]:table-cell" },
  { label: "24h Change", align: "right", width: "110px", hideClass: "hidden @min-[700px]:table-cell" },
  { label: "Liquidity", align: "right", width: "120px", hideClass: "hidden @min-[850px]:table-cell" },
  { label: "Age", align: "right", width: "70px", hideClass: "hidden @min-[950px]:table-cell" },
  { label: "Closing In", align: "right", width: "100px", hideClass: "hidden @min-[1050px]:table-cell" },
  { label: "Chart", align: "left", width: "180px", hideClass: "hidden @min-[1200px]:table-cell" },
  { label: "Action", align: "right", width: "80px", hideClass: "hidden @min-[1350px]:table-cell" },
]

const ARB_COLUMNS: { label: string; align: "left" | "right"; width?: string; hideClass?: string }[] = [
  { label: "", align: "left", width: "40px" },
  { label: "Market", align: "left" },
  { label: "Price", align: "right", width: "140px" },
  { label: "Prob (%)", align: "right", width: "80px", hideClass: "hidden @min-[600px]:table-cell" },
  { label: "Volume 24h", align: "right", width: "120px", hideClass: "hidden @min-[500px]:table-cell" },
  { label: "24h Change", align: "right", width: "110px", hideClass: "hidden @min-[700px]:table-cell" },
  { label: "Liquidity", align: "right", width: "120px", hideClass: "hidden @min-[850px]:table-cell" },
  { label: "Spread", align: "right", width: "70px", hideClass: "hidden @min-[850px]:table-cell" },
  { label: "Closing In", align: "right", width: "100px", hideClass: "hidden @min-[1050px]:table-cell" },
  { label: "Chart", align: "left", width: "180px", hideClass: "hidden @min-[1200px]:table-cell" },
  { label: "Action", align: "right", width: "80px", hideClass: "hidden @min-[1350px]:table-cell" },
]

/* ─── Quick sort dropdown ─── */
const QUICK_SORT_TO_OPTION: Record<typeof QUICK_SORT_OPTIONS[number], string> = {
  Hot: "Hot",
  Volume: "Volume 24h",
  "Closing soon": "Ending Soon",
  New: "Newest",
}
const OPTION_TO_QUICK_SORT: Record<string, typeof QUICK_SORT_OPTIONS[number]> = {
  Hot: "Hot",
  "Volume 24h": "Volume",
  "Ending Soon": "Closing soon",
  Newest: "New",
}
function SortDropdown({
  sortOption,
  onChange,
}: {
  sortOption: string
  onChange: (opt: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click.
  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  // The quick label that matches the current canonical sort, falling back to
  // "Hot" so the chip isn't blank if a column-header sort sets a non-quick mode.
  const quickLabel = OPTION_TO_QUICK_SORT[sortOption] ?? "Hot"
  const isHot = quickLabel === "Hot"

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Sort by ${quickLabel}`}
        className={cn(
          "flex items-center gap-1.5 px-3 h-8 rounded-md border text-sm font-medium transition-colors",
          isHot
            ? open
              ? "border-destructive bg-destructive/15 text-destructive"
              : "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/15"
            : open
              ? "border-primary bg-primary/10 text-primary"
              : "border-primary/50 bg-primary/5 text-primary"
        )}
      >
        {isHot ? (
          <Flame className="h-3.5 w-3.5 flame-flicker" fill="currentColor" />
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5" />
        )}
        <span className="font-semibold">{quickLabel}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label="Sort markets by"
          className="absolute right-0 top-[calc(100%+4px)] z-30 w-44 rounded-md border border-border bg-card shadow-xl shadow-black/30 overflow-hidden"
        >
          {QUICK_SORT_OPTIONS.map((opt) => {
            const isActive = quickLabel === opt
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onChange(QUICK_SORT_TO_OPTION[opt])
                  setOpen(false)
                }}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors",
                  isActive
                    ? opt === "Hot"
                      ? "bg-destructive/15 text-destructive font-semibold"
                      : "bg-primary/10 text-primary font-semibold"
                    : opt === "Hot"
                      ? "text-foreground hover:bg-destructive/10"
                      : "text-foreground hover:bg-secondary"
                )}
              >
                {opt === "Hot" ? (
                  <Flame
                    className={cn(
                      "h-3.5 w-3.5 text-destructive",
                      isActive && "flame-flicker"
                    )}
                    fill="currentColor"
                  />
                ) : (
                  <span className="w-3.5" />
                )}
                {opt}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ─── Reusable filter row ─── */
function FilterRow({
  icon,
  label,
  options,
  active,
  onChange,
}: {
  icon: React.ReactNode
  label: string
  options: readonly string[]
  active: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground font-medium w-24 sm:w-32 shrink-0">
        {icon}
        {label}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {options.map((opt) => {
          const isActive = opt === active
          return (
            <button
              key={opt}
              onClick={() => onChange(opt)}
              className={cn(
                "px-3 py-1.5 rounded-md text-[13px] font-semibold transition-colors whitespace-nowrap",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Helpers ─── */
function msAgo(dateStr: string) {
  return Date.now() - new Date(dateStr).getTime()
}
const DAY = 86_400_000
const WEEK = 7 * DAY
const MONTH = 30 * DAY
const YEAR = 365 * DAY

export function MarketTable({
  markets,
  eventGroups = [],
  arbitrageOpportunities = [],
  skipLoading = false,
  hasMoreMarkets = false,
  onLoadMoreMarkets,
  isFetchingMoreMarkets = false,
  hasMoreEvents = false,
  onLoadMoreEvents,
  isFetchingMoreEvents = false,
  markets5min = [],
  markets15min = [],
  sourceFilter: externalSourceFilter,
  onSourceFilterChange,
  viewMode: externalViewMode,
  onViewModeChange,
}: {
  markets: Market[]
  eventGroups?: EventGroup[]
  arbitrageOpportunities?: ArbitrageOpportunity[]
  skipLoading?: boolean
  hasMoreMarkets?: boolean
  onLoadMoreMarkets?: () => void
  isFetchingMoreMarkets?: boolean
  hasMoreEvents?: boolean
  onLoadMoreEvents?: () => void
  isFetchingMoreEvents?: boolean
  markets5min?: Market[]
  markets15min?: Market[]
  sourceFilter?: string
  onSourceFilterChange?: (source: string) => void
  viewMode?: ViewMode
  onViewModeChange?: (mode: ViewMode) => void
}) {
  const [internalViewMode, setInternalViewMode] = useState<ViewMode>("markets")
  const viewMode = externalViewMode ?? internalViewMode
  const setViewMode = useCallback((mode: ViewMode) => {
    if (onViewModeChange) {
      onViewModeChange(mode)
    } else {
      setInternalViewMode(mode)
    }
  }, [onViewModeChange])
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("All Markets")
  // Item 14: pre-fill the search box once from the `?q=` URL param. The Cmd+K
  // overlay's "View all results" link routes to `/terminal?q=<term>` and
  // expects this table to apply the term as if the user had typed it.
  const initialQRead = useRef(false)
  const { isWatchlisted } = useWatchlist()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const isLoading = !skipLoading
  const filterPanelRef = useRef<HTMLDivElement>(null)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  // Filter state
  const [volumeFilter, setVolumeFilter] = useState("All")
  const [probabilityFilter, setProbabilityFilter] = useState("All")
  const [liquidityFilter, setLiquidityFilter] = useState("All")
  const [endDateFilter, setEndDateFilter] = useState("All")
  const [internalProviderFilter, setInternalProviderFilter] = useState("All")
  const providerFilter = externalSourceFilter ?? internalProviderFilter
  const setProviderFilter = useCallback((v: string) => {
    if (onSourceFilterChange) {
      onSourceFilterChange(v)
    } else {
      setInternalProviderFilter(v)
    }
  }, [onSourceFilterChange])

  // Hide the 5M tab when only Kalshi is selected — Kalshi short-duration is 15M-only.
  const hide5MinTab = providerFilter === "Kalshi"
  // Hide the 15M tab when only Polymarket is selected — Polymarket's "15M" markets
  // are actually 3 stacked 5-min markets, not real 15-min markets.
  const hide15MinTab = providerFilter === "Polymarket"

  // Auto-fall-back when the active tab is hidden by the current source filter.
  useEffect(() => {
    if (hide5MinTab && viewMode === "5min") {
      setViewMode("15min")
    } else if (hide15MinTab && viewMode === "15min") {
      setViewMode("5min")
    }
  }, [hide5MinTab, hide15MinTab, viewMode, setViewMode])
  const [marketAgeFilter, setMarketAgeFilter] = useState("All")
  // Backend already returns only status='ACTIVE' rows (see market.service.ts
  // loadMarkets), so a client default of "Active" is redundant — and worse,
  // it makes hasActiveClientFilter always-true on the All tab, which used to
  // trigger the auto-fill cascade below. Default to "All".
  const [statusFilter, setStatusFilter] = useState("All")
  const [spreadFilter, setSpreadFilter] = useState("All")
  const [change24hFilter, setChange24hFilter] = useState("All")
  const [openInterestFilter, setOpenInterestFilter] = useState("All")

  // URL-driven sort: read `?sort=` param on first paint so refreshing or
  // sharing the link preserves the user's chosen order.
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialSortOption = (() => {
    const slug = searchParams?.get("sort")?.toLowerCase()
    if (slug && SORT_PARAM_TO_OPTION[slug]) return SORT_PARAM_TO_OPTION[slug]
    return "Hot"
  })()
  const [sortOption, setSortOption] = useState(initialSortOption)

  // Item 14 — read `?q=` once on mount and seed the search input with it.
  useEffect(() => {
    if (initialQRead.current) return
    const q = searchParams?.get("q")
    if (q && q.trim()) {
      setSearch(q)
      initialQRead.current = true
    }
  }, [searchParams])

  const initialSortField = SORT_FIELD_MAP[initialSortOption]?.field ?? "volume24h"
  const initialSortDir = SORT_FIELD_MAP[initialSortOption]?.dir ?? "desc"

  // Sort derived from sortOption (can be overridden by column header clicks)
  const [sortField, setSortField] = useState<SortField>(initialSortField)
  const [sortDir, setSortDir] = useState<SortDir>(initialSortDir)
  const [sortMode, setSortMode] = useState<SortMode>("preset")

  const allFilters = [volumeFilter, probabilityFilter, liquidityFilter, endDateFilter, providerFilter, marketAgeFilter, statusFilter, spreadFilter, change24hFilter, openInterestFilter]
  const activeFilterCount = allFilters.filter(f => f !== "All").length + (sortOption !== "Hot" ? 1 : 0)

  const resetFilters = useCallback(() => {
    setVolumeFilter("All")
    setProbabilityFilter("All")
    setLiquidityFilter("All")
    setEndDateFilter("All")
    setProviderFilter("All")
    setMarketAgeFilter("All")
    setStatusFilter("Active")
    setSpreadFilter("All")
    setChange24hFilter("All")
    setOpenInterestFilter("All")
    setSortOption("Hot")
    setSortField("volume24h")
    setSortDir("desc")
    setSortMode("preset")
  }, [setProviderFilter])

  // Sync sort from sortOption selector
  const handleSortOption = useCallback((opt: string) => {
    setSortOption(opt)
    setSortMode("preset")
    const mapped = SORT_FIELD_MAP[opt]
    if (mapped) {
      setSortField(mapped.field)
      setSortDir(mapped.dir)
    }
    // Persist to URL params (replace, no history entry per change).
    const slug = SORT_OPTION_TO_PARAM[opt]
    if (!slug || !pathname) return
    const params = new URLSearchParams(searchParams?.toString() ?? "")
    if (slug === "hot") {
      params.delete("sort")
    } else {
      params.set("sort", slug)
    }
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }, [pathname, router, searchParams])

  const filteredMarkets = useMemo(() => {
    if (isLoading || viewMode !== "markets") return []
    let result = markets

    // Watchlist
    if (category === "Watchlist") {
      result = result.filter((m) => isWatchlisted(m.id))
    }

    // Category
    if (category !== "All Markets" && category !== "Watchlist") {
      const cat = category.toLowerCase()
      result = result.filter((m) => m.category === cat)
    }

    // Provider — only filter client-side if not handled by backend (no onSourceFilterChange)
    if (providerFilter !== "All" && !onSourceFilterChange) {
      const src = providerFilter.toLowerCase()
      result = result.filter((m) => m.source === src)
    }

    // Volume
    const volThreshold = THRESHOLD_MAP[volumeFilter] ?? 0
    if (volThreshold > 0) result = result.filter((m) => m.volume24h >= volThreshold)

    // Liquidity
    const liqThreshold = THRESHOLD_MAP[liquidityFilter] ?? 0
    if (liqThreshold > 0) result = result.filter((m) => m.liquidity >= liqThreshold)

    // Open Interest
    const oiThreshold = THRESHOLD_MAP[openInterestFilter] ?? 0
    if (oiThreshold > 0) result = result.filter((m) => m.openInterest >= oiThreshold)

    // Probability
    if (probabilityFilter !== "All") {
      result = result.filter((m) => {
        const prob = m.yesPrice * 100
        switch (probabilityFilter) {
          case "40%-60%": return prob >= 40 && prob <= 60
          case ">80%": return prob > 80
          case ">95%": return prob > 95
          case ">99%": return prob > 99
          default: return true
        }
      })
    }

    // Spread (distance from 50/50)
    if (spreadFilter !== "All") {
      result = result.filter((m) => {
        const spread = Math.abs(m.yesPrice - m.noPrice) * 100
        switch (spreadFilter) {
          case "<5%": return spread < 5
          case "<10%": return spread < 10
          case "<20%": return spread < 20
          default: return true
        }
      })
    }

    // 24h Change
    if (change24hFilter !== "All") {
      result = result.filter((m) => {
        const ch = m.change24h * 100
        switch (change24hFilter) {
          case "Gainers": return ch > 0
          case "Losers": return ch < 0
          case ">5%": return Math.abs(ch) > 5
          case ">10%": return Math.abs(ch) > 10
          default: return true
        }
      })
    }

    // Market Age
    if (marketAgeFilter !== "All") {
      result = result.filter((m) => {
        const age = msAgo(m.createdAt)
        switch (marketAgeFilter) {
          case "<1D": return age < DAY
          case "<1W": return age < WEEK
          case "<1M": return age < MONTH
          case ">1M": return age > MONTH
          default: return true
        }
      })
    }

    // Status
    if (statusFilter !== "All") {
      const now = Date.now()
      result = result.filter((m) => {
        const closes = new Date(m.closesAt).getTime()
        switch (statusFilter) {
          case "Active": return !m.resolution && closes > now
          case "Closing Soon": return !m.resolution && closes > now && (closes - now) < WEEK
          case "Resolved": return m.resolution !== null
          default: return true
        }
      })
    }

    // End Date
    if (endDateFilter !== "All") {
      const now = Date.now()
      result = result.filter((m) => {
        const closes = new Date(m.closesAt).getTime()
        const remaining = closes - now
        switch (endDateFilter) {
          case "<1W": return remaining > 0 && remaining < WEEK
          case "<1M": return remaining > 0 && remaining < MONTH
          case "<3M": return remaining > 0 && remaining < 3 * MONTH
          case "<1Y": return remaining > 0 && remaining < YEAR
          default: return true
        }
      })
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((m) => m.title.toLowerCase().includes(q))
    }

    // Sort. Column-mode (user clicked a column header) always wins over the
    // preset sortOption — without this, clicking PRICE/24h Change/Liquidity
    // headers would flip the chevron icon but leave the rows in hot-score order.
    if (sortMode === "column") {
      result = [...result].sort((a, b) => {
        const aVal = a[sortField] as number
        const bVal = b[sortField] as number
        return sortDir === "desc" ? bVal - aVal : aVal - bVal
      })
    } else if (sortOption === "Hot") {
      const now = Date.now()
      result = [...result].sort((a, b) => computeHotScore(b, now) - computeHotScore(a, now))
    } else if (sortOption === "Newest") {
      result = [...result].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    } else if (sortOption === "Ending Soon") {
      result = [...result].sort((a, b) => new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime())
    } else {
      result = [...result].sort((a, b) => {
        const aVal = a[sortField] as number
        const bVal = b[sortField] as number
        return sortDir === "desc" ? bVal - aVal : aVal - bVal
      })
    }

    return result
  }, [markets, category, volumeFilter, probabilityFilter, liquidityFilter, endDateFilter, providerFilter, marketAgeFilter, statusFilter, spreadFilter, change24hFilter, openInterestFilter, search, sortField, sortDir, sortMode, sortOption, isLoading, viewMode, isWatchlisted])

  // Separate pinned short-duration markets (shown at top with LIVE badge)
  const { pinnedMarkets, unpinnedMarkets } = useMemo(() => {
    if (category !== "All Markets" && category !== "Crypto") {
      return { pinnedMarkets: [], unpinnedMarkets: filteredMarkets }
    }
    const pinned: Market[] = []
    const rest: Market[] = []
    for (const m of filteredMarkets) {
      if (m.durationType === "SHORT_5M" || m.durationType === "SHORT_15M") {
        pinned.push(m)
      } else {
        rest.push(m)
      }
    }
    // Sort pinned by closesAt ascending (soonest first)
    pinned.sort((a, b) => new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime())
    return { pinnedMarkets: pinned, unpinnedMarkets: rest }
  }, [filteredMarkets, category])

  const filteredEvents = useMemo(() => {
    if (isLoading || viewMode !== "events") return []
    let result = eventGroups

    // Watchlist — show events that have at least one watchlisted outcome
    if (category === "Watchlist") {
      result = result.filter((e) =>
        e.outcomes.some((o) => isWatchlisted(o.marketId))
      )
    }

    if (category !== "All Markets" && category !== "Watchlist") {
      const cat = category.toLowerCase()
      result = result.filter((e) => e.category.toLowerCase() === cat)
    }

    // Provider
    if (providerFilter !== "All") {
      const src = providerFilter.toLowerCase()
      result = result.filter((e) => e.source === src)
    }

    const volThreshold = THRESHOLD_MAP[volumeFilter] ?? 0
    if (volThreshold > 0) result = result.filter((e) => e.totalVolume >= volThreshold)

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((e) => e.title.toLowerCase().includes(q))
    }

    result = [...result].sort((a, b) => b.totalVolume - a.totalVolume)

    // Sort outcomes within each event by probability descending
    result = result.map((e) => ({
      ...e,
      outcomes: [...e.outcomes].sort((a, b) => b.probability - a.probability),
    }))

    return result
  }, [eventGroups, category, volumeFilter, providerFilter, search, isLoading, viewMode, isWatchlisted])

  const filteredArb = useMemo(() => {
    if (isLoading || viewMode !== "arb") return []
    let result = arbitrageOpportunities

    // Watchlist — show arbs where the underlying market is watchlisted
    if (category === "Watchlist") {
      result = result.filter((a) =>
        a.sources.some((source) => isWatchlisted(source.marketId))
      )
    }

    if (category !== "All Markets" && category !== "Watchlist") {
      const cat = category.toLowerCase()
      result = result.filter((a) => a.category.toLowerCase() === cat)
    }

    const volThreshold = THRESHOLD_MAP[volumeFilter] ?? 0
    if (volThreshold > 0) result = result.filter((a) => a.combinedVolume >= volThreshold)

    const liqThreshold = THRESHOLD_MAP[liquidityFilter] ?? 0
    if (liqThreshold > 0) result = result.filter((a) => a.combinedLiquidity >= liqThreshold)

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((a) => a.title.toLowerCase().includes(q))
    }

    // Sort: active opportunities first (closesAt > now), closed/resolved at the bottom.
    // Within each group, sort by ROI desc.
    const now = Date.now()
    result = [...result].sort((a, b) => {
      const aClosed = new Date(a.closesAt).getTime() <= now
      const bClosed = new Date(b.closesAt).getTime() <= now
      if (aClosed !== bClosed) return aClosed ? 1 : -1
      return b.roi - a.roi
    })
    return result
  }, [arbitrageOpportunities, category, volumeFilter, liquidityFilter, search, isLoading, viewMode, isWatchlisted])

  const liveMarkets = useMemo(() => {
    if (viewMode !== "markets") return []
    const now = Date.now()
    const pickClosest = (list: Market[]) => {
      const grouped = new Map<string, Market>()
      for (const m of list) {
        if (new Date(m.closesAt).getTime() <= now) continue
        const key = m.underlyingAsset ?? m.id
        const existing = grouped.get(key)
        if (!existing || new Date(m.closesAt).getTime() < new Date(existing.closesAt).getTime()) {
          grouped.set(key, m)
        }
      }
      return Array.from(grouped.values())
    }
    const live5 = hide5MinTab ? [] : pickClosest(markets5min)
    const live15 = hide15MinTab ? [] : pickClosest(markets15min)
    return [...live5, ...live15].sort(
      (a, b) => new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime(),
    )
  }, [markets5min, markets15min, hide5MinTab, hide15MinTab, viewMode])

  const itemCount = viewMode === "markets" ? filteredMarkets.length : viewMode === "events" ? filteredEvents.length : viewMode === "5min" ? markets5min.length : viewMode === "15min" ? markets15min.length : filteredArb.length

  // No auto-fill loop. Previously, when client-side filters dropped the
  // visible row count below 20 we paged through the dataset until the buffer
  // refilled — the user-visible effect was a cascade of cursor requests on
  // first load (especially on the Kalshi tab, where the catalog is small).
  // Letting the user scroll to load more is enough; if filters return few
  // rows, that's the honest answer.

  // Infinite scroll: observe a sentinel to trigger loading more.
  //
  // The observer is built ONCE per viewMode and reads live state through
  // refs. Previously this effect listed `filteredMarkets.length` in its
  // deps, so each new page rebuilt the observer — and because the rebuilt
  // observer immediately re-evaluates intersection within its 600px
  // lookahead, it would fire `loadMore()` again on the very next render.
  // That self-perpetuating loop was the "many cursor calls" you saw on the
  // Kalshi All tab. Holding the deps to viewMode keeps the observer stable;
  // it now only fires when the sentinel actually scrolls into view.
  const hasMoreRef = useRef(hasMoreMarkets)
  const hasMoreEventsRef = useRef(hasMoreEvents)
  const isFetchingMoreMarketsRef = useRef(isFetchingMoreMarkets)
  const isFetchingMoreEventsRef = useRef(isFetchingMoreEvents)
  const onLoadMoreMarketsRef = useRef(onLoadMoreMarkets)
  const onLoadMoreEventsRef = useRef(onLoadMoreEvents)
  hasMoreRef.current = hasMoreMarkets
  hasMoreEventsRef.current = hasMoreEvents
  isFetchingMoreMarketsRef.current = isFetchingMoreMarkets
  isFetchingMoreEventsRef.current = isFetchingMoreEvents
  onLoadMoreMarketsRef.current = onLoadMoreMarkets
  onLoadMoreEventsRef.current = onLoadMoreEvents

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el) return
    if (viewMode !== "markets" && viewMode !== "events") return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        const hasMore = viewMode === "markets" ? hasMoreRef.current : hasMoreEventsRef.current
        const isFetching = viewMode === "markets" ? isFetchingMoreMarketsRef.current : isFetchingMoreEventsRef.current
        const loadMore = viewMode === "markets" ? onLoadMoreMarketsRef.current : onLoadMoreEventsRef.current
        if (hasMore && !isFetching && loadMore) loadMore()
      },
      { rootMargin: "200px" },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [viewMode])

  function toggleSort(field: SortField) {
    setSortMode("column")
    if (sortMode === "column" && sortField === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"))
    } else {
      setSortField(field)
      setSortDir("desc")
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortMode !== "column" || sortField !== field)
      return <ChevronsUpDown className="h-3 w-3 text-muted-foreground/50" />
    return sortDir === "desc" ? (
      <ChevronDown className="h-3 w-3 text-primary" />
    ) : (
      <ChevronUp className="h-3 w-3 text-primary" />
    )
  }

  return (
    <div className="@container flex flex-col w-full min-w-0">
      {/* Page header */}
      <div className="flex flex-col @min-[900px]:flex-row items-start @min-[900px]:items-center justify-between px-3 @min-[900px]:px-4 pt-4 @min-[900px]:pt-5 pb-3 gap-3 @min-[900px]:gap-0">
        <div className="flex items-center gap-3 @min-[900px]:gap-4 flex-wrap">
          <h1 className="text-lg @min-[900px]:text-xl font-semibold text-foreground">Markets</h1>
          {/* Events/Markets Toggle */}
          <div className="flex items-center bg-secondary rounded-lg border border-border p-0.5 overflow-x-auto scrollbar-none max-w-full">
            <button
              onClick={() => setViewMode("events")}
              className={cn(
                "px-2.5 @min-[900px]:px-3 py-1 rounded-md text-[12px] @min-[900px]:text-[13px] font-semibold transition-all whitespace-nowrap",
                viewMode === "events"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Events
            </button>
            <button
              onClick={() => setViewMode("markets")}
              className={cn(
                "px-2.5 @min-[900px]:px-3 py-1 rounded-md text-[12px] @min-[900px]:text-[13px] font-semibold transition-all whitespace-nowrap",
                viewMode === "markets"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Markets
            </button>
            <button
              onClick={() => setViewMode("arb")}
              className={cn(
                "px-2.5 @min-[900px]:px-3 py-1 rounded-md text-[12px] @min-[900px]:text-[13px] font-semibold transition-all whitespace-nowrap",
                viewMode === "arb"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Arb Scanner
            </button>
            <div className="w-px h-5 bg-border mx-0.5 shrink-0" />
            {/* 5M tab is hidden when only Kalshi is selected — Kalshi has no 5M markets */}
            {!hide5MinTab && (
              <button
                onClick={() => setViewMode("5min")}
                className={cn(
                  "px-2.5 @min-[900px]:px-3 py-1 rounded-md text-[12px] @min-[900px]:text-[13px] font-semibold transition-all whitespace-nowrap",
                  viewMode === "5min"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                5 Min
              </button>
            )}
            {!hide15MinTab && (
              <button
                onClick={() => setViewMode("15min")}
                className={cn(
                  "px-2.5 @min-[900px]:px-3 py-1 rounded-md text-[12px] @min-[900px]:text-[13px] font-semibold transition-all whitespace-nowrap",
                  viewMode === "15min"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                15 Min
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 w-full @min-[900px]:w-auto">
          <div className="relative flex-1 @min-[900px]:flex-initial @min-[900px]:w-64 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={viewMode === "markets" ? "Search markets..." : viewMode === "events" ? "Search events..." : viewMode === "5min" || viewMode === "15min" ? "Search markets..." : "Search arbitrage..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-8 bg-secondary border-border text-sm"
            />
          </div>
          {/* Source toggle — All / Polymarket / Kalshi. */}
          <SourceToggle
            value={providerFilter}
            onChange={setProviderFilter}
            options={SOURCE_OPTIONS_ALL}
          />
          {/* Sort dropdown — quick toggle for the four common sort modes. */}
          <SortDropdown sortOption={sortOption} onChange={handleSortOption} />
          {/* Filter button */}
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            aria-label="Filters"
            className={cn(
              "flex items-center gap-1.5 px-3 h-8 rounded-md border text-sm font-medium transition-colors shrink-0",
              filtersOpen
                ? "border-primary bg-primary/10 text-primary"
                : activeFilterCount > 0
                  ? "border-primary/50 bg-primary/5 text-primary"
                  : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {activeFilterCount > 0 && (
              <span className="ml-0.5 flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Category tabs row */}
      <div className="flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-2 border-b border-border overflow-x-auto scrollbar-none">
        {CATEGORIES.map((cat) => {
          const isActive = cat === category
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "text-sm whitespace-nowrap transition-colors relative pb-1.5 font-medium",
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cat}
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          )
        })}
        {/* Vertical separator */}
        <div className="w-px h-4 bg-border shrink-0" />
        {/* Watchlist tab */}
        <button
          onClick={() => setCategory("Watchlist")}
          className={cn(
            "text-sm whitespace-nowrap transition-colors relative pb-1.5 font-medium",
            category === "Watchlist" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          Watchlist
          {category === "Watchlist" && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
          )}
        </button>
        <span className="text-xs text-muted-foreground ml-auto shrink-0 pl-3">
          {isLoading
            ? "loading…"
            : `${itemCount} ${viewMode === "markets" || viewMode === "5min" || viewMode === "15min" ? "market" : viewMode === "events" ? "event" : "opportunit"}${viewMode === "arb" ? (itemCount !== 1 ? "ies" : "y") : (itemCount !== 1 ? "s" : "")}`}
        </span>
      </div>

      {viewMode === "markets" && liveMarkets.length > 0 && (
        <div className="px-3 sm:px-4 py-3 border-b border-border bg-secondary/20">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-sm font-semibold text-foreground">Live markets</div>
              <div className="text-xs text-muted-foreground">Short-duration 5m / 15m</div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {liveMarkets.map((market) => (
              <ShortDurationCard key={market.slug} market={market} />
            ))}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="@container px-0 pb-4">
        {isLoading ? (
          <div className="py-8">
            <TableSkeleton rows={10} columns={MARKET_SKELETON_COLUMNS} />
          </div>
        ) : viewMode === "markets" ? (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="bg-subtle">
                {MARKET_COLUMNS.map((col, i) => {
                  const isSortable = col.sortKey !== null
                  const isFirst = i === 0
                  const isLast = i === MARKET_COLUMNS.length - 1
                  const isPrice = col.label === "Price"
                  return (
                    <th
                      key={col.label + i}
                      className={`${isFirst ? "pl-3 pr-3" : isLast ? "pl-3 pr-3" : "px-3"} py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider ${col.align === "left" ? "text-left" : "text-right"} ${isSortable ? "cursor-pointer select-none hover:text-foreground transition-colors" : ""} ${col.hideClass ?? ""}`}
                      style={col.width ? { width: col.width } : undefined}
                      onClick={isSortable ? () => toggleSort(col.sortKey!) : undefined}
                    >
                      {isPrice ? (
                        // Two-line header so YES/NO sub-labels sit directly above
                        // their corresponding green/red price cells.
                        <span className="flex flex-col items-end leading-tight">
                          <span className="inline-flex items-center gap-1">
                            Price
                            <SortIcon field={col.sortKey!} />
                          </span>
                          <span className="flex items-center justify-end gap-1 text-[10px] mt-0.5">
                            <span className="text-[#22c05c] font-semibold">YES</span>
                            <span className="text-muted-foreground/50">|</span>
                            <span className="text-destructive font-semibold">NO</span>
                          </span>
                        </span>
                      ) : isSortable ? (
                        <span className={`inline-flex items-center gap-1 ${col.align === "right" ? "justify-end" : ""}`}>
                          {col.label}
                          <SortIcon field={col.sortKey!} />
                        </span>
                      ) : (
                        col.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
                {/* Pinned short-duration markets (LIVE section) */}
                {pinnedMarkets.length > 0 && (
                  <>
                    <tr>
                      <td colSpan={MARKET_COLUMNS.length} className="px-3 py-1.5 bg-primary/5 border-b border-primary/20">
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                          </span>
                          <span className="text-xs font-bold text-primary uppercase tracking-wider">LIVE</span>
                        </div>
                      </td>
                    </tr>
                    {pinnedMarkets.map((market, i) => (
                      <MarketTableRow key={market.slug} market={market} index={i} />
                    ))}
                  </>
                )}

                {/* Regular markets */}
                {unpinnedMarkets.map((market, i) => (
                  <MarketTableRow key={market.slug} market={market} index={i + pinnedMarkets.length} />
                ))}
              {filteredMarkets.length === 0 && (
                <tr>
                  <td colSpan={MARKET_COLUMNS.length} className="p-0">
                    <EmptyNoResults />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : viewMode === "events" ? (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="bg-subtle">
                {EVENT_COLUMNS.map((col, i) => {
                  const isFirst = i === 0
                  const isLast = i === EVENT_COLUMNS.length - 1
                  const isPrice = col.label === "Price"
                  return (
                    <th
                      key={col.label + i}
                      className={`${isFirst ? "pl-3 pr-3" : isLast ? "pl-3 pr-3" : "px-3"} py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider ${col.align === "left" ? "text-left" : "text-right"} ${col.hideClass ?? ""}`}
                      style={col.width ? { width: col.width } : undefined}
                    >
                      {isPrice ? (
                        <span className="flex flex-col items-end leading-tight">
                          <span>Price</span>
                          <span className="flex items-center justify-end gap-1 text-[10px] mt-0.5">
                            <span className="text-[#22c05c] font-semibold">YES</span>
                            <span className="text-muted-foreground/50">|</span>
                            <span className="text-destructive font-semibold">NO</span>
                          </span>
                        </span>
                      ) : (
                        col.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
                {filteredEvents.map((event, i) => (
                  <EventTableRow key={event.id} event={event} index={i} />
                ))}
              {filteredEvents.length === 0 && (
                <tr>
                  <td colSpan={EVENT_COLUMNS.length} className="p-0">
                    <EmptyNoResults />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : viewMode === "5min" || viewMode === "15min" ? (
          (() => {
            const now = Date.now()
            // Group by underlyingAsset, keep only the latest active market per token
            const allMarkets = (viewMode === "5min" ? markets5min : markets15min)
              .filter(m => new Date(m.closesAt).getTime() > now) // belt-and-suspenders: exclude expired
            const grouped = new Map<string, Market>()
            for (const m of allMarkets) {
              const asset = m.underlyingAsset ?? "UNKNOWN"
              const existing = grouped.get(asset)
              // Keep the one closing soonest (nearest active market)
              if (!existing || new Date(m.closesAt).getTime() < new Date(existing.closesAt).getTime()) {
                grouped.set(asset, m)
              }
            }
            const uniqueMarkets = Array.from(grouped.values())
            const durationType = viewMode === "5min" ? "SHORT_5M" : "SHORT_15M"
            if (uniqueMarkets.length > 0) {
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
                  {uniqueMarkets.map((market) => (
                    <ShortDurationCard key={market.slug} market={market} />
                  ))}
                </div>
              )
            }
            // Empty path: show a skeleton card if we're within ±15s of a
            // clock-aligned cycle boundary (the brief gap where the previous
            // market just expired and the next-cycle market hasn't ingested
            // yet). Backend prefetch should keep this rare. Otherwise, show
            // a "next cycle in HH:MM:SS" countdown — far more useful than a
            // generic "no results" block for a clock-driven product.
            const intervalSec = viewMode === "5min" ? 300 : 900
            const sec = Math.floor(now / 1000) % intervalSec
            const nearBoundary = sec < 15 || sec > intervalSec - 15
            if (nearBoundary) {
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
                  <Skeleton className="h-45 rounded-xl" />
                </div>
              )
            }
            return <ShortDurationEmptyState durationType={durationType} />
          })()
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="bg-subtle">
                {ARB_COLUMNS.map((col, i) => {
                  const isFirst = i === 0
                  const isLast = i === ARB_COLUMNS.length - 1
                  const isPrice = col.label === "Price"
                  return (
                    <th
                      key={col.label + i}
                      className={`${isFirst ? "pl-3 pr-3" : isLast ? "pl-3 pr-3" : "px-3"} py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider ${col.align === "left" ? "text-left" : "text-right"} ${col.hideClass ?? ""}`}
                      style={col.width ? { width: col.width } : undefined}
                    >
                      {isPrice ? (
                        <span className="flex flex-col items-end leading-tight">
                          <span>Price</span>
                          <span className="flex items-center justify-end gap-1 text-[10px] mt-0.5">
                            <span className="text-[#22c05c] font-semibold">YES</span>
                            <span className="text-muted-foreground/50">|</span>
                            <span className="text-destructive font-semibold">NO</span>
                          </span>
                        </span>
                      ) : (
                        col.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
                {filteredArb.map((opp, i) => (
                  <ArbScannerRow key={opp.id} opportunity={opp} index={i} />
                ))}
              {filteredArb.length === 0 && (
                <tr>
                  <td colSpan={ARB_COLUMNS.length} className="p-0">
                    <EmptyNoResults />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {/* Infinite scroll sentinel & loading indicator */}
        {(viewMode === "markets" || viewMode === "events") && (
          <div ref={loadMoreRef} className="flex items-center justify-center py-4">
            {(viewMode === "markets" ? isFetchingMoreMarkets : isFetchingMoreEvents) && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="h-4 w-4 border-2 border-muted-foreground/30 border-t-primary rounded-full animate-spin" />
                Loading more...
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── Centered overlay filter modal ─── */}
      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 bg-black/60"
              onClick={() => setFiltersOpen(false)}
            />
            <motion.div
              ref={filterPanelRef}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-32px)] sm:w-150 max-h-[80vh] rounded-xl border border-border bg-card shadow-2xl shadow-black/50 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-3 pt-4 pb-3 border-b border-border shrink-0">
                <span className="text-base font-semibold text-foreground">Filters</span>
                <div className="flex items-center gap-3">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={resetFilters}
                      className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset all
                    </button>
                  )}
                  <button
                    onClick={() => setFiltersOpen(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Scrollable filter rows */}
              <div className="flex flex-col gap-4 px-3 py-4 overflow-y-auto">
                {/* Showing */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground font-medium w-32 shrink-0">
                    <Eye className="h-3.5 w-3.5" />
                    Showing
                  </div>
                  <div className="flex items-center bg-secondary rounded-md border border-border p-0.5">
                    <button
                      onClick={() => setViewMode("events")}
                      className={cn(
                        "px-3.5 py-1.5 rounded text-[13px] font-semibold transition-all",
                        viewMode === "events"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Events
                    </button>
                    <button
                      onClick={() => setViewMode("markets")}
                      className={cn(
                        "px-3.5 py-1.5 rounded text-[13px] font-semibold transition-all",
                        viewMode === "markets"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Markets
                    </button>
                    <button
                      onClick={() => setViewMode("arb")}
                      className={cn(
                        "px-3.5 py-1.5 rounded text-[13px] font-semibold transition-all",
                        viewMode === "arb"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Arb Scanner
                    </button>
                  </div>
                </div>

                <div className="h-px bg-border" />

                {/* Provider */}
                <FilterRow
                  icon={<Globe className="h-3.5 w-3.5" />}
                  label="Provider"
                  options={PROVIDER_FILTERS}
                  active={providerFilter}
                  onChange={setProviderFilter}
                />

                {/* Status */}
                <FilterRow
                  icon={<Activity className="h-3.5 w-3.5" />}
                  label="Status"
                  options={STATUS_FILTERS}
                  active={statusFilter}
                  onChange={setStatusFilter}
                />

                <div className="h-px bg-border" />

                {/* Probability */}
                <FilterRow
                  icon={<span className="text-xs font-mono">%</span>}
                  label="Probability"
                  options={PROBABILITY_FILTERS}
                  active={probabilityFilter}
                  onChange={setProbabilityFilter}
                />

                {/* Spread */}
                <FilterRow
                  icon={<ArrowUpDown className="h-3.5 w-3.5" />}
                  label="Spread"
                  options={SPREAD_FILTERS}
                  active={spreadFilter}
                  onChange={setSpreadFilter}
                />

                {/* 24h Change */}
                <FilterRow
                  icon={<TrendingUp className="h-3.5 w-3.5" />}
                  label="24h Change"
                  options={CHANGE_24H_FILTERS}
                  active={change24hFilter}
                  onChange={setChange24hFilter}
                />

                <div className="h-px bg-border" />

                {/* Volume */}
                <FilterRow
                  icon={<BarChart3 className="h-3.5 w-3.5" />}
                  label="Volume"
                  options={VOLUME_FILTERS}
                  active={volumeFilter}
                  onChange={setVolumeFilter}
                />

                {/* Liquidity */}
                <FilterRow
                  icon={<Droplets className="h-3.5 w-3.5" />}
                  label="Liquidity"
                  options={LIQUIDITY_FILTERS}
                  active={liquidityFilter}
                  onChange={setLiquidityFilter}
                />

                {/* Open Interest */}
                <FilterRow
                  icon={<CircleDollarSign className="h-3.5 w-3.5" />}
                  label="Open Interest"
                  options={OPEN_INTEREST_FILTERS}
                  active={openInterestFilter}
                  onChange={setOpenInterestFilter}
                />

                <div className="h-px bg-border" />

                {/* Market Age */}
                <FilterRow
                  icon={<Clock className="h-3.5 w-3.5" />}
                  label="Market Age"
                  options={MARKET_AGE_FILTERS}
                  active={marketAgeFilter}
                  onChange={setMarketAgeFilter}
                />

                {/* End Date */}
                <FilterRow
                  icon={<Calendar className="h-3.5 w-3.5" />}
                  label="End Date"
                  options={END_DATE_FILTERS}
                  active={endDateFilter}
                  onChange={setEndDateFilter}
                />

                <div className="h-px bg-border" />

                {/* Sort By */}
                <FilterRow
                  icon={<ChevronsUpDown className="h-3.5 w-3.5" />}
                  label="Sort By"
                  options={SORT_OPTIONS}
                  active={sortOption}
                  onChange={handleSortOption}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
