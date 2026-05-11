"use client"

import { cn } from "@/lib/utils"
import { VOLUME_FILTERS } from "@/lib/constants"

export function VolumeFilter({
  active,
  onChange,
}: {
  active: string
  onChange: (filter: string) => void
}) {
  return (
    <div className="flex items-center gap-1">
      {VOLUME_FILTERS.map((filter) => {
        const isActive = filter === active
        return (
          <button
            key={filter}
            onClick={() => onChange(filter)}
            className={cn(
              "px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap tracking-[0.5px]",
              isActive
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground border border-border"
            )}
          >
            {filter}
          </button>
        )
      })}
    </div>
  )
}
