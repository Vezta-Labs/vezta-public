"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function OrderBookSkeleton() {
  return (
    <div className="h-full flex flex-col border-l border-border bg-background min-w-[200px]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 h-10 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-[68px] bg-secondary" />
          <Skeleton className="h-2.5 w-[36px] bg-secondary" />
        </div>
        <Skeleton className="h-6 w-[52px] rounded bg-secondary" />
      </div>

      {/* Bid/Ask ratio bar */}
      <div className="px-3 py-2 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <Skeleton className="h-2.5 w-7 bg-secondary shrink-0" />
          <div className="flex-1 h-2 rounded-full overflow-hidden flex bg-secondary">
            <div className="h-full bg-success/40 w-1/2" />
            <div className="h-full bg-destructive/40 w-1/2" />
          </div>
          <Skeleton className="h-2.5 w-7 bg-secondary shrink-0" />
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-3 px-3 py-1.5 gap-2 border-b border-border/50 shrink-0">
        <Skeleton className="h-2 w-12 bg-secondary" />
        <Skeleton className="h-2 w-10 bg-secondary justify-self-end" />
        <Skeleton className="h-2 w-14 bg-secondary justify-self-end" />
      </div>

      {/* Asks (sells) */}
      <div className="flex-1 flex flex-col justify-end overflow-hidden min-h-0">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={`ask-${i}`}
            className="grid grid-cols-3 px-3 py-[3px] gap-2 relative"
          >
            <div
              className="absolute inset-0 bg-destructive/10 pointer-events-none"
              style={{ width: `${20 + i * 10}%` }}
            />
            <Skeleton className="h-2.5 w-10 bg-secondary relative z-10" />
            <Skeleton className="h-2.5 w-12 bg-secondary justify-self-end relative z-10" />
            <Skeleton className="h-2.5 w-14 bg-secondary justify-self-end relative z-10" />
          </div>
        ))}
      </div>

      {/* Spread divider */}
      <div className="flex items-center justify-between px-3 py-1.5 border-y border-border/50 shrink-0 bg-secondary/20">
        <Skeleton className="h-2.5 w-[42px] bg-secondary" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-2.5 w-8 bg-secondary" />
          <Skeleton className="h-2.5 w-10 bg-secondary" />
        </div>
      </div>

      {/* Bids (buys) */}
      <div className="flex-1 overflow-hidden min-h-0">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={`bid-${i}`}
            className="grid grid-cols-3 px-3 py-[3px] gap-2 relative"
          >
            <div
              className="absolute inset-0 bg-success/10 pointer-events-none"
              style={{ width: `${90 - i * 10}%` }}
            />
            <Skeleton className="h-2.5 w-10 bg-secondary relative z-10" />
            <Skeleton className="h-2.5 w-12 bg-secondary justify-self-end relative z-10" />
            <Skeleton className="h-2.5 w-14 bg-secondary justify-self-end relative z-10" />
          </div>
        ))}
      </div>
    </div>
  )
}
