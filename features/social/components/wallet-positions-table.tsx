"use client"

import { ChevronDown, ChevronRight } from "lucide-react"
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
import { cn, shortenAddress, formatPnlPercent } from "@/lib/utils"
import { useGetTrackedWallets } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWallets"
import { useGetWalletPositions } from "@/lib/api/gen/hooks/trackerController/useGetWalletPositions"
import type { TrackedWalletDto } from "@/lib/api/gen/models/TrackedWalletDto"
import { TableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"

interface WalletPositionsTableProps {
  selectedWallet: string | null
}

export function WalletPositionsTable({ selectedWallet }: WalletPositionsTableProps) {
  const { data, isLoading, error, refetch } = useGetTrackedWallets()

  if (isLoading) return <TableSkeleton rows={5} />
  if (error) return <ErrorConnection onRetry={() => refetch()} />

  const allWallets = data?.wallets ?? []

  const wallets = selectedWallet
    ? allWallets.filter((w) => w.address === selectedWallet)
    : allWallets.filter((w) => w.following)

  if (!wallets.length) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        No tracked wallets with positions
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {wallets.map((wallet) => (
        <WalletGroup key={wallet.address} wallet={wallet} />
      ))}
    </div>
  )
}

function WalletGroup({ wallet }: { wallet: TrackedWalletDto }) {
  const [expanded, setExpanded] = useState(true)
  const { data: positionsData, isLoading } = useGetWalletPositions(wallet.address, {
    query: { enabled: expanded },
  })

  const positions = positionsData?.positions ?? []

  return (
    <div className="border border-border rounded-md overflow-hidden">
      {/* Group header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 bg-secondary/50 hover:bg-secondary transition-colors"
      >
        {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        <span className="text-sm font-medium">{wallet.displayName}</span>
        <span className="text-xs text-muted-foreground font-mono">{shortenAddress(wallet.address)}</span>
        <span className="text-xs text-muted-foreground ml-auto">{wallet.activePositions} positions</span>
      </button>

      {expanded && (
        isLoading ? (
          <div className="p-3">
            <TableSkeleton rows={3} />
          </div>
        ) : !positions.length ? (
          <div className="p-4 text-center text-xs text-muted-foreground">
            No open positions
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">Market</TableHead>
                <TableHead className="text-xs text-muted-foreground">Side</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Shares</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Entry</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Current</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">PnL</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {positions.map((pos) => {
                const pnlPositive = pos.pnl >= 0
                const sideNorm = pos.side.toLowerCase()
                const isYesSide = sideNorm === "yes"
                const isNoSide = sideNorm === "no"
                return (
                  <TableRow key={pos.marketId} className="border-border hover:bg-secondary/50">
                    <TableCell>
                      <div className="text-sm max-w-[220px] truncate">{pos.marketTitle}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs font-mono uppercase",
                          isYesSide
                            ? "border-success/30 text-success bg-success/10"
                            : isNoSide
                            ? "border-destructive/30 text-destructive bg-destructive/10"
                            : "border-primary/30 text-primary bg-primary/10"
                        )}
                      >
                        {pos.side}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{pos.shares.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{(pos.entryPrice * 100).toFixed(1)}&cent;</TableCell>
                    <TableCell className="text-right font-mono text-sm">{(pos.currentPrice * 100).toFixed(1)}&cent;</TableCell>
                    <TableCell className="text-right">
                      <span className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>
                        {pnlPositive ? "+" : ""}${Math.abs(pos.pnl)}
                      </span>
                      <div className={cn("font-mono text-[10px]", pnlPositive ? "text-success" : "text-destructive")}>
                        {formatPnlPercent(pos.pnlPercent)}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )
      )}
    </div>
  )
}
