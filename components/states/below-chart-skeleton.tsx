"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function BelowChartSkeleton() {
  return (
    <div className="flex flex-col h-full min-w-0">
      {/* Tab bar — Activity / Positions / Open Orders / Order History / Top Traders / Holders / Comments / News / Related */}
      <div className="flex items-center gap-1 border-b border-border px-5 shrink-0 h-12">
        {[78, 90, 110, 110, 100, 80, 100, 70, 130].map((w, i) => (
          <div key={i} className="flex items-center gap-2 px-4 h-full">
            <Skeleton className="h-3.5 w-3.5 rounded bg-secondary" />
            <Skeleton className="h-3 bg-secondary" style={{ width: w }} />
          </div>
        ))}
      </div>

      {/* Filter row — pills + stats + search */}
      <div className="flex items-center gap-4 px-3 py-2 border-b border-border/50 shrink-0">
        <div className="flex items-center gap-0.5">
          {["All", "Buys", "Sells", "Large"].map((_, i) => (
            <Skeleton
              key={i}
              className="h-6 rounded bg-secondary"
              style={{ width: 36 + (i % 2) * 12 }}
            />
          ))}
        </div>
        <div className="flex items-center gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Skeleton className="h-2.5 w-12 bg-secondary" />
              <Skeleton className="h-2.5 w-14 bg-secondary" />
            </div>
          ))}
        </div>
        <Skeleton className="h-7 w-[200px] rounded ml-auto bg-secondary" />
      </div>

      {/* Table header */}
      <div className="flex items-center gap-4 px-3 py-2 border-b border-border/50 shrink-0">
        <Skeleton className="h-2.5 w-10 bg-secondary" />
        <Skeleton className="h-2.5 w-10 bg-secondary" />
        <Skeleton className="h-2.5 w-10 bg-secondary" />
        <div className="flex-1" />
        <Skeleton className="h-2.5 w-12 bg-secondary" />
        <Skeleton className="h-2.5 w-12 bg-secondary" />
        <Skeleton className="h-2.5 w-14 bg-secondary" />
      </div>

      {/* Table rows */}
      <div className="flex-1 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-3 py-2 border-b border-border/50">
            <Skeleton className="h-3 w-12 bg-secondary" />
            <Skeleton className="h-3 w-10 bg-secondary" />
            <Skeleton className="h-3 w-10 bg-secondary" />
            <div className="flex-1" />
            <Skeleton className="h-3 w-14 bg-secondary" />
            <Skeleton className="h-3 w-12 bg-secondary" />
            <Skeleton className="h-3 w-16 bg-secondary" />
          </div>
        ))}
      </div>
    </div>
  )
}
