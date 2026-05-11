"use client"

import Image from "next/image"
import Link from "next/link"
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
import { MarketImage } from "@/components/ui/market-image"
import { cn, getExplorerTxUrl } from "@/lib/utils"
import { Copy, Check, Loader2, X } from "lucide-react"

import type { OrderHistoryItem } from "@/lib/types/portfolio"
import { useGetOrderHistory } from "@/lib/api/gen/hooks/portfolioController"
import { useCancelOrder } from "@/lib/api/gen/hooks/tradingController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { handleApiError } from "@/lib/api/errors"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"

export function OrderHistoryTable() {
  const { data: ordersData, isLoading } = useGetOrderHistory()
  const cancelMutation = useCancelOrder()
  const queryClient = useQueryClient()
  const [cancellingIds, setCancellingIds] = useState<Set<string>>(new Set())
  const orders: OrderHistoryItem[] = ordersData?.orders?.map((o) => ({
    id: o.id,
    marketId: o.marketId,
    marketTitle: o.marketTitle,
    marketImageUrl: o.marketImageUrl,
    marketSlug: o.marketSlug,
    side: o.side,
    type: o.type,
    action: o.action,
    amount: o.amount,
    price: o.price,
    total: o.total,
    status: o.status,
    source: o.source as 'polymarket' | 'kalshi',
    chain: o.chain as 'polygon' | 'solana',
    createdAt: o.createdAt,
    txHash: o.txHash,
  })) ?? []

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

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-xs text-muted-foreground">Date</TableHead>
            <TableHead className="text-xs text-muted-foreground">Market</TableHead>
            <TableHead className="text-xs text-muted-foreground">Action</TableHead>
            <TableHead className="text-xs text-muted-foreground">Side</TableHead>
            <TableHead className="text-xs text-muted-foreground">Type</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right">Amount</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right">Price</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right">Total</TableHead>
            <TableHead className="text-xs text-muted-foreground">Status</TableHead>
            <TableHead className="text-xs text-muted-foreground">TX</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={10} className="text-center py-8">
                <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
              </TableCell>
            </TableRow>
          ) : orders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} className="text-center py-8 text-muted-foreground text-sm">
                No order history
              </TableCell>
            </TableRow>
          ) : (
            orders.map((order) => (
              <OrderRow 
                key={order.id} 
                order={order} 
                cancellingIds={cancellingIds}
                onCancel={handleCancel}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

interface OrderRowProps {
  order: OrderHistoryItem
  cancellingIds: Set<string>
  onCancel: (orderId: string) => void
}

function OrderRow({ order, cancellingIds, onCancel }: OrderRowProps) {
  const { visible: balanceVisible } = useBalanceVisibility()
  const [copied, setCopied] = useState(false)
  const date = new Date(order.createdAt)
  const statusColors: Record<string, string> = {
    filled: "border-success/30 text-success bg-success/10",
    cancelled: "border-destructive/30 text-destructive bg-destructive/10",
    pending: "border-yellow-500/30 text-yellow-500 bg-yellow-500/10",
  }

  return (
    <TableRow className="border-border hover:bg-secondary/50">
      <TableCell className="text-sm text-muted-foreground font-mono">
        {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <MarketImage src={order.marketImageUrl} size={36} />
            <div className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center">
              {order.source === "polymarket" ? (
                <div className="w-4 h-4 rounded overflow-hidden flex items-center justify-center">
                  <Image
                    src="/polymarket/logos/icon-blue.svg"
                    alt="Polymarket"
                    width={16}
                    height={16}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-4 h-4 rounded bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                    alt="Kalshi"
                    width={10}
                    height={7}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>
          {order.marketSlug ? (
            <Link
              href={`/market/${order.marketSlug}`}
              className="text-sm font-medium text-foreground hover:text-primary transition-colors whitespace-normal wrap-break-word"
            >
              {order.marketTitle}
            </Link>
          ) : (
            <span className="text-sm font-medium text-foreground whitespace-normal wrap-break-word">
              {order.marketTitle}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <Badge
          variant="outline"
          className={cn(
            "text-xs font-mono uppercase",
            order.action === "buy"
              ? "border-success/30 text-success bg-success/10"
              : "border-destructive/30 text-destructive bg-destructive/10"
          )}
        >
          {order.action}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge
          variant="outline"
          className={cn(
            "text-xs font-mono uppercase",
            order.side === "yes"
              ? "border-success/30 text-success bg-success/10"
              : "border-destructive/30 text-destructive bg-destructive/10"
          )}
        >
          {order.side}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="text-xs font-mono capitalize border-border text-muted-foreground">
          {order.type}
        </Badge>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {balanceVisible ? order.amount.toLocaleString() : HIDDEN_VALUE}
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {(order.price * 100).toFixed(1)}&cent;
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {balanceVisible ? `$${order.total.toLocaleString()}` : HIDDEN_VALUE}
      </TableCell>
      <TableCell>
        <Badge variant="outline" className={cn("text-xs capitalize", statusColors[order.status])}>
          {order.status}
        </Badge>
      </TableCell>
      <TableCell>
        {order.status === "pending" ? (
          cancellingIds.has(order.id) ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-yellow-400 mx-auto" />
          ) : (
            <button
              onClick={() => onCancel(order.id)}
              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-destructive hover:text-destructive/80 transition-colors px-1.5 py-0.5 rounded hover:bg-destructive/10"
            >
              <X className="h-3 w-3" />
              Cancel
            </button>
          )
        ) : order.txHash ? (
          <span className="inline-flex items-center gap-1">
            <Link
              href={getExplorerTxUrl(order.chain ?? 'polygon', order.txHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-mono text-primary hover:underline"
            >
              {order.txHash.slice(0, 8)}…
            </Link>
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(order.txHash!)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              }}
              className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Copy transaction hash"
            >
              {copied ? (
                <Check className="h-3 w-3 text-success" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  )
}
