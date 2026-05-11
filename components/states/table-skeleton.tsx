"use client"

import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface SkeletonColumn {
  label: string
  width?: string
  align?: "left" | "right"
  hideClass?: string
  /** Render a small square skeleton instead of a bar (e.g. for icons/images) */
  icon?: boolean
}

const DEFAULT_COLUMNS: SkeletonColumn[] = [
  { label: "Market", align: "left" },
  { label: "Price", width: "80px", align: "right" },
  { label: "Volume", width: "80px", align: "right" },
  { label: "Change", width: "70px", align: "right" },
]

export const MARKET_SKELETON_COLUMNS: SkeletonColumn[] = [
  { label: "", width: "40px", align: "left", icon: true },
  { label: "Market", align: "left" },
  { label: "Price", width: "140px", align: "right" },
  { label: "Prob (%)", width: "80px", align: "right", hideClass: "hidden @min-[600px]:table-cell" },
  { label: "Volume 24h", width: "120px", align: "right", hideClass: "hidden @min-[500px]:table-cell" },
  { label: "24h Change", width: "110px", align: "right", hideClass: "hidden @min-[700px]:table-cell" },
  { label: "Liquidity", width: "120px", align: "right", hideClass: "hidden @min-[850px]:table-cell" },
  { label: "Age", width: "70px", align: "right", hideClass: "hidden @min-[950px]:table-cell" },
  { label: "Closing In", width: "100px", align: "right", hideClass: "hidden @min-[1050px]:table-cell" },
  { label: "Chart", width: "180px", align: "left", hideClass: "hidden @min-[1200px]:table-cell" },
  { label: "Action", width: "80px", align: "right", hideClass: "hidden @min-[1350px]:table-cell" },
]

/** Loading state that mirrors `TraderListTable` layout (table, columns, responsive hides). */
export function LeaderboardTableSkeleton({ rows = 10 }: { rows?: number }) {
  const th = "h-9 px-1.5 text-xs font-medium tracking-wide text-muted-foreground"
  return (
    <div className="flex w-full flex-col">
      <div className="w-full overflow-hidden rounded-md border border-border">
        <Table className="w-full">
          <TableHeader>
            <TableRow className="h-9 border-border hover:bg-transparent">
              <TableHead className={cn(th, "w-[42px]")} aria-hidden />
              <TableHead className={th}>Name</TableHead>
              <TableHead className={cn(th, "text-right")}>Win Rate</TableHead>
              <TableHead className={cn(th, "text-right")}>Avg Entry</TableHead>
              <TableHead className={cn(th, "hidden text-right lg:table-cell")}>Avg Trade</TableHead>
              <TableHead className={cn(th, "hidden text-right lg:table-cell")}>Sharpe</TableHead>
              <TableHead className={cn(th, "text-right")}>Trades</TableHead>
              <TableHead className={cn(th, "text-right")}>Pnl %</TableHead>
              <TableHead className={cn(th, "hidden text-right lg:table-cell")}>Volume</TableHead>
              <TableHead className={cn(th, "text-right")}>Abs PNL</TableHead>
              <TableHead className="h-9 w-[36px] px-1.5" aria-hidden />
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rows }).map((_, i) => (
              <TableRow key={i} className="min-h-[56px] border-border hover:bg-secondary/50">
                <TableCell className="px-1.5 py-2 align-middle">
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-3 w-4 rounded bg-secondary" />
                    <Skeleton className="h-3 w-3 rounded-sm bg-secondary" />
                  </div>
                </TableCell>
                <TableCell className="px-1.5 py-2 align-middle">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-full bg-secondary" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <Skeleton className="h-3.5 max-w-[140px] bg-secondary" />
                      <div className="inline-flex max-w-full items-center gap-1">
                        <Skeleton className="h-3 w-20 bg-secondary" />
                        <Skeleton className="h-6 w-6 shrink-0 rounded-md bg-secondary" />
                      </div>
                    </div>
                  </div>
                </TableCell>
                {["w-11", "w-10", "w-12", "w-10", "w-10", "w-12", "w-14", "w-14", "w-14"].map((w, j) => (
                  <TableCell
                    key={j}
                    className={cn(
                      "px-1.5 py-2 text-right align-middle",
                      (j === 2 || j === 3 || j === 6) && "hidden lg:table-cell",
                    )}
                  >
                    <div className="flex justify-end">
                      <Skeleton className={cn("h-3.5 bg-secondary", w)} />
                    </div>
                  </TableCell>
                ))}
                <TableCell className="w-[36px] px-1.5 py-2 align-middle">
                  <Skeleton className="mx-auto h-6 w-6 rounded-md bg-secondary" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function TableSkeleton({
  rows = 5,
  columns,
}: {
  rows?: number
  columns?: SkeletonColumn[]
}) {
  const cols = columns ?? DEFAULT_COLUMNS

  return (
    <div className="w-full bg-card border border-border rounded-lg p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        {cols.map((col, i) => (
          <div
            key={i}
            className={cn(
              "text-[11px] font-medium text-muted-foreground font-mono uppercase tracking-wider",
              i === 1 && "flex-1",
              col.align === "right" && "text-right",
              col.hideClass,
            )}
            style={col.width ? { width: col.width, minWidth: col.width } : undefined}
          >
            {col.label}
          </div>
        ))}
      </div>
      {/* Rows */}
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-2 py-2">
            {cols.map((col, j) => {
              // First column with icon: show square skeleton
              if (col.icon) {
                return (
                  <div
                    key={j}
                    className={cn(col.hideClass)}
                    style={col.width ? { width: col.width, minWidth: col.width } : undefined}
                  >
                    <Skeleton className="h-8 w-8 rounded-sm bg-secondary" />
                  </div>
                )
              }
              // "Market"/"Name" flex column: image + text bar
              if (j === 1) {
                return (
                  <div key={j} className={cn("flex-1 flex items-center gap-3", col.hideClass)}>
                    <Skeleton className="h-8 w-8 rounded-sm bg-secondary shrink-0" />
                    <Skeleton className="h-3.5 w-full max-w-[180px] bg-secondary" />
                  </div>
                )
              }
              // Chart column: wider bar
              if (col.label === "Chart") {
                return (
                  <div
                    key={j}
                    className={cn(col.hideClass)}
                    style={col.width ? { width: col.width, minWidth: col.width } : undefined}
                  >
                    <Skeleton className="h-6 w-full bg-secondary rounded-sm" />
                  </div>
                )
              }
              // Regular data column
              return (
                <div
                  key={j}
                  className={cn(
                    col.align === "right" && "flex justify-end",
                    col.hideClass,
                  )}
                  style={col.width ? { width: col.width, minWidth: col.width } : undefined}
                >
                  <Skeleton className="h-3.5 w-[70%] bg-secondary" />
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
