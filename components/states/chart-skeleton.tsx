"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function ChartSkeleton() {
  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-background">
      {/* Toolbar */}
      <div className="flex items-center h-10 border-b border-border bg-background shrink-0">
        <div className="flex-1 min-w-0 overflow-hidden">
          <div className="flex items-center gap-1 px-3">
            {/* MARKET / EVENT / DEPTH segmented control */}
            <div className="flex items-center bg-secondary rounded-md border border-border p-0.5 mr-1.5 shrink-0 gap-0.5">
              <Skeleton className="h-6 w-[64px] rounded bg-[#262626]" />
              <Skeleton className="h-6 w-[60px] rounded bg-[#262626]" />
              <Skeleton className="h-6 w-[64px] rounded bg-[#262626]" />
            </div>
            <div className="w-px h-5 bg-border shrink-0" />
            {/* Timeframe pill */}
            <Skeleton className="h-6 w-12 rounded bg-secondary shrink-0" />
            <div className="w-px h-5 bg-border shrink-0" />
            {/* Chart type / Indicators / Bubbles */}
            <Skeleton className="h-7 w-[68px] rounded-md bg-secondary shrink-0" />
            <Skeleton className="h-7 w-[88px] rounded-md bg-secondary shrink-0" />
            <Skeleton className="h-7 w-[78px] rounded-md bg-secondary shrink-0" />
          </div>
        </div>
        {/* Screenshot / Fullscreen */}
        <div className="flex items-center gap-1 px-2 shrink-0">
          <Skeleton className="h-7 w-7 rounded bg-secondary" />
          <Skeleton className="h-7 w-7 rounded bg-secondary" />
        </div>
      </div>

      {/* Chart area */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden p-5">
        <div className="flex flex-col justify-between h-full py-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-[1px] w-full bg-border" />
          ))}
        </div>
        <div
          className="absolute inset-x-5 bottom-5 top-5 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(26,26,26,0) 0%, rgba(26,26,26,0.35) 60%, rgba(26,26,26,0.55) 100%)",
            maskImage:
              "linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0) 100%)",
          }}
        />
      </div>
    </div>
  )
}
