"use client"

import { cn } from "@/lib/utils"
import { CATEGORIES, TRADE_SIZES } from "@/lib/constants"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface LightningFiltersProps {
  tradeSize: number
  onTradeSizeChange: (size: number) => void
  category: string
  onCategoryChange: (cat: string) => void
  sort: string
  onSortChange: (sort: string) => void
}

export function LightningFilters({
  tradeSize,
  onTradeSizeChange,
  category,
  onCategoryChange,
  sort,
  onSortChange,
}: LightningFiltersProps) {
  return (
    <div className="space-y-3">
      {/* Trade size presets */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Trade Size:</span>
        <div className="flex gap-1">
          {TRADE_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => onTradeSizeChange(size)}
              className={cn(
                "px-3 py-1.5 text-xs font-mono rounded-sm transition-colors",
                tradeSize === size
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              ${size}
            </button>
          ))}
        </div>
      </div>

      {/* Category + Sort */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => onCategoryChange(cat)}
              className={cn(
                "px-3 py-1.5 text-xs rounded-sm transition-colors",
                category === cat
                  ? "bg-secondary text-foreground font-semibold border border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <Select value={sort} onValueChange={onSortChange}>
          <SelectTrigger className="w-[140px] h-8 text-xs bg-secondary border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="trending">Trending</SelectItem>
            <SelectItem value="volume">Volume</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="closing">Closing Soon</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
