"use client"

import { useMemo, useState } from "react"
import { Copy, Loader2, X } from "lucide-react"
import type { OrderHistoryItem } from "@/lib/types"
import { formatUsdExact, formatPrice, timeAgo, cn, getExplorerTxUrl, formatSide } from "@/lib/utils"
import { useGetOrderHistory } from "@/lib/api/gen/hooks/portfolioController"
import { useCancelOrder } from "@/lib/api/gen/hooks/tradingController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { handleApiError } from "@/lib/api/errors"
import { useSort, SortHeader } from "./use-sort"

const statusStyles: Record<string, string> = {
  filled: "text-success bg-success/10",
  cancelled: "text-muted-foreground bg-secondary",
  pending: "text-yellow-400 bg-yellow-400/10",
}

type SortKey = "action" | "side" | "type" | "amount" | "price" | "total" | "status" | "createdAt"

const accessor = (o: OrderHistoryItem, key: SortKey): number | string => {
  switch (key) {
    case "action": return o.action ?? "buy"
    case "side": return o.side
    case "type": return o.type
    case "amount": return o.amount
    case "price": return o.price
    case "total": return o.total
    case "status": return o.status
    case "createdAt": return new Date(o.createdAt).getTime()
  }
}

export function OrderHistoryTab({
  marketId,
  isShortDuration = false,
}: {
  marketId: string
  isShortDuration?: boolean
}) {
  const { data: ordersData, isLoading } = useGetOrderHistory({ marketId })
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
      status: o.status ?? 'unknown',
      source: o.source as 'polymarket' | 'kalshi',
      chain: o.chain as 'polygon' | 'solana',
      createdAt: o.createdAt,
      txHash: o.txHash,
    }))
  }, [ordersData])

  const sortedOrders = useMemo(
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

  if (sortedOrders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
        <div className="text-sm">No order history</div>
        <div className="text-xs">Completed orders will appear here</div>
      </div>
    )
  }

  const filledOrders = orders.filter((o) => o.status === "filled")
  const cancelledOrders = orders.filter((o) => o.status === "cancelled")
  const pendingOrders = orders.filter((o) => o.status === "pending")
  const totalFilled = filledOrders.reduce((sum, o) => sum + o.total, 0)

  const hp = { currentKey: sortKey, currentDir: sortDir, onSort: toggle }

  return (
    <div className="overflow-auto h-full">
      {/* Summary bar */}
      <div className="flex items-center gap-6 px-4 py-3 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Filled:</span>
          <span className="text-xs font-[family-name:var(--font-mono)] text-success font-medium">
            {filledOrders.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Cancelled:</span>
          <span className="text-xs font-[family-name:var(--font-mono)] text-muted-foreground font-medium">
            {cancelledOrders.length}
          </span>
        </div>
        {pendingOrders.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Pending:</span>
            <span className="text-xs font-[family-name:var(--font-mono)] text-yellow-400 font-medium">
              {pendingOrders.length}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Total Volume:</span>
          <span className="text-xs font-[family-name:var(--font-mono)] text-foreground font-medium">
            {formatUsdExact(totalFilled)}
          </span>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead className="sticky top-0 bg-background z-10">
          <tr>
            <SortHeader label="Action" sortKey="action" {...hp} align="left" className="w-[70px]" />
            <SortHeader label="Side" sortKey="side" {...hp} align="left" className="w-[70px]" />
            <SortHeader label="Type" sortKey="type" {...hp} align="left" className="w-[70px]" />
            <SortHeader label="Shares" sortKey="amount" {...hp} className="w-[90px]" />
            <SortHeader label="Price" sortKey="price" {...hp} className="w-[80px]" />
            <SortHeader label="Total" sortKey="total" {...hp} className="w-[90px]" />
            <SortHeader label="Status" sortKey="status" {...hp} align="center" className="w-[80px]" />
            <SortHeader label="Time" sortKey="createdAt" {...hp} className="w-[100px]" />
            <th className="px-2 py-1.5 text-right font-medium text-muted-foreground uppercase tracking-wider w-[90px]">Tx</th>
          </tr>
        </thead>
        <tbody>
          {sortedOrders.map((order) => {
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
                      (order.action ?? "buy") === "buy"
                        ? "text-success bg-success/10"
                        : "text-destructive bg-destructive/10"
                    )}
                  >
                    {order.action ?? "buy"}
                  </span>
                </td>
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
                <td className="px-3 py-2 text-center">
                  {order.status === "pending" ? (
                    isCancelling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-yellow-400 mx-auto" />
                    ) : (
                      <div className="flex items-center justify-center gap-1">
                        <span
                          className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase text-yellow-400 bg-yellow-400/10"
                        >
                          pending
                        </span>
                        <button
                          onClick={() => handleCancel(order.id)}
                          className="inline-flex items-center gap-0.5 text-[10px] font-medium text-destructive hover:text-destructive/80 transition-colors px-1.5 py-0.5 rounded hover:bg-destructive/10"
                        >
                          <X className="h-3 w-3" />
                          Cancel
                        </button>
                      </div>
                    )
                  ) : (
                    <span
                      className={cn(
                        "inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase",
                        statusStyles[order.status]
                      )}
                    >
                      {order.status}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-muted-foreground">
                  {timeAgo(order.createdAt)}
                </td>
                <td className="px-3 py-2 text-right">
                  {order.txHash ? (
                    <a
                      href={getExplorerTxUrl(order.chain ?? 'polygon', order.txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-muted-foreground hover:text-primary transition-colors group"
                    >
                      {order.txHash.slice(0, 6)}...{order.txHash.slice(-4)}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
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
