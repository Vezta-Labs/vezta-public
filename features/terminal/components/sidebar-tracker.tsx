"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  Plus,
  Circle,
  Bell,
  Wifi,
  ArrowUpDown,
  Copy,
  Trash2,
  Loader2,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn, shortenAddress, timeAgo, formatUsd } from "@/lib/utils"
import { useTrackerFeed, type TrackerFeedItem } from "@/hooks/use-tracker-feed"
import { useTrackWallet } from "@/hooks/use-track-wallet"
import { useSidebarWallets, type SidebarWalletItem } from "@/hooks/use-sidebar-wallets"
import { toast } from "@/lib/toast"
import { SidebarTrackerAddWalletModal } from "./sidebar-tracker-add-wallet-modal"

type TrackerTab = "manager" | "trades"

export function SidebarTracker() {
  const [tab, setTab] = useState<TrackerTab>("manager")
  const [search, setSearch] = useState("")
  const [addWalletOpen, setAddWalletOpen] = useState(false)

  const { toggleTrack } = useTrackWallet()
  const { wallets: allWallets } = useSidebarWallets()

  const filtered = allWallets.filter((w) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      w.displayName.toLowerCase().includes(q) ||
      w.address.toLowerCase().includes(q)
    )
  })

  return (
    <div className="flex flex-col h-full">
      {/* Tab Bar + Actions */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-border">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab("manager")}
            className={cn(
              "px-2 py-0.5 rounded text-[13px] font-medium transition-colors",
              tab === "manager"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Manager
          </button>
          <button
            onClick={() => setTab("trades")}
            className={cn(
              "px-2 py-0.5 rounded text-[13px] font-medium transition-colors",
              tab === "trades"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Trades
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button className="p-1 text-muted-foreground hover:text-foreground transition-colors">
            <Bell className="h-4 w-4" />
          </button>
          <button className="p-1 text-success hover:text-success/80 transition-colors">
            <Wifi className="h-4 w-4" />
          </button>
        </div>
      </div>

      {tab === "manager" ? (
        <ManagerView
          search={search}
          onSearchChange={setSearch}
          wallets={filtered}
          onRemoveWallet={(address) => toggleTrack(address)}
          onAddWallet={() => setAddWalletOpen(true)}
        />
      ) : (
        <TradesView hasWallets={allWallets.length > 0} />
      )}

      <SidebarTrackerAddWalletModal
        open={addWalletOpen}
        onOpenChange={setAddWalletOpen}
      />
    </div>
  )
}

function ManagerView({
  search,
  onSearchChange,
  wallets,
  onRemoveWallet,
  onAddWallet,
}: {
  search: string
  onSearchChange: (v: string) => void
  wallets: SidebarWalletItem[]
  onRemoveWallet: (address: string) => void
  onAddWallet: () => void
}) {
  return (
    <>
      {/* Search + Actions */}
      <div className="px-2 py-1.5 border-b border-border space-y-1.5">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name or addr..."
              className="h-7 pl-7 text-[13px] bg-secondary border-none"
            />
          </div>
          {/* <button className="text-xs text-muted-foreground hover:text-foreground px-1.5 py-1 rounded bg-secondary font-medium shrink-0 transition-colors">
            Import / Export
          </button> */}
          <Button
            size="sm"
            className="h-7 text-xs px-2.5 bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
            onClick={onAddWallet}
          >
            Add Wallet
          </Button>
        </div>
      </div>

      {/* Table Header */}
      <div className="flex items-center px-2 py-1 text-xs text-muted-foreground font-medium border-b border-border bg-[#080808]">
        <span className="w-8 shrink-0">Age</span>
        <span className="flex-1 ml-1">Name</span>
        <span className="w-10 text-right shrink-0">Pos</span>
        <span className="w-24 text-right shrink-0">Actions</span>
      </div>

      {/* Wallet List */}
      <div className="flex-1 overflow-y-auto">
        {wallets.map((wallet) => (
          <WalletRow key={wallet.address} wallet={wallet} onRemove={onRemoveWallet} />
        ))}
        {wallets.length === 0 && (
          <div className="flex items-center justify-center py-8 text-[13px] text-muted-foreground">
            No tracked wallets
          </div>
        )}
      </div>
    </>
  )
}

function WalletRow({ wallet, onRemove }: { wallet: SidebarWalletItem; onRemove: (address: string) => void }) {
  const router = useRouter()
  const isActive = wallet.activePositions > 0
  const lastActive = getRelativeTime(wallet.lastActivity)

  return (
    <div
      className="flex items-center gap-2 px-2 py-2 hover:bg-secondary/50 transition-colors cursor-pointer border-b border-border/50"
      onClick={() => router.push(`/trackers?wallet=${encodeURIComponent(wallet.address)}`)}
    >
      {/* Age */}
      <span className="text-xs text-muted-foreground font-mono w-8 shrink-0">
        {lastActive}
      </span>

      {/* Name + Copy */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-[13px] font-medium truncate">
          {wallet.displayName}
        </span>
        <Copy
          className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          onClick={(e) => {
            e.stopPropagation()
            navigator.clipboard.writeText(wallet.address)
            toast.success("Address copied")
          }}
        />
      </div>

      {/* Positions */}
      <div className="w-10 text-right shrink-0">
        <span className="text-xs font-mono text-muted-foreground">
          {wallet.activePositions > 0 ? wallet.activePositions : "—"}
        </span>
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-1 w-24 justify-end shrink-0">
        <button className="p-0.5 text-muted-foreground hover:text-foreground transition-colors">
          <Bell className="h-3.5 w-3.5" />
        </button>
        <button className="p-0.5 text-muted-foreground hover:text-success transition-colors">
          <Circle
            className={cn(
              "h-3.5 w-3.5",
              isActive
                ? "fill-success text-success"
                : "fill-muted-foreground/30 text-muted-foreground"
            )}
          />
        </button>
        <button className="p-0.5 text-muted-foreground hover:text-foreground transition-colors">
          <Wifi className="h-3.5 w-3.5" />
        </button>
        <button className="p-0.5 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowUpDown className="h-3.5 w-3.5" />
        </button>
        {wallet.isFavorited && (
          <button
            className="p-0.5 text-muted-foreground hover:text-destructive transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onRemove(wallet.address)
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

const typeBadgeStyles: Record<string, string> = {
  buy: "border-success/30 text-success bg-success/10",
  sell: "border-destructive/30 text-destructive bg-destructive/10",
  claim: "border-primary/30 text-primary bg-primary/10",
  deposit: "border-blue-400/30 text-blue-400 bg-blue-400/10",
  withdrawal: "border-amber-400/30 text-amber-400 bg-amber-400/10",
}

function TradesView({ hasWallets }: { hasWallets: boolean }) {
  const router = useRouter()
  const { data, isLoading, error } = useTrackerFeed(undefined, {
    limit: 50,
    enabled: hasWallets,
  })

  if (!hasWallets) {
    return (
      <div className="flex-1 flex items-center justify-center text-[13px] text-muted-foreground">
        <div className="text-center space-y-1">
          <ArrowUpDown className="h-5 w-5 mx-auto text-muted-foreground/50" />
          <p>No recent trades</p>
          <p className="text-xs">Track wallets to see their trades here</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center text-[13px] text-muted-foreground">
        <p>Failed to load trades</p>
      </div>
    )
  }

  const trades: TrackerFeedItem[] = data?.activity ?? []

  if (trades.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-[13px] text-muted-foreground">
        <div className="text-center space-y-1">
          <ArrowUpDown className="h-5 w-5 mx-auto text-muted-foreground/50" />
          <p>No recent trades</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {trades.map((trade, idx) => (
        <div
          key={`${trade.trader}-${trade.timestamp}-${idx}`}
          className="flex items-start gap-2 px-2 py-1.5 hover:bg-secondary/50 transition-colors cursor-pointer border-b border-border/50"
          onClick={() => trade.marketSlug ? router.push(`/market/${trade.marketSlug}`) : undefined}
        >
          {/* Type badge */}
          <span
            className={cn(
              "shrink-0 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium uppercase border",
              typeBadgeStyles[trade.type] ?? "border-border text-muted-foreground"
            )}
          >
            {trade.type}
          </span>

          {/* Market + trader info */}
          <div className="flex-1 min-w-0">
            <p className="text-[12px] leading-tight truncate text-foreground">
              {trade.marketTitle}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] text-muted-foreground font-mono truncate">
                {trade.traderDisplayName}
              </span>
              <span
                className={cn(
                  "text-[10px] font-mono uppercase",
                  trade.side === "yes" ? "text-success" : "text-destructive"
                )}
              >
                {trade.side}
              </span>
            </div>
          </div>

          {/* Amount + time */}
          <div className="shrink-0 text-right">
            <p className="text-[12px] font-mono text-foreground">
              {formatUsd(trade.amount)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {timeAgo(trade.timestamp)}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

function getRelativeTime(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return "today"
  if (diffDays === 1) return "1d"
  return `${diffDays}d`
}
