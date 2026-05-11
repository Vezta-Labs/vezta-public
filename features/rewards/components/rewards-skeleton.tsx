"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function RewardsSkeleton() {
  return (
    <div className="w-full min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64 bg-secondary" />
        <Skeleton className="h-4 w-96 bg-secondary" />
      </div>
      <Skeleton className="h-10 w-80 bg-secondary" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="col-span-1 lg:col-span-8 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-48 bg-secondary rounded-sm" />
            <Skeleton className="h-48 bg-secondary rounded-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-20 bg-secondary rounded-sm" />
            <Skeleton className="h-20 bg-secondary rounded-sm" />
          </div>
          <Skeleton className="h-64 bg-secondary rounded-sm" />
        </div>
        <div className="col-span-1 lg:col-span-4 space-y-6">
          <Skeleton className="h-32 bg-secondary rounded-sm" />
          <Skeleton className="h-32 bg-secondary rounded-sm" />
          <Skeleton className="h-48 bg-secondary rounded-sm" />
        </div>
      </div>
    </div>
  )
}
