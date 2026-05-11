"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useGetCopyHistory } from "@/lib/api/gen/hooks/copyTradeController/useGetCopyHistory"
import { TableSkeleton } from "@/components/states/table-skeleton"
import { mockCopyTradeHistory } from "../data/copy-trade-data"

interface CopyTradeHistoryProps {
  subscriptionId?: string
}

export function CopyTradeHistory({ subscriptionId }: CopyTradeHistoryProps) {
  const [page, setPage] = useState(1)
  const limit = 10

  const { data, isLoading, error } = useGetCopyHistory(
    subscriptionId ?? "",
    { page, limit },
    { query: { enabled: !!subscriptionId } },
  )

  const history = data?.history
  const items = history ?? mockCopyTradeHistory
  const total = data?.total ?? mockCopyTradeHistory.length
  const totalPages = Math.ceil(total / limit)

  return (
    <div>
      <h2 className="text-sm font-semibold mb-3">Copy Trade History</h2>
      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <div className="text-sm text-destructive">Failed to load history</div>
      ) : (
        <>
          <div className="border border-border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-xs text-muted-foreground">Date</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Market</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Side</TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">Amount</TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">Price</TableHead>
                  <TableHead className="text-xs text-muted-foreground text-right">PnL</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                      No trade history yet
                    </TableCell>
                  </TableRow>
                ) : items.map((item) => {
                  const isApiItem = "copiedAt" in item
                  const date = new Date(isApiItem ? (item as any).copiedAt : (item as any).date)
                  const amount = typeof item.amount === "string" ? parseFloat(item.amount) : item.amount
                  const price = typeof item.price === "string" ? parseFloat(item.price) : item.price
                  const pnl = typeof item.pnl === "object" ? Number(item.pnl) || 0 : typeof item.pnl === "string" ? parseFloat(item.pnl) : item.pnl ?? 0
                  const pnlPositive = pnl >= 0
                  return (
                    <TableRow key={item.id} className="border-border hover:bg-secondary/50">
                      <TableCell className="text-sm text-muted-foreground font-mono">
                        {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm max-w-[250px] truncate">{item.marketTitle}</div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs font-mono uppercase",
                            item.side === "yes"
                              ? "border-success/30 text-success bg-success/10"
                              : "border-destructive/30 text-destructive bg-destructive/10"
                          )}
                        >
                          {item.side}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        ${amount}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {(price * 100).toFixed(1)}&cent;
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>
                          {pnlPositive ? "+" : ""}${Math.abs(pnl)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {isApiItem ? (item as any).status : (item as any).sourceTrader}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-muted-foreground">
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
