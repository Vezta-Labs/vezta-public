"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function InfoSidebarSkeleton() {
  return (
    <div className="h-full bg-background border-r border-border p-5 space-y-6">
      {/* YES / NO prices */}
      <div className="space-y-4">
        <div className="flex items-center gap-6">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-2.5 w-8 bg-secondary" />
            <Skeleton className="h-8 w-[72px] bg-secondary" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-2.5 w-8 bg-secondary" />
            <Skeleton className="h-8 w-[72px] bg-secondary" />
          </div>
        </div>
        {/* 24h change badge */}
        <Skeleton className="h-6 w-[100px] rounded-md bg-secondary" />
      </div>

      <div className="h-[1px] bg-border" />

      {/* Performance section */}
      <div className="space-y-3">
        <Skeleton className="h-2.5 w-[80px] bg-secondary" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5 p-2 rounded-md bg-secondary/50">
              <Skeleton className="h-2 w-6 bg-secondary" />
              <Skeleton className="h-3.5 w-10 bg-secondary" />
            </div>
          ))}
        </div>
      </div>

      <div className="h-[1px] bg-border" />

      {/* Market metrics rows */}
      <div className="space-y-3">
        <Skeleton className="h-2.5 w-[100px] bg-secondary" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-2">
            <Skeleton className="h-3 w-[80px] bg-secondary" />
            <Skeleton className="h-3 w-[60px] bg-secondary" />
          </div>
        ))}
      </div>

      <div className="h-[1px] bg-border" />

      {/* Activity summary */}
      <div className="space-y-3">
        <Skeleton className="h-2.5 w-[110px] bg-secondary" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <Skeleton className="h-7 w-7 rounded-full bg-secondary" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-[140px] bg-secondary" />
              <Skeleton className="h-2.5 w-[90px] bg-secondary" />
            </div>
          </div>
        ))}
      </div>

      <div className="h-[1px] bg-border" />

      {/* Market info */}
      <div className="space-y-3">
        <Skeleton className="h-2.5 w-[90px] bg-secondary" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-2">
            <Skeleton className="h-3 w-[70px] bg-secondary" />
            <Skeleton className="h-3 w-[90px] bg-secondary" />
          </div>
        ))}
      </div>
    </div>
  )
}
