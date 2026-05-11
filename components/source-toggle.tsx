"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

export type SourceOption =
  | { key: string; label: string; kind: "text" }
  | { key: string; label: string; kind: "icon"; icon: string; bg: string }

export const SOURCE_OPTIONS_ALL: readonly SourceOption[] = [
  { key: "All", label: "All", kind: "text" },
  { key: "Polymarket", label: "Polymarket", kind: "icon", icon: "/polymarket/logos/icon-white.svg", bg: "#2E5CFF" },
  { key: "Kalshi", label: "Kalshi", kind: "icon", icon: "/kalshi/Kalshi_idTPyBVKS1_0.svg", bg: "#00D26A" },
]

export const SOURCE_OPTIONS_POLY_KALSHI_LOWERCASE: readonly SourceOption[] = [
  { key: "polymarket", label: "Polymarket", kind: "icon", icon: "/polymarket/logos/icon-white.svg", bg: "#2E5CFF" },
  { key: "kalshi", label: "Kalshi", kind: "icon", icon: "/kalshi/Kalshi_idTPyBVKS1_0.svg", bg: "#00D26A" },
]

export function SourceToggle({
  value,
  onChange,
  options,
  className,
}: {
  value: string
  onChange: (v: string) => void
  options: readonly SourceOption[]
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Filter by source"
      className={cn("flex items-center gap-1 shrink-0", className)}
    >
      {options.map((opt) => {
        const isActive = value === opt.key
        const isText = opt.kind === "text"
        const isIcon = opt.kind === "icon"
        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => onChange(opt.key)}
            className={cn(
              "group flex h-8 items-center justify-center rounded-md border text-xs font-semibold transition-all",
              isText ? "px-2.5" : "w-8",
              isActive
                ? isText
                  ? "border-border bg-primary text-background"
                  : "border-transparent shadow-sm"
                : isText
                  ? "border-border bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary"
                  : "border-border bg-secondary hover:border-transparent hover:shadow-sm hover:bg-[var(--source-hover-bg)]"
            )}
            style={
              isActive && isIcon
                ? { backgroundColor: opt.bg }
                : !isActive && isIcon
                  ? ({ "--source-hover-bg": opt.bg } as React.CSSProperties)
                  : undefined
            }
          >
            {opt.kind === "text" ? (
              opt.label
            ) : (
              <Image
                src={opt.icon}
                alt=""
                width={20}
                height={20}
                unoptimized
                className={cn(
                  !isActive && opt.key.toLowerCase() === "kalshi" && "invert group-hover:invert-0"
                )}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
