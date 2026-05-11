"use client"

import { useState, useMemo } from "react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, SlidersHorizontal } from "lucide-react"
import { ActivityTrackerTable, type ActivityEntry } from "./activity-tracker-table"
import { useTrackerFeed, type TrackerFeedCategory } from "@/hooks/use-tracker-feed"

const CATEGORY_TABS = ["Whales", "Finance", "Longshots"] as const
type CategoryTab = (typeof CATEGORY_TABS)[number]

const categoryMap: Record<CategoryTab, TrackerFeedCategory> = {
  Whales: "whales",
  Finance: "finance",
  Longshots: "longshots",
}

interface ActivityTrackerViewProps {}

export function ActivityTrackerView({}: ActivityTrackerViewProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryTab>("Whales")
  const [search, setSearch] = useState("")
  const [hasActiveFilters, setHasActiveFilters] = useState(false)

  const { data, isLoading } = useTrackerFeed(categoryMap[activeCategory], { limit: 50 })

  const entries: ActivityEntry[] = useMemo(() => {
    return (data?.activity ?? []).map((a, i) => ({
      id: `${a.trader}-${a.timestamp}-${i}`,
      side: a.type === "buy" ? "Buy" as const : "Sell" as const,
      timestamp: a.timestamp ?? new Date().toISOString(),
      trader: a.trader ?? "",
      traderDisplayName: a.traderDisplayName ?? undefined,
      market: a.marketTitle ?? "Unknown Market",
      outcome: a.side === "yes" ? "YES" : "NO",
      price: a.price ?? 0,
      shares: a.amount ? a.amount / Math.max(a.price, 0.01) : 0,
      amount: a.amount ?? 0,
    }))
  }, [data])

  const filteredEntries = useMemo(() => {
    let result = entries
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (e) =>
          e.trader.toLowerCase().includes(q) ||
          (e.traderDisplayName?.toLowerCase().includes(q) ?? false) ||
          e.market.toLowerCase().includes(q),
      )
    }
    return result
  }, [entries, search])

  return (
    <div className="flex flex-col h-full">
      {/* Category tabs + filter + search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border">
        <div className="flex items-center gap-0.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveCategory(tab)}
              className={cn(
                "px-3 py-1.5 rounded text-sm transition-colors",
                activeCategory === tab
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 shrink-0 relative"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter
            {hasActiveFilters && (
              <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
          <div className="relative flex-1 sm:flex-initial sm:w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search with address or..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-8 rounded-md bg-secondary border border-border text-[13px]"
            />
          </div>
        </div>
      </div>

      {/* Activity table */}
      <div className="flex-1 overflow-auto">
        <ActivityTrackerTable entries={filteredEntries} isLoading={isLoading} />
      </div>
    </div>
  )
}
