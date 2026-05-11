"use client"

import { useMemo, useState } from "react"
import { Loader2, X } from "lucide-react"
import type { OrderHistoryItem } from "@/lib/types"
import { formatUsdExact, formatPrice, timeAgo, cn, formatSide } from "@/lib/utils"
import { useGetOrderHistory } from "@/lib/api/gen/hooks/portfolioController"
import { useCancelOrder } from "@/lib/api/gen/hooks/tradingController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { handleApiError } from "@/lib/api/errors"
import { useSort, SortHeader } from "./use-sort"

type SortKey = "side" | "type" | "amount" | "price" | "total" | "createdAt"

const accessor = (o: OrderHistoryItem, key: SortKey): number | string => {
  switch (key) {
    case "side": return o.side
    case "type": return o.type
    case "amount": return o.amount
    case "price": return o.price
    case "total": return o.total
    case "createdAt": return new Date(o.createdAt).getTime()
  }
}

export function OpenOrdersTab({
  marketId,
  isShortDuration = false,
}: {
  marketId: string
  isShortDuration?: boolean
}) {
  const { data: ordersData, isLoading } = useGetOrderHistory({ status: 'pending', marketId })
  const cancelMutation = useCancelOrder()
  const queryClient = useQueryClient()
  const [cancellingIds, setCancellingIds] = useState<Set<string>>(new Set())
  const { sortKey, sortDir, toggle, sorted } = useSort<SortKey>("createdAt", "desc")

  const orders: OrderHistoryItem[] = useMemo(() => {
    if (!ordersData?.orders) return []
    return ordersData.orders.map((o: any) => ({
      id: o.id,
      marketId: o.marketId,
      marketTitle: o.marketTitle,
      marketImageUrl: o.marketImageUrl,
      marketSlug: o.marketSlug,
      side: o.side,
      type: o.type,
      action: o.action ?? 'buy',
      amount: o.amount ?? 0,
      price: o.price ?? 0,
      total: o.total ?? 0,
      status: o.status,
      source: o.source as 'polymarket' | 'kalshi',
      chain: o.chain as 'polygon' | 'solana',
      createdAt: o.createdAt,
      txHash: o.txHash,
    }))
  }, [ordersData])

  const sortedItems = useMemo(
    () => sorted(orders, accessor),
    [orders, sortKey, sortDir]
  )

  const handleCancel = async (orderId: string) => {
    setCancellingIds((prev) => new Set(prev).add(orderId))
    try {
      await cancelMutation.mutateAsync({ id: orderId })
      toast.success("Order cancelled")
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/orders' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/positions' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/summary' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/wallet/sub-wallets' }] })
    } catch (error) {
      handleApiError(error)
    } finally {
      setCancellingIds((prev) => {
        const next = new Set(prev)
        next.delete(orderId)
        return next
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (sortedItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
        <div className="text-sm">No open orders</div>
        <div className="text-xs">Place a limit order to see it here</div>
      </div>
    )
  }

  const hp = { currentKey: sortKey, currentDir: sortDir, onSort: toggle }

  return (
    <div className="overflow-auto h-full">
      {/* Summary bar */}
      <div className="flex items-center gap-6 px-4 py-3 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Open Orders:</span>
          <span className="text-xs font-[family-name:var(--font-mono)] text-foreground font-medium">
            {sortedItems.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Total Value:</span>
          <span className="text-xs font-[family-name:var(--font-mono)] text-foreground font-medium">
            {formatUsdExact(sortedItems.reduce((sum, o) => sum + o.total, 0))}
          </span>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead className="sticky top-0 bg-background z-10">
          <tr>
            <SortHeader label="Side" sortKey="side" {...hp} align="left" />
            <SortHeader label="Type" sortKey="type" {...hp} align="left" />
            <SortHeader label="Shares" sortKey="amount" {...hp} />
            <SortHeader label="Limit Price" sortKey="price" {...hp} />
            <SortHeader label="Total" sortKey="total" {...hp} />
            <SortHeader label="Placed" sortKey="createdAt" {...hp} />
            <th className="px-2 py-1.5 text-center font-medium text-muted-foreground uppercase tracking-wider">Action</th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((order) => {
            const isCancelling = cancellingIds.has(order.id)
            return (
              <tr
                key={order.id}
                className={cn(
                  "border-b border-border/50 transition-colors",
                  isCancelling ? "opacity-60" : "hover:bg-secondary/50"
                )}
              >
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      "uppercase font-semibold text-xs px-2 py-0.5 rounded",
                      order.side === "yes"
                        ? "text-success bg-success/10"
                        : "text-destructive bg-destructive/10"
                    )}
                  >
                    {formatSide(order.side, isShortDuration)}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span className="text-muted-foreground capitalize font-medium">
                    {order.type}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {order.amount.toLocaleString()}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatPrice(order.price)}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatUsdExact(order.total)}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-muted-foreground">
                  {timeAgo(order.createdAt)}
                </td>
                <td className="px-3 py-2 text-center">
                  {isCancelling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground mx-auto" />
                  ) : (
                    <button
                      onClick={() => handleCancel(order.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive hover:text-destructive/80 transition-colors px-2 py-0.5 rounded hover:bg-destructive/10"
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
