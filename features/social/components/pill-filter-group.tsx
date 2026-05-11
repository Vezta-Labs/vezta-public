"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

interface PillOption {
  label: string
  value: string | number | null
}

interface PillFilterGroupProps {
  label: string
  options: PillOption[]
  value: string | number | null
  onChange: (value: string | number | null) => void
  showDirectionToggle?: boolean
  direction?: "gte" | "lte"
  onDirectionChange?: (dir: "gte" | "lte") => void
  showCustom?: boolean
}

export function PillFilterGroup({
  label,
  options,
  value,
  onChange,
  showDirectionToggle,
  direction = "gte",
  onDirectionChange,
  showCustom = true,
}: PillFilterGroupProps) {
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState("")

  const isCustomActive = value !== null && !options.some((o) => o.value === value)

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        {showDirectionToggle && onDirectionChange && (
          <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
            <button
              onClick={() => onDirectionChange("lte")}
              className={cn(
                "px-1 rounded transition-colors",
                direction === "lte" ? "text-foreground font-medium" : "hover:text-foreground",
              )}
            >
              &le;
            </button>
            <button
              onClick={() => onDirectionChange("gte")}
              className={cn(
                "px-1 rounded transition-colors",
                direction === "gte" ? "text-foreground font-medium" : "hover:text-foreground",
              )}
            >
              &ge;
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {options.map((opt) => (
          <button
            key={String(opt.value)}
            onClick={() => {
              setCustomOpen(false)
              onChange(opt.value)
            }}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm transition-colors border",
              value === opt.value
                ? "bg-foreground text-background border-foreground font-medium"
                : "border-border text-muted-foreground hover:text-foreground hover:border-border-hover",
            )}
          >
            {opt.label}
          </button>
        ))}
        {showCustom && (
          <>
            {customOpen || isCustomActive ? (
              <Input
                type="number"
                placeholder="Custom"
                value={isCustomActive ? String(value) : customValue}
                onChange={(e) => {
                  setCustomValue(e.target.value)
                  const num = parseFloat(e.target.value)
                  if (!isNaN(num)) onChange(num)
                }}
                className="w-24 h-8 text-sm"
                autoFocus
              />
            ) : (
              <button
                onClick={() => setCustomOpen(true)}
                className="px-3 py-1.5 rounded-md text-sm border border-border text-muted-foreground hover:text-foreground hover:border-border-hover transition-colors"
              >
                Custom
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
