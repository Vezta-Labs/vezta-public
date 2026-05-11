import { Skeleton } from "@/components/ui/skeleton"

export default function TerminalLoading() {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Upper section: Chart + Orderbook */}
      <div className="flex flex-1 min-h-0 border-b border-border">
        {/* Left: Chart area */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-border">
          <div className="h-[60px] border-b border-border px-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
          <div className="flex-1 p-6 flex flex-col gap-6">
            <Skeleton className="h-[40%] w-full rounded-xl" />
            <div className="flex-1 grid grid-cols-2 gap-6">
              <Skeleton className="h-full w-full rounded-xl" />
              <Skeleton className="h-full w-full rounded-xl" />
            </div>
          </div>
        </div>
        
        {/* Right: Orderbook sidebar */}
        <div className="w-[320px] hidden xl:flex flex-col">
          <div className="h-12 border-b border-border flex items-center px-4">
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex-1 p-4 flex flex-col gap-2">
            {Array.from({ length: 15 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        </div>
      </div>

      {/* Lower section: Trading panel / Active orders */}
      <div className="h-[30%] min-h-[240px] flex">
        <div className="flex-1 border-r border-border">
          <div className="h-10 border-b border-border px-4 flex items-center gap-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="p-4 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        </div>
        <div className="w-[320px] hidden xl:block p-6">
          <div className="space-y-6">
            <Skeleton className="h-10 w-full rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-12 w-full rounded" />
            </div>
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}
