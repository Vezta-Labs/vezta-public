"use client"

import { useMemo } from "react"
import { cn, formatUsd } from "@/lib/utils"
import Link from "next/link"
import { ArrowUpIcon, ArrowDownIcon, Loader2 } from "lucide-react"
import { useGetWalletListTrades, getWalletListTradesQueryOptions } from "@/lib/api/gen/hooks/walletListsController/useGetWalletListTrades"
import type { GetWalletListTradesQueryParamsFilterEnumKey } from "@/lib/api/gen/models/GetWalletListTrades"
import type { WalletListTradeDto } from "@/lib/api/gen/models/WalletListTradeDto"
import type { WalletList } from "@/lib/types/wallet-list"
import { FAVORITES_LIST_ID } from "./wallet-list-selector"
import { useQueries } from "@tanstack/react-query"

interface TrackedWalletsTradesTableProps {
  listId: string | null
  filter: "all" | "whales" | "longshots"
  lists: WalletList[]
  isLoading?: boolean
}

export function TrackedWalletsTradesTable({
  listId,
  filter,
  lists,
  isLoading: externalLoading,
}: TrackedWalletsTradesTableProps) {
  const isAllSelected = !listId
  const isFavorites = listId === FAVORITES_LIST_ID
  const isRealList = !!listId && !isFavorites

  // Single list query (when a specific list is selected)
  const { data, isLoading, isError, error } = useGetWalletListTrades(
    listId ?? "",
    {
      limit: 100,
      filter: filter as GetWalletListTradesQueryParamsFilterEnumKey,
    },
    {
      query: {
        enabled: isRealList,
        refetchInterval: 60000,
      },
    },
  )

  // All lists query (when "All" is selected)
  const allListsResults = useQueries({
    queries: isAllSelected
      ? lists.map((list) => ({
          ...getWalletListTradesQueryOptions(list.id, {
            limit: 100,
            filter: filter as GetWalletListTradesQueryParamsFilterEnumKey,
          }),
          refetchInterval: 60000,
        }))
      : [],
  })

  const allListsLoading = isAllSelected && allListsResults.some((r) => r.isLoading)
  const allListsError = isAllSelected && allListsResults.every((r) => r.isError) && allListsResults.length > 0

  // Merge and dedupe trades from all lists when "All" is selected
  const allTrades = useMemo(() => {
    if (!isAllSelected) return []
    const seen = new Set<string>()
    const merged: WalletListTradeDto[] = []
    for (const result of allListsResults) {
      for (const trade of result.data?.trades ?? []) {
        const key = `${trade.trader}-${trade.timestamp}-${trade.marketSlug}`
        if (!seen.has(key)) {
          seen.add(key)
          merged.push(trade)
        }
      }
    }
    merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    return merged
  }, [isAllSelected, allListsResults])

  const trades = isAllSelected ? allTrades : (data?.trades ?? [])
  const loading = isLoading || allListsLoading || externalLoading

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (isError || allListsError) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-destructive">
          Failed to load trades: {error?.message ?? "Unknown error"}
        </div>
      </div>
    )
  }

  if (trades.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-muted-foreground">
          {filter === "whales"
            ? "No whale trades (>$1,000) found"
            : filter === "longshots"
              ? "No longshot trades (<10¢) found"
              : "No trades found for this list"}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full overflow-auto">
      <table className="w-full text-[13px]">
        <thead className="sticky top-0 z-10 border-b border-border bg-background">
          <tr className="text-left">
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap">
              Trade
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap">
              Name
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap">
              Market
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap text-right">
              Outcome
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap text-right">
              Price
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap text-right">
              Shares
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap text-right">
              Amount
            </th>
            <th className="py-3 px-4 font-medium text-muted-foreground whitespace-nowrap text-right">
              Time
            </th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade, idx) => (
            <tr
              key={`${trade.trader}-${trade.timestamp}-${idx}`}
              className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
            >
              {/* Trade Type */}
              <td className="py-3 px-4">
                <div className="flex items-center gap-1.5">
                  {trade.type === "buy" ? (
                    <>
                      <ArrowUpIcon className="h-3.5 w-3.5 text-success" />
                      <span className="text-success font-medium">Buy</span>
                    </>
                  ) : (
                    <>
                      <ArrowDownIcon className="h-3.5 w-3.5 text-destructive" />
                      <span className="text-destructive font-medium">Sell</span>
                    </>
                  )}
                </div>
              </td>

              {/* Trader Name */}
              <td className="py-3 px-4">
                <div className="font-medium text-foreground">
                  {trade.traderDisplayName}
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">
                  {trade.trader}
                </div>
              </td>

              {/* Market Title */}
              <td className="py-3 px-4 max-w-[400px]">
                <Link
                  href={`/market/${trade.marketSlug}`}
                  className="text-foreground hover:text-primary transition-colors line-clamp-2"
                >
                  {trade.marketTitle}
                </Link>
              </td>

              {/* Outcome */}
              <td className="py-3 px-4 text-right">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold",
                    trade.outcome === "YES"
                      ? "bg-success/10 text-success"
                      : "bg-destructive/10 text-destructive",
                  )}
                >
                  {trade.outcome}
                </span>
              </td>

              {/* Price */}
              <td className="py-3 px-4 text-right font-mono text-foreground">
                {(trade.price * 100).toFixed(1)}¢
              </td>

              {/* Shares */}
              <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                {trade.shares.toLocaleString()}
              </td>

              {/* Amount */}
              <td className="py-3 px-4 text-right font-semibold text-foreground">
                {formatUsd(trade.amount)}
              </td>

              {/* Time */}
              <td className="py-3 px-4 text-right text-muted-foreground whitespace-nowrap">
                {trade.timeAgo}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
