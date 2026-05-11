"use client"

import { cn } from "@/lib/utils"
import { CATEGORIES } from "@/lib/constants"

export function CategoryTabs({
  active,
  onChange,
}: {
  active: string
  onChange: (category: string) => void
}) {
  return (
    <div className="flex items-center gap-1">
      {CATEGORIES.map((cat) => {
        const isActive = cat === active
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap tracking-[0.5px]",
              isActive
                ? "bg-primary-tint-20 text-primary border border-primary-tint-40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {cat}
          </button>
        )
      })}
    </div>
  )
}
