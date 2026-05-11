"use client"

import { useState } from "react"
import { Plus, Search, ChevronDown, Circle, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn, shortenAddress, timeAgo } from "@/lib/utils"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { toast } from "@/lib/toast"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/client"
import { useAddTrackedWallet } from "@/lib/api/gen/hooks/trackerController/useAddTrackedWallet"
import type { Top100WalletDto } from "@/lib/api/gen/models/Top100WalletDto"
import type { TrackedWallet, WalletCategory } from "@/lib/types/wallet-tracker"
import { PnlSparkline } from "@/components/ui/pnl-sparkline"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import { useTrackWallet } from "@/hooks/use-track-wallet"

const categoryColors: Record<string, string> = {
  whale: "bg-blue-500",
  kol: "bg-purple-500",
  insider: "bg-amber-500",
  custom: "bg-gray-500",
  unknown: "bg-gray-500",
}

const categoryLabels: Record<string, string> = {
  whale: "Whale",
  kol: "KOL",
  insider: "Insider",
  custom: "Custom",
  unknown: "Unknown",
}

interface WalletTrackerSidebarProps {
  wallets: TrackedWallet[]
  selectedWallet: string | null
  onSelectWallet: (address: string | null) => void
  search: string
  onSearchChange: (value: string) => void
  onCounterTradeClick?: () => void
}

