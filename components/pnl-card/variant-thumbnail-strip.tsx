"use client"

import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricVariant } from "@/lib/share-card/variants"
import type { SnapshotEntry } from "./use-card-snapshots"

interface VariantThumbnailStripProps {
  variants: readonly MetricVariant[]
  snapshots: Map<string, SnapshotEntry>
  activeVariantId: string
  onSelect: (variantId: string) => void
}

/**
 * Horizontal row of 96×54 thumbnails — one per variant. Shows a loader
 * placeholder while the snapshot is still rendering.
 */
export function VariantThumbnailStrip({
  variants,
  snapshots,
  activeVariantId,
  onSelect,
}: VariantThumbnailStripProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {variants.map((variant) => {
        const snap = snapshots.get(variant.id)
        const active = variant.id === activeVariantId
        return (
          <button
            key={variant.id}
            type="button"
            onClick={() => onSelect(variant.id)}
            className={cn(
              "flex shrink-0 flex-col items-center gap-1.5 focus:outline-none",
            )}
            aria-pressed={active}
            aria-label={`Select ${variant.label} variant`}
          >
            <div
              className={cn(
                "relative flex h-[54px] w-[96px] items-center justify-center overflow-hidden border bg-black/40 transition-colors",
                active ? "border-primary" : "border-border hover:border-muted-foreground",
              )}
            >
              {snap?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={snap.url}
                  alt={`${variant.label} thumbnail`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              )}
            </div>
            <span
              className={cn(
                "text-[10px] font-medium uppercase tracking-[1px]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {variant.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
