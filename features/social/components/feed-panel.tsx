"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutGrid,
  FileText,
  Send,
  Search,
  Settings,
  ArrowUp,
  X,
  Check,
} from "lucide-react"
import { XIcon } from "@/components/icons/x-icon"
import { cn } from "@/lib/utils"
import { useAtomValue } from "jotai"
import { monitorSignalsAtom } from "@/lib/ws/atoms"
import { useGetMonitorSignals } from "@/lib/api/gen/hooks/monitorController/useGetMonitorSignals"
import { useDripFeed } from "@/hooks/use-drip-feed"
import { useDebounce } from "@/hooks/use-debounce"
import type { MonitorSignal, SignalSeverity, SignalCategory } from "@/features/monitor/types"
import type { SignalItemDto } from "@/lib/api/gen/models/SignalItemDto"
import { SignalFeedCard, feedItemVariants } from "./signal-card"
import { WhaleTrackerFeed } from "@/features/monitor/components/whale-tracker-feed"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

// ── Constants ────────────────────────────────────────────────────────────────

const FEED_TABS = ["FEED", "WHALE TRACKER"] as const

const FEED_ICONS = [
  { icon: LayoutGrid, name: "grid" },
  { icon: XIcon, name: "x" },
  { icon: FileText, name: "file-text" },
  { icon: Send, name: "send" },
] as const

const SEVERITY_PILLS: SignalSeverity[] = ["critical", "high", "low"]

// Categories supported by the backend monitor signal API
const CATEGORY_OPTIONS: SignalCategory[] = [
  "politics",
  "military",
  "financials",
  "crypto",
  "tech",
  "energy",
  "macro",
]

