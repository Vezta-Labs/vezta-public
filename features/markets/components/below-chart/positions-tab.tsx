"use client"

import { useMemo, useState } from "react"
import { Loader2, X } from "lucide-react"
import type { Position } from "@/lib/types"
import { formatUsdExact, formatPrice, formatPnlPercent, timeAgo, cn, formatSide } from "@/lib/utils"
import { useGetPositions } from "@/lib/api/gen/hooks/portfolioController"
import { useSort, SortHeader } from "./use-sort"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ClosePositionModal } from "@/features/overlays/components/close-position-modal"

type SortKey = "side" | "shares" | "entryPrice" | "currentPrice" | "value" | "unrealizedPnl" | "source" | "createdAt"

const accessor = (p: Position, key: SortKey): number | string => {
  switch (key) {
    case "side": return p.side
    case "shares": return p.shares
    case "entryPrice": return p.entryPrice
    case "currentPrice": return p.currentPrice
    case "value": return p.value
    case "unrealizedPnl": return p.unrealizedPnl
    case "source": return p.source
    case "createdAt": return new Date(p.createdAt).getTime()
  }
}

export function PositionsTab({
  marketId,
  isShortDuration = false,
}: {
  marketId: string
  isShortDuration?: boolean
}) {
  const { data: positionsData, isLoading } = useGetPositions()
  const { sortKey, sortDir, toggle, sorted } = useSort<SortKey>("value", "desc")
  const [closeTarget, setCloseTarget] = useState<Position | null>(null)

  const positions: Position[] = useMemo(() => {
    if (!positionsData?.positions) return []
    return positionsData.positions.map((p: any) => ({
      id: p.id,
      marketId: p.marketId,
      marketTitle: p.marketTitle,
      marketImageUrl: p.marketImageUrl,
      marketSlug: p.marketSlug,
      source: p.source as 'polymarket' | 'kalshi',
      chain: p.chain as 'polygon' | 'solana',
      side: p.side,
      status: p.status as Position['status'] ?? 'open',
      shares: p.shares ?? 0,
      entryPrice: p.entryPrice ?? 0,
      currentPrice: p.currentPrice ?? 0,
      value: p.value ?? 0,
      unrealizedPnl: p.unrealizedPnl ?? 0,
      unrealizedPnlPercent: p.unrealizedPnlPercent ?? 0,
      createdAt: p.createdAt,
      marketStatus: p.marketStatus,
      marketResolution: p.marketResolution ?? null,
    }))
  }, [positionsData])

  const marketPositions = useMemo(
    () => positions.filter((p) => p.marketId === marketId),
    [positions, marketId]
  )

  const sortedPositions = useMemo(
    () => sorted(marketPositions, accessor),
    [marketPositions, sortKey, sortDir]
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const hasPositions = marketPositions.length > 0

  const totalValue = marketPositions.reduce((sum, p) => sum + p.value, 0)
  const totalPnl = marketPositions.reduce((sum, p) => sum + p.unrealizedPnl, 0)
  const totalCost = marketPositions.reduce((sum, p) => sum + p.shares * p.entryPrice, 0)
  const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0

  if (!hasPositions) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
        <div className="text-sm">No open positions in this market</div>
        <div className="text-xs">Buy {formatSide("yes", isShortDuration)} or {formatSide("no", isShortDuration)} shares to open a position</div>
      </div>
    )
  }

  const hp = { currentKey: sortKey, currentDir: sortDir, onSort: toggle }

  return (
    <>
      <div className="overflow-auto h-full">
        <div className="flex items-center gap-6 px-4 py-3 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">My Position</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Value:</span>
            <span className="text-xs font-[family-name:var(--font-mono)] text-foreground font-medium">
              {formatUsdExact(totalValue)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">UPnL:</span>
            <span
              className={cn(
                "text-xs font-[family-name:var(--font-mono)] font-medium",
                totalPnl >= 0 ? "text-success" : "text-destructive"
              )}
            >
              {totalPnl >= 0 ? "+" : ""}
              {formatUsdExact(totalPnl)} ({formatPnlPercent(totalPnlPercent)})
            </span>
          </div>
        </div>

        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 bg-background z-10">
            <tr>
              <SortHeader label="Side" sortKey="side" {...hp} align="left" className="w-[80px]" />
              <SortHeader label="Shares" sortKey="shares" {...hp} />
              <SortHeader label="Entry Price" sortKey="entryPrice" {...hp} />
              <SortHeader label="Cur. Price" sortKey="currentPrice" {...hp} />
              <SortHeader label="Value" sortKey="value" {...hp} />
              <SortHeader label="UPnL" sortKey="unrealizedPnl" {...hp} />
              <SortHeader label="Source" sortKey="source" {...hp} />
              <SortHeader label="Opened" sortKey="createdAt" {...hp} />
              <th className="px-3 py-2 text-right text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Action</th>
            </tr>
          </thead>
          <tbody>
            {sortedPositions.map((pos) => (
              <tr
                key={pos.id}
                className="border-b border-border/50 hover:bg-secondary/50 transition-colors"
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-none text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                        pos.side === "yes"
                          ? "text-success bg-success/10"
                          : "text-destructive bg-destructive/10"
                      )}
                    >
                      {formatSide(pos.side, isShortDuration)}
</Badge>
                    {pos.marketStatus === 'RESOLVED' && pos.source !== 'dflow' && (
                      <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border-muted-foreground/30 text-muted-foreground bg-muted-foreground/10">
                        Resolved
                      </Badge>
                    )}
                    {pos.status === 'closing' && (
                      <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border-amber-500/30 text-amber-500 bg-amber-500/10">
                        Closing
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {pos.shares.toLocaleString()}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatPrice(pos.entryPrice)}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatPrice(pos.currentPrice)}
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatUsdExact(pos.value)}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 text-right font-[family-name:var(--font-mono)] font-medium",
                    pos.unrealizedPnl >= 0 ? "text-success" : "text-destructive"
                  )}
                >
                  {pos.unrealizedPnl >= 0 ? "+" : ""}
                  {formatUsdExact(pos.unrealizedPnl)} ({formatPnlPercent(pos.unrealizedPnlPercent)})
                </td>
                <td className="px-3 py-2 text-right">
                  <span className="text-muted-foreground capitalize text-xs">
                    {pos.source}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-[family-name:var(--font-mono)] text-muted-foreground">
                  {timeAgo(pos.createdAt)}
                </td>
                <td className="px-3 py-2 text-right">
                  {pos.status !== 'closing' && (pos.marketStatus !== 'RESOLVED' || pos.source === 'dflow') && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 text-[10px] border-border px-2"
                      onClick={() => setCloseTarget(pos)}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Close
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ClosePositionModal
        open={!!closeTarget}
        onOpenChange={(open) => { if (!open) setCloseTarget(null) }}
        position={closeTarget}
        isShortDuration={isShortDuration}
      />
    </>
  )
}