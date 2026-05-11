"use client"

import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { SourceToggle, SOURCE_OPTIONS_POLY_KALSHI_LOWERCASE } from "@/components/source-toggle"
import { cn } from "@/lib/utils"

/** Row 1: compact, uniform height + type */
const ROW1_TEXT = "text-xs font-medium"
const ROW1_H = "h-8 inline-flex items-center justify-center"

export const TIME_FILTERS = ["all", "monthly", "weekly", "today"] as const
export type LeaderboardTimeFilter = (typeof TIME_FILTERS)[number]

const TIME_FILTER_LABELS: Record<LeaderboardTimeFilter, string> = {
  all: "All Time",
  monthly: "Last 30 Days",
  weekly: "Last 7 Days",
  today: "Last 24 Hours",
}

export const CATEGORY_FILTERS = [
  "all",
  "sports",
  "crypto",
  "politics",
  "finance",
  "culture",
  "tech",
  "economics",
  "weather",
  "mentions",
] as const
export type LeaderboardCategoryFilter = (typeof CATEGORY_FILTERS)[number]

const CATEGORY_LABELS: Record<LeaderboardCategoryFilter, string> = {
  all: "All",
  sports: "Sports",
  crypto: "Crypto",
  politics: "Politics",
  finance: "Finance",
  culture: "Culture",
  tech: "Tech",
  economics: "Economy",
  weather: "Weather",
  mentions: "Mentions",
}

export type LeaderboardTabValue = "kol" | "global" | "wallets" | "tracked" | "kalshi"

const SUBNAV_TABS: { label: string; value: LeaderboardTabValue }[] = [
  { label: "KOL", value: "kol" },
  { label: "Global", value: "global" },
  { label: "Your Wallets", value: "wallets" },
  { label: "Tracked", value: "tracked" },
  // { label: "Kalshi", value: "kalshi" as const },
]

interface LeaderboardFiltersProps {
  activeTab: LeaderboardTabValue
  onTabChange: (tab: LeaderboardTabValue) => void
  timeFilter: LeaderboardTimeFilter
  onTimeFilterChange: (filter: LeaderboardTimeFilter) => void
  category: LeaderboardCategoryFilter
  onCategoryChange: (cat: LeaderboardCategoryFilter) => void
  search: string
  onSearchChange: (value: string) => void
  source?: "polymarket" | "kalshi"
  onSourceChange?: (source: "polymarket" | "kalshi") => void
  rightSlot?: React.ReactNode
}

export function LeaderboardFilters({
  activeTab,
  onTabChange,
  timeFilter,
  onTimeFilterChange,
  category,
  onCategoryChange,
  search,
  onSearchChange,
  source,
  onSourceChange,
  rightSlot,
}: LeaderboardFiltersProps) {
  return (
    <div className="flex flex-col gap-0">
      {/* Row 1: Tabs + Time Period + Search */}
      <div className="flex min-h-[48px] flex-col items-start justify-between gap-2 border-b border-border bg-card/30 px-4 py-2 sm:flex-row sm:items-center sm:gap-0 sm:px-8 sm:py-0">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none w-full sm:w-auto">
          {SUBNAV_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => onTabChange(tab.value)}
              className={cn(
                ROW1_H,
                "rounded-md px-2.5 transition-colors whitespace-nowrap sm:px-3",
                ROW1_TEXT,
                activeTab === tab.value
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Time period pills */}
          <div className="hidden sm:flex items-center gap-1">
            {TIME_FILTERS.map((tf) => (
              <button
                key={tf}
                onClick={() => onTimeFilterChange(tf)}
                className={cn(
                  ROW1_H,
                  "rounded-md px-2.5 transition-all whitespace-nowrap sm:px-3",
                  ROW1_TEXT,
                  timeFilter === tf
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {TIME_FILTER_LABELS[tf]}
              </button>
            ))}
          </div>

          {activeTab === "global" && (
            <SourceToggle
              value={source ?? "polymarket"}
              onChange={(v) => onSourceChange?.(v as "polymarket" | "kalshi")}
              options={SOURCE_OPTIONS_POLY_KALSHI_LOWERCASE}
            />
          )}

          <div className="relative flex-1 sm:flex-initial sm:w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground sm:left-3" />
            <Input
              placeholder={activeTab === "kol" ? "Search KOLs..." : "Search traders..."}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-8 rounded-md border border-border bg-secondary pl-7 text-xs sm:pl-8"
            />
          </div>
          {rightSlot}
        </div>
      </div>

      {/* Row 2: Category scrollable tabs + mobile time filters */}
      <div className="flex min-h-[48px] items-center justify-between gap-4 bg-background px-4 py-2 sm:min-h-[44px] sm:px-8 sm:py-0">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none flex-1">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-all whitespace-nowrap",
                category === cat
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Mobile time filters */}
        <div className="flex sm:hidden items-center gap-1 shrink-0">
          {TIME_FILTERS.map((tf) => (
            <button
              key={tf}
              onClick={() => onTimeFilterChange(tf)}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-medium transition-all whitespace-nowrap",
                timeFilter === tf
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {TIME_FILTER_LABELS[tf]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