const SOURCE_MAP: Record<string, MonitorSignal["source"] | null> = {
  grid: null,
  x: "x",
  "file-text": "news",
  send: "telegram",
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function mapApiSignal(signal: SignalItemDto): MonitorSignal {
  return {
    id: signal.id,
    lat: signal.lat,
    lng: signal.lng,
    severity: signal.severity as MonitorSignal["severity"],
    headline: signal.headline,
    summary: signal.summary,
    source: signal.source as MonitorSignal["source"],
    type: signal.type,
    sourceName: signal.sourceName,
    sourceHandle: signal.sourceHandle || undefined,
    category: signal.category as MonitorSignal["category"],
    country: signal.country,
    countryCode: signal.countryCode,
    countryFlag: signal.countryFlag,
    timestamp: new Date(signal.timestamp),
    imageUrl: signal.imageUrl ? String(signal.imageUrl) : undefined,
    sourceUrl: signal.sourceUrl ? String(signal.sourceUrl) : undefined,
    sourceAvatarUrl: signal.sourceAvatarUrl
      ? String(signal.sourceAvatarUrl)
      : undefined,
    relatedMarketIds: signal.relatedMarketIds,
    relatedMarketMove: signal.relatedMarketMove
      ? `${signal.relatedMarketMove > 0 ? "+" : ""}${signal.relatedMarketMove}¢`
      : undefined,
    relatedMarketDetails:
      (signal.relatedMarketDetails as MonitorSignal["relatedMarketDetails"]) ??
      undefined,
  }
}

// ── Sub-components ──────────────────────────────────────────────────────────

function FilterPopover({
  label,
  count,
  options,
  selected,
  onToggle,
  onClear,
  capitalize = false,
  emptyMessage,
}: {
  label: string
  count: number
  options: string[]
  selected: Set<string>
  onToggle: (value: string) => void
  onClear: () => void
  capitalize?: boolean
  emptyMessage?: string
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "h-6 px-2.5 rounded-full text-[11px] font-semibold border transition-colors flex items-center gap-1",
            count > 0
              ? "border-primary text-primary"
              : "border-border text-muted-foreground hover:text-foreground"
          )}
          aria-label={`Filter by ${label}`}
        >
          {count > 0 ? `${label} · ${count}` : `+${label}`}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-56 p-1 bg-popover border-border"
      >
        <div className="max-h-64 overflow-y-auto">
          {options.length === 0 ? (
            <div className="px-2 py-3 text-[12px] text-muted-foreground text-center">
              {emptyMessage ?? "No options available"}
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = selected.has(opt)
              return (
                <button
                  key={opt}
                  onClick={() => onToggle(opt)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[12px] transition-colors",
                    isSelected
                      ? "text-foreground bg-secondary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                    capitalize && "capitalize"
                  )}
                >
                  <span className="truncate text-left">{opt}</span>
                  {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
                </button>
              )
            })
          )}
        </div>
        {count > 0 && (
          <>
            <div className="h-px bg-border my-1" />
            <button
              onClick={onClear}
              className="w-full text-[11px] text-muted-foreground hover:text-foreground py-1.5 px-2 transition-colors"
            >
              Clear {label.toLowerCase()} filters
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

function SelectedFilterPill({
  label,
  onRemove,
}: {
  label: string
  onRemove: () => void
}) {
  return (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-semibold border border-primary/40 bg-primary/10 text-primary capitalize">
      {label}
      <button
        onClick={onRemove}
        className="hover:text-foreground transition-colors"
        aria-label={`Remove ${label} filter`}
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  )
}

function SettingsPopover({
  activeSeverity,
  onSeverityChange,
  activeSource,
  onSourceChange,
}: {
  activeSeverity: SignalSeverity | null
  onSeverityChange: (s: SignalSeverity | null) => void
  activeSource: MonitorSignal["source"] | null
  onSourceChange: (s: MonitorSignal["source"] | null) => void
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Feed settings"
        >
          <Settings className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3 bg-popover border-border space-y-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Severity
          </p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {SEVERITY_PILLS.map((pill) => (
              <button
                key={pill}
                onClick={() => onSeverityChange(activeSeverity === pill ? null : pill)}
                className={cn(
                  "h-6 px-2 rounded-full text-[11px] font-semibold border transition-colors capitalize",
                  activeSeverity === pill
                    ? "border-primary text-primary bg-primary/10"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {pill}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Source
          </p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { value: null, label: "All" },
              { value: "x" as const, label: "X" },
              { value: "news" as const, label: "News" },
              { value: "telegram" as const, label: "Telegram" },
            ].map((opt) => (
              <button
                key={opt.label}
                onClick={() => onSourceChange(opt.value)}
                className={cn(
                  "h-6 px-2 rounded-full text-[11px] font-semibold border transition-colors",
                  activeSource === opt.value
                    ? "border-primary text-primary bg-primary/10"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ── Component ────────────────────────────────────────────────────────────────

export function FeedPanel() {
  const [activeTab, setActiveTab] = useState<(typeof FEED_TABS)[number]>("FEED")
  const [activeIcon, setActiveIcon] = useState("grid")
  const [activeSource, setActiveSource] = useState<MonitorSignal["source"] | null>(null)
  const [activeSeverity, setActiveSeverity] = useState<SignalSeverity | null>(null)
  const [activeCategories, setActiveCategories] = useState<Set<SignalCategory>>(() => new Set())
  const [activeCountries, setActiveCountries] = useState<Set<string>>(() => new Set())
  const [activeTopics, setActiveTopics] = useState<Set<string>>(() => new Set())
  const [searchInput, setSearchInput] = useState("")
  const searchQuery = useDebounce(searchInput, 200)
  const scrollRef = useRef<HTMLDivElement>(null)
  const prevDripCountRef = useRef(0)
  const liveSignals = useAtomValue(monitorSignalsAtom)

  // "New Message" pill: track if user is scrolled down + unseen new items
  const [isScrolledDown, setIsScrolledDown] = useState(false)
  const [unseenCount, setUnseenCount] = useState(0)

  // REST: monitor signals
  const { data: restData, isLoading } = useGetMonitorSignals(
    { limit: 60 },
    {
      query: {
        staleTime: 20_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
      },
    },
  )

  // Merge REST + WebSocket signals, dedup by id, newest first
  const signals = useMemo(() => {
    const restSignals: MonitorSignal[] = (restData?.signals ?? []).map(mapApiSignal)

    const wsSignals: MonitorSignal[] = liveSignals.map((ws) => ({
      id: ws.id,
      lat: ws.lat,
      lng: ws.lng,
      severity: ws.severity as MonitorSignal["severity"],
      headline: ws.headline,
      summary: ws.summary,
      source: ws.source as MonitorSignal["source"],
      type: ws.type,
      sourceName: ws.sourceName,
      sourceHandle: ws.sourceHandle,
      category: ws.category as MonitorSignal["category"],
      country: ws.country,
      countryCode: ws.countryCode,
      countryFlag: ws.countryFlag,
      timestamp: new Date(ws.timestamp),
      imageUrl: ws.imageUrl,
      sourceUrl: ws.sourceUrl,
    }))

    // Build a lookup of REST signals so we can enrich WS signals with relatedMarketDetails
    const restMap = new Map<string, MonitorSignal>()
    for (const s of restSignals) restMap.set(s.id, s)

    const seen = new Set<string>()
    const merged: MonitorSignal[] = []
    for (const s of [...wsSignals, ...restSignals]) {
      if (!seen.has(s.id)) {
        seen.add(s.id)
        // WS signals lack relatedMarketDetails — merge from REST if available
        if (!s.relatedMarketDetails && restMap.has(s.id)) {
          const rest = restMap.get(s.id)!
          merged.push({
            ...s,
            relatedMarketDetails: rest.relatedMarketDetails,
            relatedMarketIds: s.relatedMarketIds ?? rest.relatedMarketIds,
            relatedMarketMove: s.relatedMarketMove ?? rest.relatedMarketMove,
          })
        } else {
          merged.push(s)
        }
      }
    }

    return merged.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }, [restData, liveSignals])

  // Available countries from the actual signal data (for the +Country dropdown)
  const availableCountries = useMemo(() => {
    const set = new Set<string>()
    for (const s of signals) {
      if (s.country) set.add(s.country)
    }
    return Array.from(set).sort()
  }, [signals])

  // Available topics — derived from sourceName / sourceHandle so users can pin specific outlets
  const availableTopics = useMemo(() => {
    const set = new Set<string>()
    for (const s of signals) {
      if (s.sourceName) set.add(s.sourceName)
    }
    return Array.from(set).sort().slice(0, 30)
  }, [signals])

  // Filter by source, severity, search, category, country, topic; hide platform-generated signals
  const filteredSignals = useMemo(() => {
    return signals.filter((s) => {
      // Hide platform-generated signals (Vezta momentum_shift) — show only external news
      if (s.source === "platform") return false
      if (activeSource && s.source !== activeSource) return false
      if (activeSeverity && s.severity !== activeSeverity) return false
      if (activeCategories.size > 0 && !activeCategories.has(s.category)) return false
      if (activeCountries.size > 0 && !activeCountries.has(s.country)) return false
      if (activeTopics.size > 0 && !activeTopics.has(s.sourceName)) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return (
          s.headline.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          s.sourceName.toLowerCase().includes(q) ||
          (s.sourceHandle?.toLowerCase().includes(q) ?? false)
        )
      }
      return true
    })
  }, [signals, activeSource, activeSeverity, activeCategories, activeCountries, activeTopics, searchQuery])

  // Drip-feed
  const { visibleItems, newItemIds } = useDripFeed(filteredSignals, (s) => s.id, {
    initialCount: 20,
    dripIntervalMin: 3000,
    dripIntervalMax: 6000,
    maxVisible: 50,
    resetKey: `${activeSource ?? ""}-${activeSeverity ?? ""}-${searchQuery}-${[...activeCategories].join(",")}-${[...activeCountries].join(",")}-${[...activeTopics].join(",")}`,
  })

  // Track scroll position for "New Message" pill
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const handleScroll = () => {
      setIsScrolledDown(el.scrollTop > 60)
      // If user scrolled back to top, clear unseen count
      if (el.scrollTop <= 60) setUnseenCount(0)
    }
    el.addEventListener("scroll", handleScroll, { passive: true })
    return () => el.removeEventListener("scroll", handleScroll)
  }, [])

  // When new items drip in and user is scrolled down, increment unseen count
  useEffect(() => {
    if (newItemIds.size > 0 && isScrolledDown) {
      setUnseenCount((prev) => prev + newItemIds.size)
    }
  }, [newItemIds, isScrolledDown])

  // Auto-scroll to top when new items drip in (only if not scrolled down)
  useEffect(() => {
    if (visibleItems.length > prevDripCountRef.current && prevDripCountRef.current > 0 && !isScrolledDown) {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
      })
    }
    prevDripCountRef.current = visibleItems.length
  }, [visibleItems.length, isScrolledDown])

  const handleIconClick = (name: string) => {
    setActiveIcon(name)
    setActiveSource(SOURCE_MAP[name])
  }

  const handleSeverityClick = useCallback((pill: SignalSeverity) => {
    setActiveSeverity((prev) => (prev === pill ? null : pill))
  }, [])

  const toggleCategory = useCallback((cat: SignalCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }, [])

  const toggleCountry = useCallback((country: string) => {
    setActiveCountries((prev) => {
      const next = new Set(prev)
      if (next.has(country)) next.delete(country)
      else next.add(country)
      return next
    })
  }, [])

  const toggleTopic = useCallback((topic: string) => {
    setActiveTopics((prev) => {
      const next = new Set(prev)
      if (next.has(topic)) next.delete(topic)
      else next.add(topic)
      return next
    })
  }, [])

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
    setUnseenCount(0)
  }, [])

  return (
    <div className="flex flex-col w-full bg-background border-r border-border h-full">
      {/* Tab Row */}
      <div className="flex items-center gap-4 h-12 px-4 border-b border-border shrink-0">
        {FEED_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "text-[13px] font-bold font-display tracking-wide transition-colors",
              activeTab === tab ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Icon Row, Filter Pills, Settings — only shown for FEED tab */}
      {activeTab === "FEED" && (
        <>
          {/* Icon Row */}
          <div className="flex items-center gap-2 h-10 px-4 border-b border-border shrink-0">
            {FEED_ICONS.map((item) => (
              <item.icon
                key={item.name}
                className={cn(
                  "h-[18px] w-[18px] shrink-0 cursor-pointer transition-colors",
                  activeIcon === item.name
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => handleIconClick(item.name)}
              />
            ))}
            <div className="w-1 shrink-0" />
            <div className="flex items-center gap-1.5 bg-secondary rounded-md h-7 px-2 flex-1 min-w-0">
              <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search..."
                className="text-[13px] text-foreground bg-transparent outline-none flex-1 placeholder:text-muted-foreground"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput("")}
                  className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 min-h-9 py-1.5 px-4 border-b border-border shrink-0">
            {SEVERITY_PILLS.map((pill) => (
              <button
                key={pill}
                onClick={() => handleSeverityClick(pill)}
                className={cn(
                  "h-6 px-2.5 rounded-full text-[11px] font-semibold border transition-colors capitalize",
                  activeSeverity === pill
                    ? "border-primary text-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {pill}
              </button>
            ))}

            {/* +Topic filter */}
            <FilterPopover
              label="Topic"
              count={activeTopics.size}
              options={availableTopics}
              selected={activeTopics}
              onToggle={toggleTopic}
              onClear={() => setActiveTopics(new Set())}
              emptyMessage="No topics available"
            />

            {/* +Category filter */}
            <FilterPopover
              label="Category"
              count={activeCategories.size}
              options={CATEGORY_OPTIONS}
              selected={activeCategories}
              onToggle={(v) => toggleCategory(v as SignalCategory)}
              onClear={() => setActiveCategories(new Set())}
              capitalize
            />

            {/* +Country filter */}
            <FilterPopover
              label="Country"
              count={activeCountries.size}
              options={availableCountries}
              selected={activeCountries}
              onToggle={toggleCountry}
              onClear={() => setActiveCountries(new Set())}
              emptyMessage="No countries available"
            />

            {/* Active filter pills (removable) */}
            {[...activeCategories].map((cat) => (
              <SelectedFilterPill
                key={`cat-${cat}`}
                label={cat}
                onRemove={() => toggleCategory(cat)}
              />
            ))}
            {[...activeCountries].map((country) => (
              <SelectedFilterPill
                key={`co-${country}`}
                label={country}
                onRemove={() => toggleCountry(country)}
              />
            ))}
            {[...activeTopics].map((topic) => (
              <SelectedFilterPill
                key={`tp-${topic}`}
                label={topic}
                onRemove={() => toggleTopic(topic)}
              />
            ))}
          </div>

          {/* Settings Row */}
          <div className="flex items-center h-7 px-4 border-b border-border shrink-0">
            <SettingsPopover
              activeSeverity={activeSeverity}
              onSeverityChange={setActiveSeverity}
              activeSource={activeSource}
              onSourceChange={(src) => {
                setActiveSource(src)
                // Keep activeIcon in sync with the source toggle
                const icon = Object.entries(SOURCE_MAP).find(([, v]) => v === src)?.[0]
                if (icon) setActiveIcon(icon)
              }}
            />
          </div>
        </>
      )}

      {/* Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === "WHALE TRACKER" ? (
          <WhaleTrackerFeed />
        ) : (
          <div className="relative flex-1 min-h-0">
            {/* New Message pill */}
            {unseenCount > 0 && isScrolledDown && (
              <button
                onClick={scrollToTop}
                className="absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold font-display shadow-lg hover:bg-primary/90 transition-colors"
              >
                <ArrowUp className="h-3 w-3" />
                New Message
              </button>
            )}

            <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden">
              {isLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              )}

              {!isLoading && visibleItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                  <Search className="h-5 w-5" />
                  <span className="text-sm">No feed items</span>
                </div>
              )}

              {!isLoading && (
                <AnimatePresence initial={false}>
                  {visibleItems.map((signal) => (
                    <motion.div
                      key={signal.id}
                      variants={feedItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      layout
                      className={cn("overflow-hidden", newItemIds.has(signal.id) && "feed-item-glow")}
                    >
                      <SignalFeedCard signal={signal} isNew={newItemIds.has(signal.id)} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
