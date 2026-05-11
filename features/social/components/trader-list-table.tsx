"use client"

import { useEffect, useRef, useState } from "react"
import { Star, ChevronDown, ChevronUp, ChevronsUpDown, Copy } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn, shortenAddress } from "@/lib/utils"
import { AddToListPopover } from "./wallet-tracker/add-to-list-popover"
import type { WalletList } from "@/lib/types/wallet-list"
import { toast } from "@/lib/toast"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TraderListItem {
  rank: number
  address: string
  displayName: string
  avatarUrl: string
  pnl: number
  roi: number
  winRate: number
  volume: number
  trades: number
  avgEntry: number
  avgTrade: number
  sharpeRatio: number
  verified?: boolean
}

export type TraderSortField =
  | "winRate"
  | "avgEntry"
  | "avgTrade"
  | "sharpeRatio"
  | "trades"
  | "roi"
  | "volume"
  | "pnl"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function TraderAvatar({ src, alt }: { src: string; alt: string }) {
  const [errored, setErrored] = useState(false)

  if (errored || !src) {
    return (
      <div className="w-10 h-10 rounded-full bg-gradient-to-b from-primary/30 to-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
        {alt?.charAt(0)?.toUpperCase() || "?"}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className="w-10 h-10 rounded-full object-cover"
      onError={() => setErrored(true)}
    />
  )
}

function truncateDisplayName(name: string): string {
  if (name.length > 16) return name.slice(0, 13) + "..."
  return name
}

function formatCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `$${(value / 1_000).toFixed(2)}k`
  return `$${value.toFixed(2)}`
}

function formatCents(price: number): string {
  return `${Math.round(price * 100)}\u00A2`
}

// ---------------------------------------------------------------------------
// SortableHeader
// ---------------------------------------------------------------------------

interface SortableHeaderProps {
  label: string
  field: TraderSortField
  currentSort: TraderSortField
  direction: "asc" | "desc"
  onSort: (field: TraderSortField) => void
  className?: string
}

function SortableHeader({ label, field, currentSort, direction, onSort, className }: SortableHeaderProps) {
  const isActive = currentSort === field
  return (
    <TableHead
      className={cn(
        "h-9 cursor-pointer select-none px-1.5 text-xs font-medium tracking-wide text-muted-foreground transition-colors hover:text-foreground",
        isActive && "text-foreground",
        className,
      )}
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-0.5 justify-end whitespace-nowrap">
        {label}
        {isActive ? (
          direction === "desc" ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronUp className="h-3 w-3" />
          )
        ) : (
          <ChevronsUpDown className="h-3 w-3 opacity-40" />
        )}
      </div>
    </TableHead>
  )
}

// ---------------------------------------------------------------------------
// TraderRow
// ---------------------------------------------------------------------------

