"use client"

import { useState } from "react"
import { ChevronUp, ChevronDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { useGetActivity } from "@/lib/api/gen/hooks/activityController/useGetActivity"
import { useGetWalletActivity } from "@/lib/api/gen/hooks/trackerController/useGetWalletActivity"
/**
 * Actual runtime shape of the tracker wallet-activity endpoint.
 * The generated WalletActivityItem is a slimmer leaderboard type with the
 * same name — the tracker endpoint returns these richer trade-specific fields.
 */
interface WalletActivityItem {
  type: string
  marketTitle: string
  side: string
  amount: number
  price: number
  timestamp: string
  txHash: string
}
import { TableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"
import { toast } from "@/lib/toast"

type SortKey = "date" | "amount" | "pnl"
type SortDir = "asc" | "desc"

interface WalletHistoryTableProps {
  selectedWallet: string | null
}

export function WalletHistoryTable({ selectedWallet }: WalletHistoryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("date")
  const [sortDir, setSortDir] = useState<SortDir>("desc")

  const generalActivity = useGetActivity(undefined, { query: { enabled: !selectedWallet } })
  const walletActivity = useGetWalletActivity(selectedWallet ?? "", undefined, {
    query: { enabled: !!selectedWallet },
  })

  const isLoading = selectedWallet ? walletActivity.isLoading : generalActivity.isLoading
  const error = selectedWallet ? walletActivity.error : generalActivity.error
  const refetch = selectedWallet ? walletActivity.refetch : generalActivity.refetch

  if (isLoading) return <TableSkeleton rows={8} />
  if (error) return <ErrorConnection onRetry={() => refetch()} />

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("desc")
    }
  }

  const SortIcon = ({ column }: { column: SortKey }) => {
    if (sortKey !== column) return null
    return sortDir === "asc" ? (
      <ChevronUp className="h-3 w-3 inline ml-0.5" />
    ) : (
      <ChevronDown className="h-3 w-3 inline ml-0.5" />
    )
  }

  const handleTxClick = (txHash: string) => {
    window.open(`https://polygonscan.com/tx/${txHash}`, "_blank")
    toast("Opening explorer...")
  }

  // Wallet-specific activity
  if (selectedWallet) {
    const walletItems: WalletActivityItem[] = (walletActivity.data?.activity ?? []) as unknown as WalletActivityItem[]

    const sortedWalletItems = [...walletItems].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case "date":
          cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          break
        case "amount":
          cmp = a.amount - b.amount
          break
        case "pnl":
          cmp = a.amount - b.amount
          break
      }
      return sortDir === "asc" ? cmp : -cmp
    })

    if (!sortedWalletItems.length) {
      return (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          No activity found
        </div>
      )
    }

    return (
      <div className="border border-border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead
                className="text-xs text-muted-foreground cursor-pointer select-none"
                onClick={() => handleSort("date")}
              >
                Date <SortIcon column="date" />
              </TableHead>
              <TableHead className="text-xs text-muted-foreground">Market</TableHead>
              <TableHead className="text-xs text-muted-foreground">Side</TableHead>
              <TableHead
                className="text-xs text-muted-foreground text-right cursor-pointer select-none"
                onClick={() => handleSort("amount")}
              >
                Amount <SortIcon column="amount" />
              </TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Price</TableHead>
              <TableHead className="text-xs text-muted-foreground">TX</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedWalletItems.map((item, i) => {
              const date = new Date(item.timestamp)
              return (
                <TableRow key={`${item.txHash}-${i}`} className="border-border hover:bg-secondary/50">
                  <TableCell className="text-sm text-muted-foreground font-mono">
                    {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm max-w-[200px] truncate">{item.marketTitle}</div>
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
                    ${item.amount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {(item.price * 100).toFixed(1)}&cent;
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => handleTxClick(item.txHash)}
                      className="text-xs font-mono text-primary hover:underline cursor-pointer"
                    >
                      {item.txHash.slice(0, 8)}...
                    </button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    )
  }

  // General activity fallback
  const allItems = generalActivity.data?.activity ?? []

  const sorted = [...allItems].sort((a, b) => {
    let cmp = 0
    switch (sortKey) {
      case "date":
        cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        break
      case "amount":
        cmp = a.amount - b.amount
        break
      case "pnl":
        cmp = a.amount - b.amount
        break
    }
    return sortDir === "asc" ? cmp : -cmp
  })

  if (!sorted.length) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        No activity found
      </div>
    )
  }

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead
              className="text-xs text-muted-foreground cursor-pointer select-none"
              onClick={() => handleSort("date")}
            >
              Date <SortIcon column="date" />
            </TableHead>
            <TableHead className="text-xs text-muted-foreground">Wallet</TableHead>
            <TableHead className="text-xs text-muted-foreground">Market</TableHead>
            <TableHead className="text-xs text-muted-foreground">Side</TableHead>
            <TableHead
              className="text-xs text-muted-foreground text-right cursor-pointer select-none"
              onClick={() => handleSort("amount")}
            >
              Amount <SortIcon column="amount" />
            </TableHead>
            <TableHead className="text-xs text-muted-foreground text-right">Price</TableHead>
            <TableHead className="text-xs text-muted-foreground">TX</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((item) => {
            const date = new Date(item.timestamp)

            return (
              <TableRow key={item.id} className="border-border hover:bg-secondary/50">
                <TableCell className="text-sm text-muted-foreground font-mono">
                  {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </TableCell>
                <TableCell className="text-sm">
                  {item.traderDisplayName || item.trader}
                </TableCell>
                <TableCell>
                  <div className="text-sm max-w-[200px] truncate">{item.marketTitle}</div>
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
                  ${item.amount.toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {(item.price * 100).toFixed(1)}&cent;
                </TableCell>
                <TableCell>
                  <button
                    onClick={() => handleTxClick(item.txHash)}
                    className="text-xs font-mono text-primary hover:underline cursor-pointer"
                  >
                    {item.txHash}
                  </button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
