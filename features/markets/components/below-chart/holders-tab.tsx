"use client"

import { useMemo } from "react"
import { useAtomValue } from "jotai"
import { Copy, Loader2 } from "lucide-react"
import { cn, shortenAddress, formatUsd, formatSide } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { useSort, SortHeader } from "./use-sort"
import { useGetMarketHolders } from "@/lib/api/gen/hooks/marketsController"
import { marketHoldersAtomFamily } from "@/lib/ws/atoms"

interface Holder {
  rank: number
  address: string
  shares: number
  value: number
  pctSupply: number
}

type HolderSortKey = "rank" | "shares" | "value" | "pctSupply"

const holderAccessor = (h: Holder, key: HolderSortKey): number => h[key]

function HolderTable({
  holders,
  side,
  isShortDuration = false,
}: {
  holders: Holder[]
  side: "yes" | "no"
  isShortDuration?: boolean
}) {
  const totalValue = holders.reduce((sum, h) => sum + h.value, 0)
  const isYes = side === "yes"

  const { sortKey, sortDir, toggle, sorted } = useSort<HolderSortKey>("shares", "desc")

  const sortedHolders = useMemo(() => {
    const s = sorted(holders, holderAccessor)
    return s.map((h, i) => ({ ...h, rank: i + 1 }))
  }, [holders, sortKey, sortDir])

  const hp = { currentKey: sortKey, currentDir: sortDir, onSort: toggle }

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border bg-background sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              isYes ? "bg-success" : "bg-destructive"
            )}
          />
          <span
            className={cn(
              "text-xs font-bold uppercase",
              isYes ? "text-success" : "text-destructive"
            )}
          >
            {formatSide(side, isShortDuration)} Holders
          </span>
          <span className="text-[10px] text-muted-foreground font-mono">
            ({holders.length})
          </span>
        </div>
        <span className="text-[11px] font-[family-name:var(--font-mono)] text-muted-foreground">
          {formatUsd(totalValue)}
        </span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[11px]">
          <thead className="sticky top-0 bg-background z-[5]">
            <tr>
              <SortHeader label="#" sortKey="rank" {...hp} align="left" className="w-[32px]" />
              <th className="px-2 py-1.5 text-left font-medium text-muted-foreground uppercase tracking-wider">
                Address
              </th>
              <SortHeader label="Shares" sortKey="shares" {...hp} />
              <SortHeader label="Value" sortKey="value" {...hp} />
              <SortHeader label="% Supply" sortKey="pctSupply" {...hp} className="w-[100px]" />
            </tr>
          </thead>
          <tbody>
            {sortedHolders.map((h) => (
              <tr
                key={h.address}
                className="border-b border-border/50 hover:bg-secondary/50 transition-colors"
              >
                <td className="px-2 py-1.5">
                  {h.rank <= 3 ? (
                    <span
                      className={cn(
                        "inline-flex items-center justify-center w-4.5 h-4.5 rounded-full text-[9px] font-bold",
                        h.rank === 1 && "bg-yellow-500/20 text-yellow-400",
                        h.rank === 2 && "bg-gray-400/20 text-gray-300",
                        h.rank === 3 && "bg-orange-600/20 text-orange-400"
                      )}
                    >
                      {h.rank}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{h.rank}</span>
                  )}
                </td>
                <td className="px-2 py-1.5 font-[family-name:var(--font-mono)] text-foreground">
                  <button
                    className="inline-flex items-center gap-1 hover:text-primary transition-colors group"
                    onClick={() => {
                      navigator.clipboard.writeText(h.address)
                      toast.success("Address copied")
                    }}
                  >
                    {shortenAddress(h.address)}
                    <Copy className="h-2.5 w-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </td>
                <td className="px-2 py-1.5 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {h.shares.toLocaleString()}
                </td>
                <td className="px-2 py-1.5 text-right font-[family-name:var(--font-mono)] text-foreground">
                  {formatUsd(h.value)}
                </td>
                <td className="px-2 py-1.5 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <div className="w-[40px] h-[4px] rounded-full bg-secondary overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          isYes ? "bg-success" : "bg-destructive"
                        )}
                        style={{ width: `${Math.min(h.pctSupply, 100)}%` }}
                      />
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-muted-foreground w-[36px] text-right">
                      {h.pctSupply}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function HoldersTab({ marketId, isShortDuration = false }: { marketId: string; isShortDuration?: boolean }) {
  const { data: holdersData, isLoading } = useGetMarketHolders(marketId)

  // Live WS push from holders-sync (Polymarket short-duration markets only).
  // Falls back to REST data on cold load and for non-short markets.
  const liveHolders = useAtomValue(marketHoldersAtomFamily(marketId))

  const { yesHolders, noHolders } = useMemo<{ yesHolders: Holder[]; noHolders: Holder[] }>(() => {
    // Prefer the live WS push when present (10s loop while market is active).
    if (liveHolders && isShortDuration) {
      const allLive = liveHolders.groups.flatMap((g) => g.holders)
      const totalShares = allLive.reduce((s, h) => s + (h.amount ?? 0), 0) || 1
      const toHolder = (h: typeof allLive[number], i: number): Holder => ({
        rank: i + 1,
        address: h.proxyWallet,
        shares: h.amount ?? 0,
        // Polymarket /holders doesn't expose USD value — derive from yesPrice
        // mid (~$0.5) as a placeholder. Trading panel exposes the live mid.
        value: (h.amount ?? 0) * 0.5,
        pctSupply: ((h.amount ?? 0) / totalShares) * 100,
      })
      return {
        yesHolders: allLive.filter((h) => h.outcomeIndex === 0).map(toHolder),
        noHolders: allLive.filter((h) => h.outcomeIndex === 1).map(toHolder),
      }
    }

    if (!holdersData?.holders) return { yesHolders: [], noHolders: [] }
    const map = (h: any, i: number) => ({
      rank: i + 1,
      address: h.address ?? h.walletAddress ?? '',
      shares: h.shares ?? 0,
      value: h.value ?? (h.shares * 0.5),
      pctSupply: h.percentageOfTotal ?? h.pctSupply ?? 0,
    })
    return {
      yesHolders: holdersData.holders.filter((h: any) => h.side === 'yes').map(map),
      noHolders: holdersData.holders.filter((h: any) => h.side === 'no').map(map),
    }
  }, [liveHolders, holdersData, isShortDuration])

  const yesTotal = yesHolders.reduce((s, h) => s + h.shares, 0)
  const noTotal = noHolders.reduce((s, h) => s + h.shares, 0)
  const totalAll = yesTotal + noTotal
  const yesPct = totalAll > 0 ? ((yesTotal / totalAll) * 100).toFixed(1) : "50"
  const noPct = totalAll > 0 ? ((noTotal / totalAll) * 100).toFixed(1) : "50"

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (yesHolders.length === 0 && noHolders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <p className="text-xs">No holders data available.</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Distribution bar */}
      <div className="px-4 py-2.5 border-b border-border bg-background shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-medium text-success">
            {formatSide("yes", isShortDuration)} {yesPct}%
          </span>
          <span className="text-[10px] text-muted-foreground">
            {(yesHolders.length + noHolders.length).toLocaleString()} holders
          </span>
          <span className="text-[11px] font-medium text-destructive">
            {formatSide("no", isShortDuration)} {noPct}%
          </span>
        </div>
        <div className="flex h-1.5 rounded-full overflow-hidden bg-secondary">
          <div
            className="bg-success rounded-l-full transition-all"
            style={{ width: `${yesPct}%` }}
          />
          <div
            className="bg-destructive rounded-r-full transition-all"
            style={{ width: `${noPct}%` }}
          />
        </div>
      </div>

      {/* Side-by-side tables */}
      <div className="flex-1 flex overflow-auto min-h-0">
        <HolderTable holders={yesHolders} side="yes" isShortDuration={isShortDuration} />
        <div className="w-px bg-border shrink-0" />
        <HolderTable holders={noHolders} side="no" isShortDuration={isShortDuration} />
      </div>
    </div>
  )
}