function TraderRow({
  trader,
  isFavorite,
  onTraderClick,
  onCopyTradeClick,
  lists = [],
}: {
  trader: TraderListItem
  isFavorite: boolean
  onTraderClick?: (t: TraderListItem) => void
  onCopyTradeClick?: (address: string) => void
  lists?: WalletList[]
}) {
  return (
    <TableRow
      className="border-border hover:bg-secondary/50 cursor-pointer min-h-[56px] overflow-visible"
      onClick={() => onTraderClick?.(trader)}
    >
      {/* Rank + Star */}
      <TableCell className="align-middle px-1.5 py-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono text-muted-foreground w-4 text-right">
            {trader.rank}
          </span>
          <AddToListPopover
            address={trader.address}
            displayName={trader.displayName}
            lists={lists}
          >
            <button
              type="button"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Star
                className={cn("h-3 w-3", isFavorite && "fill-primary text-primary")}
              />
            </button>
          </AddToListPopover>
        </div>
      </TableCell>

      <TableCell className="align-middle px-1.5 py-2 overflow-visible">
        <div className="flex items-center gap-2">
          <div className="relative h-10 w-10 shrink-0">
            <TraderAvatar src={trader.avatarUrl} alt={trader.displayName} />
            <span
              className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-card shadow-sm"
              aria-hidden
            >
              <img
                src="/polymarket/logos/icon-blue.svg"
                alt=""
                className="h-2.5 w-2.5 object-contain"
              />
            </span>
          </div>
          <div className="min-w-0 flex flex-1 flex-col justify-center gap-0.5">
            <div className="flex items-center gap-1">
              <span className="text-sm font-medium text-foreground">
                {truncateDisplayName(trader.displayName)}
              </span>
              {trader.verified && (
                <div className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm bg-blue-500">
                  <svg viewBox="0 0 10 10" className="h-2 w-2 fill-current text-white">
                    <polygon points="5,0 6.1,3.5 10,3.5 7,5.7 8.1,9.5 5,7.2 1.9,9.5 3,5.7 0,3.5 3.9,3.5" />
                  </svg>
                </div>
              )}
            </div>
            {/* Hug copy to address: avoid flex-1 on text (it stretched the line and left a dead gap before the icon) */}
            <div className="inline-flex max-w-full items-center gap-1">
              <span className="min-w-0 font-mono text-xs tabular-nums text-muted-foreground">
                {shortenAddress(trader.address)}
              </span>
              <button
                type="button"
                title="Copy address"
                onClick={(e) => {
                  e.stopPropagation()
                  void navigator.clipboard
                    .writeText(trader.address)
                    .then(() => toast.success("Address copied"))
                    .catch(() => toast.error("Could not copy"))
                }}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </TableCell>

      {/* Win Rate */}
      <TableCell className="text-right align-middle px-1.5 py-2">
        <span
          className={cn(
            "text-xs font-mono font-semibold tabular-nums",
            trader.winRate >= 50
              ? "text-success"
              : trader.winRate > 0
                ? "text-destructive"
                : "text-muted-foreground",
          )}
        >
          {trader.winRate.toFixed(1)}%
        </span>
      </TableCell>

      {/* Avg Entry */}
      <TableCell className="text-right align-middle px-1.5 py-2">
        <span className="text-xs font-mono">
          {trader.avgEntry > 0 ? formatCents(trader.avgEntry) : "\u2014"}
        </span>
      </TableCell>

      {/* Avg Trade */}
      <TableCell className="text-right align-middle px-1.5 py-2 hidden lg:table-cell">
        <span className="text-xs font-mono">
          {trader.avgTrade > 0 ? formatCompact(trader.avgTrade) : "\u2014"}
        </span>
      </TableCell>

      {/* Sharpe Ratio */}
      <TableCell className="hidden px-1.5 py-2 text-right align-middle lg:table-cell">
        {trader.sharpeRatio !== 0 ? (
          <span
            className={cn(
              "text-xs font-mono font-semibold tabular-nums",
              trader.sharpeRatio > 0 ? "text-success" : "text-destructive",
            )}
          >
            {trader.sharpeRatio.toFixed(2)}
          </span>
        ) : (
          <span className="text-xs font-mono tabular-nums text-muted-foreground">{"\u2014"}</span>
        )}
      </TableCell>

      {/* Trades */}
      <TableCell className="text-right align-middle px-1.5 py-2">
        <span className="text-xs font-mono">
          {trader.trades.toLocaleString()}
        </span>
      </TableCell>

      {/* Pnl % */}
      <TableCell className="text-right align-middle px-1.5 py-2">
        <span
          className={cn(
            "text-xs font-mono font-semibold",
            trader.roi >= 0 ? "text-success" : "text-destructive",
          )}
        >
          {trader.roi >= 0 ? "+" : ""}{trader.roi.toFixed(2)}%
        </span>
      </TableCell>

      {/* Volume */}
      <TableCell className="text-right align-middle px-1.5 py-2 hidden lg:table-cell">
        <span className="text-xs font-mono">{formatCompact(trader.volume)}</span>
      </TableCell>

      {/* Absolute PNL */}
      <TableCell className="text-right align-middle px-1.5 py-2">
        <span
          className={cn(
            "text-xs font-mono font-semibold",
            trader.pnl >= 0 ? "text-success" : "text-destructive",
          )}
        >
          {trader.pnl >= 0 ? "+" : ""}{formatCompact(trader.pnl)}
        </span>
      </TableCell>

      {/* Copy Trade */}
      <TableCell className="align-middle px-1.5 py-2 w-[36px]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onCopyTradeClick?.(trader.address)
          }}
          className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
          title="Copy trade"
        >
          <Copy className="h-3 w-3" />
        </button>
      </TableCell>
    </TableRow>
  )
}

