"use client"

import { useState, useMemo } from "react"
import type { WalletListEntry, WalletList } from "@/lib/types/wallet-list"
import { TraderListTable, type TraderSortField, type TraderListItem } from "@/features/social/components/trader-list-table"
import { useTrackWallet } from "@/hooks/use-track-wallet"

interface WalletsTabTableProps {
  wallets: WalletListEntry[]
  lists?: WalletList[]
  isLoading?: boolean
  onWalletClick?: (address: string) => void
}

export function WalletsTabTable({ wallets, lists = [], isLoading, onWalletClick }: WalletsTabTableProps) {
  const [sortField, setSortField] = useState<TraderSortField>("pnl")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  
  const { trackedAddresses, toggleTrack } = useTrackWallet()

  const handleSortChange = (field: TraderSortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "desc" ? "asc" : "desc")
    } else {
      setSortField(field)
      setSortDirection("desc")
    }
  }

  const sortedWallets = useMemo(() => {
    return [...wallets].sort((a, b) => {
      let valA = 0
      let valB = 0

      switch (sortField) {
        case "winRate":
          valA = a.winRate
          valB = b.winRate
          break
        case "avgEntry":
          valA = a.avgEntry
          valB = b.avgEntry
          break
        case "avgTrade":
          valA = a.avgTrade
          valB = b.avgTrade
          break
        case "sharpeRatio":
          valA = a.sharpeRatio
          valB = b.sharpeRatio
          break
        case "trades":
          valA = a.tradeCount
          valB = b.tradeCount
          break
        case "roi":
          valA = a.roi
          valB = b.roi
          break
        case "volume":
          valA = a.volume
          valB = b.volume
          break
        case "pnl":
        default:
          valA = a.pnl
          valB = b.pnl
          break
      }

      return sortDirection === "desc" ? valB - valA : valA - valB
    })
  }, [wallets, sortField, sortDirection])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-muted-foreground">Loading wallets...</div>
      </div>
    )
  }

  if (wallets.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-sm text-muted-foreground">No wallets tracked yet</div>
      </div>
    )
  }

  const traders: TraderListItem[] = sortedWallets.map((w, index) => ({
    rank: index + 1,
    address: w.address,
    displayName: w.displayName,
    avatarUrl: w.avatarUrl || `/api/avatar/${w.address}`,
    pnl: w.pnl || 0,
    roi: w.roi || 0,
    winRate: w.winRate || 0,
    volume: w.volume || 0,
    trades: w.tradeCount || 0,
    avgEntry: w.avgEntry || 0,
    avgTrade: w.avgTrade || 0,
    sharpeRatio: w.sharpeRatio || 0,
    verified: w.verified || false,
  }))

  return (
    <TraderListTable
      traders={traders}
      sortField={sortField}
      sortDirection={sortDirection}
      onSortChange={handleSortChange}
      onTraderClick={(trader) => onWalletClick?.(trader.address)}
      favorites={trackedAddresses}
      lists={lists}
    />
  )
}
