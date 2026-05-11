"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function TradingPanelSkeleton() {
  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-card border-l border-border">
      {/* Header — Trade / Auto */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-border">
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-3.5 w-10 bg-secondary" />
            <span className="h-0.5 w-8 bg-primary/60" />
          </div>
          <div className="flex items-center gap-1.5 pb-2.5">
            <Skeleton className="h-3 w-8 bg-secondary" />
            <Skeleton className="h-3 w-9 rounded-sm bg-secondary" />
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 overflow-hidden">
      {/* Wallet Row */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <Skeleton className="h-3 w-[90px] bg-secondary" />
          <Skeleton className="h-3 w-3 rounded-sm bg-secondary" />
        </div>
        <Skeleton className="h-3.5 w-[60px] bg-secondary" />
      </div>

      {/* SOL gas row */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3.5 w-3.5 rounded-full bg-secondary" />
          <Skeleton className="h-3 w-[110px] bg-secondary" />
        </div>
        <Skeleton className="h-3 w-[70px] bg-secondary" />
      </div>

      {/* Buy / Sell Tabs */}
      <div className="flex px-4 pt-3">
        <div className="flex-1 py-2.5 border-b-2 border-success flex items-center justify-center bg-success/10">
          <Skeleton className="h-3.5 w-8 bg-success/30" />
        </div>
        <div className="flex-1 py-2.5 border-b-2 border-border flex items-center justify-center">
          <Skeleton className="h-3.5 w-8 bg-secondary" />
        </div>
      </div>

      {/* YES / NO outcome cards */}
      <div className="flex gap-2 px-4 pt-3">
        <div className="flex-1 flex items-center justify-between px-3 py-2.5 border border-success bg-success/10">
          <Skeleton className="h-3.5 w-8 bg-success/30" />
          <Skeleton className="h-3.5 w-8 bg-success/30" />
        </div>
        <div className="flex-1 flex items-center justify-between px-3 py-2.5 border border-border bg-[#0A0A0A]">
          <Skeleton className="h-3.5 w-8 bg-secondary" />
          <Skeleton className="h-3.5 w-8 bg-secondary" />
        </div>
      </div>

      {/* Market / Limit tabs + More */}
      <div className="flex items-end justify-between px-4 pt-3">
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-12 bg-secondary" />
            <span className="h-0.5 w-9 bg-primary/60" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-9 bg-secondary" />
            <span className="h-0.5 w-9 bg-transparent" />
          </div>
        </div>
        <div className="pb-1.5 flex items-center gap-1">
          <Skeleton className="h-3 w-9 bg-secondary" />
          <Skeleton className="h-3 w-3 bg-secondary" />
        </div>
      </div>

      {/* Field stack — Amount, Slider, Total */}
      <div className="flex flex-col gap-2 px-4 pt-3.5">
        {/* Amount field */}
        <div className="flex items-center justify-between bg-[#0A0A0A] border border-border px-3 h-11">
          <Skeleton className="h-3 w-12 bg-secondary" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-3.5 w-12 bg-secondary" />
            <Skeleton className="h-2.5 w-7 bg-secondary" />
          </div>
        </div>

        {/* Slider */}
        <div className="px-1 py-2">
          <div className="relative h-4 flex items-center">
            <div className="h-1 w-full rounded bg-secondary" />
            <div className="absolute left-0 h-3 w-3 rotate-45 bg-primary/40" />
          </div>
        </div>

        {/* Total field */}
        <div className="flex items-center justify-between bg-[#0A0A0A] border border-border px-3 h-11">
          <Skeleton className="h-3 w-10 bg-secondary" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-3.5 w-10 bg-secondary" />
            <Skeleton className="h-2.5 w-9 bg-secondary" />
          </div>
        </div>
      </div>

      {/* Info block — Available / Max Buy / Est. Fee */}
      <div className="flex flex-col gap-1.5 px-4 pt-3.5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-2.5 w-14 bg-secondary" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-2.5 w-12 bg-secondary" />
            <Skeleton className="h-2.5 w-10 bg-secondary" />
            <Skeleton className="h-3.5 w-3.5 rounded-full bg-secondary" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-2.5 w-14 bg-secondary" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-2.5 w-12 bg-secondary" />
            <Skeleton className="h-2.5 w-12 bg-secondary" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-2.5 w-20 bg-secondary" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-2.5 w-10 bg-secondary" />
            <Skeleton className="h-2.5 w-10 bg-secondary" />
          </div>
        </div>
      </div>

      {/* If You Win box */}
      <div className="px-4 pt-2.5">
        <div className="flex flex-col gap-1.5 bg-[#0A0A0A] border border-border px-3 py-2.5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-2.5 w-16 bg-secondary" />
            <Skeleton className="h-2.5 w-10 bg-secondary" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-2.5 w-20 bg-secondary" />
            <Skeleton className="h-2.5 w-12 bg-secondary" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-2.5 w-12 bg-secondary" />
            <Skeleton className="h-2.5 w-20 bg-secondary" />
          </div>
        </div>
      </div>

      {/* Submit button */}
      <div className="px-4 pt-3.5">
        <Skeleton className="h-12 w-full bg-secondary" />
      </div>

      {/* Take Profit / Stop Loss row */}
      <div className="flex items-center justify-between px-4 py-3 mt-1">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3.5 w-3.5 rounded-sm bg-secondary" />
          <Skeleton className="h-3 w-[140px] bg-secondary" />
        </div>
        <Skeleton className="h-3 w-3 bg-secondary" />
      </div>

      {/* Routing footer */}
      <div className="flex flex-col items-center gap-1 border-t border-border px-4 py-2.5">
        <Skeleton className="h-2.5 w-[120px] bg-secondary" />
      </div>

      {/* Advanced Settings header */}
      <div className="border-t border-border">
        <div className="w-full flex items-center justify-between px-4 py-3">
          <Skeleton className="h-3 w-[120px] bg-secondary" />
          <Skeleton className="h-3 w-3 bg-secondary" />
        </div>
      </div>
      </div>
    </div>
  )
}