export function WalletTrackerSidebar({
  wallets,
  selectedWallet,
  onSelectWallet,
  search,
  onSearchChange,
  onCounterTradeClick,
}: WalletTrackerSidebarProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [filterPill, setFilterPill] = useState<"all" | "profitable" | "losing">("all")
  const [newAddress, setNewAddress] = useState("")
  const [newName, setNewName] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<WalletCategory>("whale")
  const [selectedAlertMode, setSelectedAlertMode] = useState<"both" | "buys" | "sells">("both")
  const [traderProfileOpen, setTraderProfileOpen] = useState(false)
  const [traderProfileAddress, setTraderProfileAddress] = useState<string>()

  const queryClient = useQueryClient()
  const { isTracked, toggleTrack } = useTrackWallet()

  const { data: suggestedData, isLoading: suggestedLoading } = useQuery({
    queryKey: ['tracker', 'suggested'],
    queryFn: () => api.get<{ wallets: Top100WalletDto[] }>('/tracker/suggested'),
    staleTime: 10 * 60 * 1000,
  })

  const suggestedWallets = suggestedData?.wallets ?? []

  const addWallet = useAddTrackedWallet({
    mutation: {
      onSuccess: (_data, variables) => {
        toast.success(`Now tracking ${variables.data.displayName ?? 'wallet'}`)
        queryClient.invalidateQueries({ queryKey: ['tracker'] })
      },
    },
  })

  const trackedWallets = wallets.filter(w => w.following)
  const totalValue = trackedWallets.reduce((sum, w) => sum + (w.volume || 0), 0)
  const totalPnl = trackedWallets.reduce((sum, w) => sum + (w.pnl || 0), 0)
  const activeCount = trackedWallets.filter(w => w.activePositions > 0).length
  const inactiveCount = trackedWallets.length - activeCount
  const alertCount = trackedWallets.filter(w => w.pnl < -1000).length

  const filteredWallets = trackedWallets.filter((w) => {
    if (!search.trim() && filterPill === "all") return true
    
    let matches = true
    if (search.trim()) {
      const q = search.toLowerCase()
      matches = w.displayName.toLowerCase().includes(q) || w.address.toLowerCase().includes(q)
    }
    
    if (filterPill === "profitable") matches = matches && w.pnl > 0
    if (filterPill === "losing") matches = matches && w.pnl < 0
    
    return matches
  })

  return (
    <div className="w-full bg-background border-r border-border flex flex-col h-full overflow-hidden">
      {/* Header Section */}
      <div className="p-3 space-y-3">
        {/* Title Row */}
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Tracked Wallets</h2>
          <div className="bg-primary text-primary-foreground px-2 py-0.5 rounded text-xs font-bold">
            {trackedWallets.length}
          </div>
        </div>

        {/* Summary Card */}
        <div className="bg-card border border-border rounded-lg p-3 space-y-2.5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] text-muted-foreground font-medium">Total Tracked Value</div>
              <div className="text-[22px] font-bold font-mono">${(totalValue / 1000).toFixed(1)}K</div>
            </div>
            <div className={cn(
              "px-2 py-1 rounded text-[11px] font-semibold",
              totalPnl >= 0 ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
            )}>
              {totalPnl >= 0 ? "+" : "-"}${(Math.abs(totalPnl) / 1000).toFixed(1)}K ({totalValue > 0 ? `${totalPnl >= 0 ? "+" : ""}${((totalPnl / totalValue) * 100).toFixed(1)}%` : "0%"})
            </div>
          </div>
          
          <div className="h-px bg-border" />
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Circle className="h-1.5 w-1.5 fill-success text-success" />
              <span className="text-[11px] text-muted-foreground font-mono">{activeCount} Active</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Circle className="h-1.5 w-1.5 fill-muted-foreground text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground font-mono">{inactiveCount} Inactive</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Circle className="h-1.5 w-1.5 fill-destructive text-destructive" />
              <span className="text-[11px] text-destructive font-mono">{alertCount} Alert</span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Wallet Section */}
      <div className="px-3 pb-2 space-y-2">
        <Button 
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Wallet
        </Button>
        
        {showAddForm && (
          <div className="bg-card border border-border rounded-lg p-3 space-y-2.5">
            <div>
              <label className="text-[11px] text-muted-foreground font-medium">Wallet Address</label>
              <Input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="0x..."
                className="mt-1 h-8 text-xs bg-background"
              />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground font-medium">Custom Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Enter name..."
                className="mt-1 h-8 text-xs bg-background"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-medium">Category</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-6 text-xs">
                    {categoryLabels[selectedCategory]} <ChevronDown className="h-3 w-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[100px]">
                  {(["whale", "kol", "insider", "custom"] as WalletCategory[]).map((cat) => (
                    <DropdownMenuItem
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className="text-xs flex items-center justify-between"
                    >
                      {categoryLabels[cat]}
                      {selectedCategory === cat && <Check className="h-3 w-3 ml-2" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-medium">Alerts</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-6 text-xs">
                    {selectedAlertMode.charAt(0).toUpperCase() + selectedAlertMode.slice(1)} <ChevronDown className="h-3 w-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[100px]">
                  {(["both", "buys", "sells"] as const).map((mode) => (
                    <DropdownMenuItem
                      key={mode}
                      onClick={() => setSelectedAlertMode(mode)}
                      className="text-xs flex items-center justify-between"
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      {selectedAlertMode === mode && <Check className="h-3 w-3 ml-2" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-8"
              disabled={!newAddress.trim() || addWallet.isPending}
              onClick={() => {
                if (!newAddress.trim()) return
                addWallet.mutate({
                  data: {
                    address: newAddress.trim(),
                    displayName: newName.trim() || undefined,
                    category: selectedCategory,
                  },
                }, {
                  onSuccess: () => {
                    setNewAddress("")
                    setNewName("")
                    setShowAddForm(false)
                  },
                })
              }}
            >
              {addWallet.isPending ? "Tracking..." : "Track Wallet"}
            </Button>
          </div>
        )}
      </div>

      {/* Search Section */}
      <div className="px-4 py-2.5 border-b border-border space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search wallets..."
            className="pl-9 h-8 bg-secondary text-xs"
          />
        </div>
        
        <div className="flex gap-1.5">
          {(["all", "profitable", "losing"] as const).map((pill) => (
            <button
              key={pill}
              onClick={() => setFilterPill(pill)}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-medium capitalize transition-colors",
                filterPill === pill
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      {/* Resizable tracked / suggested panels */}
      <ResizablePanelGroup orientation="vertical" className="flex-1 min-h-0">
        {/* Tracked Wallets Panel */}
        <ResizablePanel defaultSize="60%" minSize="20%" className="overflow-hidden">
          <div className="h-full overflow-y-auto">
            {filteredWallets.map((wallet) => {
              const isSelected = selectedWallet === wallet.address
              const isActive = wallet.activePositions > 0

              return (
                <div
                  key={wallet.address}
                  onClick={() => onSelectWallet(isSelected ? null : wallet.address)}
                  className={cn(
                    "p-3.5 border-b border-border cursor-pointer transition-colors",
                    isSelected ? "bg-primary/5 border-primary/20" : "hover:bg-secondary/30"
                  )}
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-muted to-muted-foreground/20 flex items-center justify-center">
                      <span className="text-xs font-bold text-foreground">
                        {wallet.displayName.charAt(0)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-sm font-semibold truncate">{wallet.displayName}</span>
                        <div className={cn(
                          "px-1.5 py-0.5 rounded text-[9px] font-bold text-white",
                          categoryColors[wallet.category] ?? "bg-gray-500"
                        )}>
                          {categoryLabels[wallet.category] ?? wallet.category}
                        </div>
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {shortenAddress(wallet.address)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={cn(
                        "text-[13px] font-semibold font-mono",
                        wallet.pnl >= 0 ? "text-success" : "text-destructive"
                      )}>
                        {wallet.pnl >= 0 ? "+" : ""}${(Math.abs(wallet.pnl) / 1000).toFixed(1)}K
                      </div>
                      <div className={cn(
                        "text-[9px] font-mono",
                        wallet.pnl >= 0 ? "text-success" : "text-destructive"
                      )}>
                        {wallet.pnl >= 0 ? "+" : ""}{wallet.volume > 0 ? ((wallet.pnl / wallet.volume) * 100).toFixed(1) : "0.0"}%
                      </div>
                    </div>

                    <Circle className={cn(
                      "h-1.5 w-1.5 shrink-0",
                      isActive ? "fill-success text-success" : "fill-muted-foreground text-muted-foreground"
                    )} />
                  </div>

                  {/* Sparkline Row */}
                  <div className="flex items-center gap-2">
                    <PnlSparkline
                      data={wallet.pnlSparkline}
                      width={120}
                      height={20}
                      positive={wallet.pnl >= 0}
                      className="flex-1"
                    />
                    <span className="text-[9px] text-muted-foreground font-mono shrink-0">
                      {timeAgo(wallet.lastActivity)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />

        {/* Suggested Wallets Panel */}
        <ResizablePanel defaultSize="40%" minSize="15%" className="overflow-hidden flex flex-col">
          <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border shrink-0">
            <span className="text-xs font-medium text-muted-foreground">Suggested Wallets</span>
            <div className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-[9px] font-bold">
              {suggestedWallets.length}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {suggestedLoading ? (
              <div className="space-y-0">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-2.5 px-4 py-2">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-2 w-24" />
                    </div>
                    <Skeleton className="h-6 w-12" />
                  </div>
                ))}
              </div>
            ) : suggestedWallets.length === 0 ? (
              <div className="px-4 py-3 text-center">
                <span className="text-[11px] text-muted-foreground">No suggestions available</span>
              </div>
            ) : (
              suggestedWallets.map((suggested) => (
                <div
                  key={suggested.address}
                  className="flex items-center gap-2.5 px-4 py-2 hover:bg-secondary/30 transition-colors cursor-pointer"
                  onClick={() => {
                    setTraderProfileAddress(suggested.address)
                    setTraderProfileOpen(true)
                  }}
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-muted to-muted-foreground/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-foreground">
                      {suggested.displayName.charAt(0)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{suggested.displayName}</div>
                    <div className="text-[9px] text-muted-foreground font-mono">
                      {shortenAddress(suggested.address)}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-[10px] px-2"
                    disabled={addWallet.isPending}
                    onClick={(e) => {
                      e.stopPropagation()
                      addWallet.mutate({
                        data: {
                          address: suggested.address,
                          displayName: suggested.displayName,
                          category: typeof suggested.category === 'string' ? suggested.category : undefined,
                        },
                      })
                    }}
                  >
                    Track
                  </Button>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2 border-t border-border text-[10px] text-muted-foreground shrink-0">
            <span>Active: {activeCount}/{trackedWallets.length}</span>
            <span>Alerts: {alertCount}</span>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      <TraderProfileModal
        open={traderProfileOpen}
        onOpenChange={setTraderProfileOpen}
        address={traderProfileAddress}
        onToggleTrack={toggleTrack}
        isTracked={traderProfileAddress ? isTracked(traderProfileAddress) : false}
      />
    </div>
  )
}