"use client"

import { Plus, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

interface GlobeControlsProps {
  activeCategory: string
  onCategoryChange: (cat: string) => void
}

const CATEGORIES = [
  { label: "All", color: "bg-foreground" },
  { label: "Politics", color: "bg-blue-400" },
  { label: "Military", color: "bg-orange-400" },
  { label: "Financials", color: "bg-emerald-400" },
  { label: "Crypto", color: "bg-amber-400" },
  { label: "Tech", color: "bg-cyan-400" },
  { label: "Energy", color: "bg-yellow-400" },
  { label: "Macro", color: "bg-green-400" },
]

export function GlobeControls({
  activeCategory,
  onCategoryChange,
}: GlobeControlsProps) {
  return (
    <>
      {/* Zoom buttons — bottom-left */}
      {/* <div className="absolute bottom-14 left-4 z-10 flex flex-col gap-1">
        <button className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground transition-colors">
          <Plus className="h-4 w-4" />
        </button>
        <button className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground transition-colors">
          <Minus className="h-4 w-4" />
        </button>
      </div> */}

      {/* Category legend — vertical, right side */}
      <div className="absolute top-4 right-4 z-10">
        <div className="flex flex-col gap-0.5 rounded-sm border border-border bg-card/80 p-1 backdrop-blur">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              onClick={() => onCategoryChange(cat.label)}
              className={cn(
                "flex items-center gap-2 rounded-sm px-2.5 py-1.5 font-mono text-[11px] transition-colors text-left",
                activeCategory === cat.label
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className={cn("h-2 w-2 rounded-full shrink-0", cat.color)} />
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Volume meter — bottom-left below zoom */}
      {/* <div className="absolute bottom-4 left-4 z-10 w-[120px] rounded-sm border border-border bg-card/80 p-2 backdrop-blur">
        <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
          Market Volume
        </p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full"
            style={{
              width: "68%",
              background:
                "linear-gradient(90deg, #22C55E 0%, #F59E0B 50%, #EF4444 100%)",
            }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[8px] text-muted-foreground">
          <span>$0</span>
          <span>$50M</span>
        </div>
      </div> */}
    </>
  )
}
