"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Plus, Sparkles, Filter, Heart } from "lucide-react"
import { WalletListSelector, FAVORITES_LIST_ID } from "./wallet-list-selector"
import { WalletsTabTable } from "./wallets-tab-table"
import { TrackedWalletsTradesTable } from "./tracked-wallets-trades-table"
import type { WalletList, WalletListEntry } from "@/lib/types/wallet-list"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const SUB_TABS = ["Wallets", "Trades", "Net Flows"] as const
type SubTab = (typeof SUB_TABS)[number]

type TradeFilter = "all" | "whales" | "longshots"

interface TrackedWalletsViewProps {
  lists: WalletList[]
  selectedListId: string | null
  onSelectList: (listId: string | null) => void
  wallets: WalletListEntry[]
  favoriteWallets?: WalletListEntry[]
  isLoading?: boolean
  onCreateList: () => void
  onAddWallet: () => void
  onWalletClick?: (address: string) => void
}

export function TrackedWalletsView({
  lists,
  selectedListId,
  onSelectList,
  wallets,
  favoriteWallets = [],
  isLoading,
  onCreateList,
  onAddWallet,
  onWalletClick,
}: TrackedWalletsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("Wallets")
  const [search, setSearch] = useState("")
  const [tradeFilter, setTradeFilter] = useState<TradeFilter>("all")

  const isFavoritesSelected = selectedListId === FAVORITES_LIST_ID
  const selectedList = isFavoritesSelected ? null : lists.find((l) => l.id === selectedListId)

  // Use favorites when that list is selected, otherwise use regular wallets
  const displayWallets = isFavoritesSelected ? favoriteWallets : wallets

  const filteredWallets = search
    ? displayWallets.filter(
        (w) =>
          w.displayName.toLowerCase().includes(search.toLowerCase()) ||
          w.address.toLowerCase().includes(search.toLowerCase()),
      )
    : displayWallets

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tabs + list selector + controls row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border">
        <div className="flex items-center gap-3">
          {/* Sub-tabs */}
          <div className="flex items-center gap-0.5">
            {SUB_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                className={cn(
                  "px-3 py-1.5 rounded text-sm transition-colors",
                  activeSubTab === tab
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* List selector */}
          <WalletListSelector
            lists={lists}
            selectedListId={selectedListId}
            onSelectList={onSelectList}
            onCreateList={onCreateList}
            favoritesCount={favoriteWallets.length}
          />

          {/* Dynamic list refresh indicator */}
          {selectedList?.type === "DYNAMIC" && (
            <Sparkles className="h-4 w-4 text-info" />
          )}

          {/* Favorites indicator */}
          {isFavoritesSelected && (
            <Heart className="h-4 w-4 text-primary fill-primary" />
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Trade filter dropdown (only shown on Trades tab) */}
          {activeSubTab === "Trades" && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shrink-0 capitalize"
                >
                  <Filter className="h-3.5 w-3.5" />
                  {tradeFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                <DropdownMenuItem onClick={() => setTradeFilter("all")}>
                  <div className="flex flex-col gap-0.5">
                    <div className="font-medium">All Trades</div>
                    <div className="text-xs text-muted-foreground">
                      Show all recent trades
                    </div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTradeFilter("whales")}>
                  <div className="flex flex-col gap-0.5">
                    <div className="font-medium">Whales</div>
                    <div className="text-xs text-muted-foreground">
                      Trades &gt; $1,000
                    </div>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTradeFilter("longshots")}>
                  <div className="flex flex-col gap-0.5">
                    <div className="font-medium">Longshots</div>
                    <div className="text-xs text-muted-foreground">
                      Token price &lt; $0.10
                    </div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <div className="relative flex-1 sm:flex-initial sm:w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search Wallet..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-8 rounded-md bg-secondary border border-border text-[13px]"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onAddWallet}
            className="gap-1.5 shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Wallet
          </Button>
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto">
        {activeSubTab === "Wallets" && (
          <WalletsTabTable
            wallets={filteredWallets}
            lists={lists}
            isLoading={isLoading}
            onWalletClick={onWalletClick}
          />
        )}
        {activeSubTab === "Trades" && (
          <TrackedWalletsTradesTable
            listId={selectedListId}
            filter={tradeFilter}
            lists={lists}
            isLoading={isLoading}
          />
        )}
        {activeSubTab === "Net Flows" && (
          <div className="flex items-center justify-center py-20">
            <div className="text-sm text-muted-foreground">Net Flows view coming soon</div>
          </div>
        )}
      </div>
    </div>
  )
}
