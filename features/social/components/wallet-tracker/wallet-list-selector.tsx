"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { ChevronDown, Sparkles, Star, Plus, Heart } from "lucide-react"
import type { WalletList } from "@/lib/types/wallet-list"

export const FAVORITES_LIST_ID = "__favorites__"

interface WalletListSelectorProps {
  lists: WalletList[]
  selectedListId: string | null
  onSelectList: (listId: string | null) => void
  onCreateList: () => void
  favoritesCount?: number
}

export function WalletListSelector({
  lists,
  selectedListId,
  onSelectList,
  onCreateList,
  favoritesCount = 0,
}: WalletListSelectorProps) {
  const isFavoritesSelected = selectedListId === FAVORITES_LIST_ID
  const selectedList = isFavoritesSelected ? null : lists.find((l) => l.id === selectedListId)
  const displayName = isFavoritesSelected ? "Favorites" : (selectedList?.name ?? "All")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-secondary text-sm font-medium hover:bg-secondary/80 transition-colors">
          {isFavoritesSelected ? (
            <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
          ) : selectedList?.type === "DYNAMIC" ? (
            <Sparkles className="h-3.5 w-3.5 text-info" />
          ) : selectedList ? (
            <Star className="h-3.5 w-3.5 text-muted-foreground" />
          ) : null}
          <span>{displayName}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[220px]">
        <DropdownMenuRadioGroup
          value={selectedListId ?? "all"}
          onValueChange={(v) => onSelectList(v === "all" ? null : v)}
        >
          <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>

          {/* Favorites - tracked wallets from Top Traders */}
          <DropdownMenuRadioItem value={FAVORITES_LIST_ID}>
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Heart className="h-3 w-3 text-primary fill-primary shrink-0" />
                <span className="truncate">Favorites</span>
              </div>
              {favoritesCount > 0 && (
                <Badge
                  variant="secondary"
                  className="text-[9px] font-medium px-1.5 py-0 shrink-0 text-primary border-primary/30"
                >
                  {favoritesCount}
                </Badge>
              )}
            </div>
          </DropdownMenuRadioItem>

          {lists.map((list) => (
            <DropdownMenuRadioItem key={list.id} value={list.id}>
              <div className="flex items-center justify-between w-full gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {list.type === "DYNAMIC" ? (
                    <Sparkles className="h-3 w-3 text-info shrink-0" />
                  ) : (
                    <Star className="h-3 w-3 text-muted-foreground shrink-0" />
                  )}
                  <span className="truncate">{list.name}</span>
                </div>
                <Badge
                  variant="secondary"
                  className={`text-[9px] font-medium px-1.5 py-0 shrink-0 ${
                    list.type === "DYNAMIC" ? "text-info border-info/30" : "text-muted-foreground"
                  }`}
                >
                  {list.type}
                </Badge>
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <button
          onClick={onCreateList}
          className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary rounded-sm transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Create List
        </button>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
