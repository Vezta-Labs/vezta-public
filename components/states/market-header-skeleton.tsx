"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function MarketHeaderSkeleton() {
  return (
    <div className="h-[52px] bg-background border-b border-border flex items-center px-4 gap-4 shrink-0">
      {/* Left: Back + Avatar + Title */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Skeleton className="h-8 w-8 rounded-md bg-secondary shrink-0" />
        <div className="relative shrink-0">
          <Skeleton className="h-10 w-10 rounded-md bg-secondary" />
          <div className="absolute -bottom-1 -right-1">
            <Skeleton className="h-[18px] w-[18px] rounded-[4px] bg-secondary" />
          </div>
        </div>
        <Skeleton className="h-4 w-[280px] max-w-full bg-secondary" />
      </div>

      {/* Center stats (right-aligned, hidden on small screens) */}
      <div className="hidden lg:flex items-center gap-6 shrink-0">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <Skeleton className="h-2.5 w-12 bg-secondary" />
            <Skeleton className="h-3.5 w-16 bg-secondary" />
          </div>
        ))}
      </div>

      {/* Right action buttons */}
      <div className="flex items-center gap-2 shrink-0">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-9 rounded-md bg-secondary" />
        ))}
      </div>
    </div>
  )
}
