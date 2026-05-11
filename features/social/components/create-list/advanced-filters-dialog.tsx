"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { PillFilterGroup } from "@/features/social/components/pill-filter-group"
import { RangeSliderFilter } from "@/features/social/components/range-slider-filter"

export interface AdvancedFilters {
  avgEntryPriceRange: [number, number]
  avgTradeSize: number | null
  volume: number | null
  volumeDirection: "gte" | "lte"
  avgTradesPerDay: number | null
  totalTrades: number | null
  totalMarkets: number | null
}

interface AdvancedFiltersDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  filters: AdvancedFilters
  onFiltersChange: (filters: AdvancedFilters) => void
}

export function AdvancedFiltersDialog({
  open,
  onOpenChange,
  filters,
  onFiltersChange,
}: AdvancedFiltersDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] bg-card border-border p-0 gap-0 max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 pb-4 border-b border-border shrink-0">
          <DialogTitle>Filters</DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          <RangeSliderFilter
            label="Avg Entry Price Range"
            min={0}
            max={100}
            step={1}
            value={filters.avgEntryPriceRange}
            onChange={(v) => onFiltersChange({ ...filters, avgEntryPriceRange: v })}
            formatValue={(v) => `${v} \u00A2`}
          />

          <PillFilterGroup
            label="Average Trade Size"
            options={[
              { label: "Any", value: null },
              { label: "\u2265$100", value: 100 },
              { label: "\u2265$1k", value: 1000 },
              { label: "\u2265$10k", value: 10000 },
              { label: "\u2265$50k", value: 50000 },
            ]}
            value={filters.avgTradeSize}
            onChange={(v) => onFiltersChange({ ...filters, avgTradeSize: v as number | null })}
            showDirectionToggle
            direction="gte"
          />

          <PillFilterGroup
            label="Volume ($)"
            options={[
              { label: "Any", value: null },
              { label: "\u2265$100k", value: 100000 },
              { label: "\u2265$1m", value: 1000000 },
              { label: "\u2265$5m", value: 5000000 },
              { label: "\u2265$10m", value: 10000000 },
            ]}
            value={filters.volume}
            onChange={(v) => onFiltersChange({ ...filters, volume: v as number | null })}
            showDirectionToggle
            direction={filters.volumeDirection}
            onDirectionChange={(d) => onFiltersChange({ ...filters, volumeDirection: d })}
          />

          <PillFilterGroup
            label="Average Trade per day"
            options={[
              { label: "Any", value: null },
              { label: "\u22651", value: 1 },
              { label: "\u22655", value: 5 },
              { label: "\u226520", value: 20 },
              { label: "\u226550", value: 50 },
            ]}
            value={filters.avgTradesPerDay}
            onChange={(v) => onFiltersChange({ ...filters, avgTradesPerDay: v as number | null })}
            showDirectionToggle
            direction="gte"
          />

          <PillFilterGroup
            label="Total Number of trades"
            options={[
              { label: "Any", value: null },
              { label: "\u226510", value: 10 },
              { label: "\u2265100", value: 100 },
              { label: "\u22651k", value: 1000 },
              { label: "\u226510k", value: 10000 },
            ]}
            value={filters.totalTrades}
            onChange={(v) => onFiltersChange({ ...filters, totalTrades: v as number | null })}
            showDirectionToggle
            direction="gte"
          />

          <PillFilterGroup
            label="Total Markets Traded"
            options={[
              { label: "Any", value: null },
              { label: "\u226510", value: 10 },
              { label: "\u2265100", value: 100 },
              { label: "\u22651k", value: 1000 },
              { label: "\u226510k", value: 10000 },
            ]}
            value={filters.totalMarkets}
            onChange={(v) => onFiltersChange({ ...filters, totalMarkets: v as number | null })}
            showDirectionToggle
            direction="gte"
          />
        </div>

        <div className="p-6 pt-4 border-t border-border shrink-0 flex justify-end">
          <Button onClick={() => onOpenChange(false)}>Apply</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
