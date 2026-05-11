"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function CardSkeleton({ items = 3 }: { items?: number }) {
  return (
    <div className="w-full bg-card border border-border rounded-lg p-5 space-y-4">
      <div className="text-sm font-bold text-muted-foreground">Card Loading</div>
      <div className="space-y-0">
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className={`flex items-center gap-3 py-3 ${i !== items - 1 ? 'border-b border-border' : ''}`}>
            <Skeleton className="h-10 w-10 rounded-full shrink-0 bg-secondary" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-[180px] bg-secondary" />
              <Skeleton className="h-2.5 w-[120px] bg-secondary" />
            </div>
            <div className="flex flex-col items-end gap-2">
              <Skeleton className="h-4 w-[70px] bg-secondary" />
              <Skeleton className="h-7 w-[80px] bg-secondary" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
