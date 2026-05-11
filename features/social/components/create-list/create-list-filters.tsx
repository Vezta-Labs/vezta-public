"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"

const TOP_WALLETS_OPTIONS = [10, 25, 50, 100] as const

export const CATEGORY_OPTIONS = [
  { value: "OVERALL", label: "All" },
  { value: "SPORTS", label: "Sports" },
  { value: "CRYPTO", label: "Crypto" },
  { value: "POLITICS", label: "Politics" },
  { value: "FINANCE", label: "Finance" },
  { value: "CULTURE", label: "Culture" },
  { value: "TECH", label: "Tech" },
  { value: "ECONOMICS", label: "Economics" },
  { value: "WEATHER", label: "Weather" },
] as const

interface CreateListFiltersProps {
  topWallets: number
  onTopWalletsChange: (count: number) => void
  category: string
  onCategoryChange: (cat: string) => void
}

export function CreateListFilters({
  topWallets,
  onTopWalletsChange,
  category,
  onCategoryChange,
}: CreateListFiltersProps) {
  const categoryLabel = CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? "All"

  return (
    <div className="flex items-center gap-3">
      {/* Top Wallets dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-secondary text-sm text-foreground hover:bg-secondary/80 transition-colors">
            <span className="text-muted-foreground">Top Wallets:</span>
            <span className="font-medium">{topWallets}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[140px]">
          <DropdownMenuRadioGroup
            value={String(topWallets)}
            onValueChange={(v) => onTopWalletsChange(parseInt(v, 10))}
          >
            {TOP_WALLETS_OPTIONS.map((n) => (
              <DropdownMenuRadioItem key={n} value={String(n)}>
                {n}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Category dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-secondary text-sm text-foreground hover:bg-secondary/80 transition-colors">
            <span className="text-muted-foreground">Category:</span>
            <span className="font-medium">{categoryLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[180px]">
          <DropdownMenuRadioGroup
            value={category}
            onValueChange={onCategoryChange}
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <DropdownMenuRadioItem key={cat.value} value={cat.value}>
                {cat.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