// ---------------------------------------------------------------------------
// TraderListTable
// ---------------------------------------------------------------------------

export interface TraderListTableProps {
  traders: TraderListItem[]
  sortField: TraderSortField
  sortDirection: "asc" | "desc"
  onSortChange: (field: TraderSortField) => void
  onTraderClick?: (trader: TraderListItem) => void
  onCopyTradeClick?: (address: string) => void
  onFavoriteClick?: (address: string) => void
  favorites?: Set<string>
  lists?: WalletList[]
  onLoadMore?: () => void
  hasMore?: boolean
}

export function TraderListTable({
  traders,
  sortField,
  sortDirection,
  onSortChange,
  onTraderClick,
  onCopyTradeClick,
  onFavoriteClick,
  favorites = new Set(),
  lists = [],
  onLoadMore,
  hasMore = false,
}: TraderListTableProps) {
  const loadMoreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !hasMore || !onLoadMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore()
      },
      { rootMargin: "400px" },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, onLoadMore, traders.length])

  return (
    <div className="flex flex-col w-full">
      <div className="border border-border rounded-md w-full overflow-hidden">
        <Table className="w-full">
          <TableHeader>
            <TableRow className="h-9 border-border hover:bg-transparent">
              <TableHead className="h-9 w-[42px] px-1.5 text-xs font-medium tracking-wide text-muted-foreground" />
              <TableHead className="h-9 px-1.5 text-xs font-medium tracking-wide text-muted-foreground">
                Name
              </TableHead>
              <SortableHeader label="Win Rate" field="winRate" currentSort={sortField} direction={sortDirection} onSort={onSortChange} />
              <SortableHeader label="Avg Entry" field="avgEntry" currentSort={sortField} direction={sortDirection} onSort={onSortChange} />
              <SortableHeader label="Avg Trade" field="avgTrade" currentSort={sortField} direction={sortDirection} onSort={onSortChange} className="hidden lg:table-cell" />
              <SortableHeader label="Sharpe" field="sharpeRatio" currentSort={sortField} direction={sortDirection} onSort={onSortChange} className="hidden lg:table-cell" />
              <SortableHeader label="Trades" field="trades" currentSort={sortField} direction={sortDirection} onSort={onSortChange} />
              <SortableHeader label="Pnl %" field="roi" currentSort={sortField} direction={sortDirection} onSort={onSortChange} />
              <SortableHeader label="Volume" field="volume" currentSort={sortField} direction={sortDirection} onSort={onSortChange} className="hidden lg:table-cell" />
              <SortableHeader label="Abs PNL" field="pnl" currentSort={sortField} direction={sortDirection} onSort={onSortChange} />
              <TableHead className="h-9 w-[36px] px-1.5" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {traders.map((trader) => (
              <TraderRow
                key={`${trader.rank}-${trader.address}`}
                trader={trader}
                isFavorite={favorites.has(trader.address) || favorites.has(trader.address.toLowerCase())}
                onTraderClick={onTraderClick}
                onCopyTradeClick={onCopyTradeClick}
                lists={lists}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      {hasMore && (
        <div
          ref={loadMoreRef}
          className="flex justify-center items-center py-4 w-full text-muted-foreground"
        >
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
    </div>
  )
}
