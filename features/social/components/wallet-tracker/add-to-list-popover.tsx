"use client"

import { useState, useRef, useEffect } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Star, Heart, Check, Plus, Loader2 } from "lucide-react"
import type { WalletList } from "@/lib/types/wallet-list"
import { useWalletListControllerAddWalletsToList } from "@/lib/api/gen/hooks/walletListsController/useWalletListControllerAddWalletsToList"
import { useAddTrackedWallet, useRemoveTrackedWallet, useGetTrackedWallets, getTrackedWalletsQueryKey } from "@/lib/api/gen/hooks/trackerController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

const FAVORITES_LIST_ID = "__favorites__"

interface AddToListPopoverProps {
  address: string
  displayName?: string
  lists: WalletList[]
  children: React.ReactNode
}

export function AddToListPopover({
  address,
  displayName,
  lists,
  children,
}: AddToListPopoverProps) {
  const [open, setOpen] = useState(false)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const queryClient = useQueryClient()

  const [trackedAddresses, setTrackedAddresses] = useState<Set<string>>(new Set())
  const { data: trackedWalletsData } = useGetTrackedWallets(undefined, {
    query: { staleTime: 30000 },
  })

  useEffect(() => {
    const addresses = new Set<string>()
    if (trackedWalletsData?.wallets) {
      for (const w of trackedWalletsData.wallets) {
        addresses.add(w.address.toLowerCase())
      }
    }
    setTrackedAddresses(addresses)
  }, [trackedWalletsData])

  const isFavorited = trackedAddresses.has(address.toLowerCase())

  const { mutate: addToList, isPending: isAddingToList } = useWalletListControllerAddWalletsToList()
  const { mutate: addToFavorites, isPending: isAddingToFavorites } = useAddTrackedWallet()
  const { mutate: removeFromFavorites, isPending: isRemovingFromFavorites } = useRemoveTrackedWallet()

  const isPending = isAddingToList || isAddingToFavorites || isRemovingFromFavorites

  const handleAddToFavorites = () => {
    if (isFavorited) {
      removeFromFavorites(
        { address },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getTrackedWalletsQueryKey() })
            toast.success("Removed from Favorites")
          },
          onError: () => toast.error("Failed to remove from Favorites"),
        },
      )
    } else {
      addToFavorites(
        { data: { address, displayName } } as any,
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getTrackedWalletsQueryKey() })
            toast.success("Added to Favorites")
          },
          onError: () => toast.error("Failed to add to Favorites"),
        },
      )
    }
    setOpen(false)
  }

  const handleAddToList = (listId: string) => {
    addToList(
      {
        id: listId,
        data: {
          wallets: [{ address, displayName }],
        },
      } as any,
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [{ url: "/api/v1/wallet-lists/:id", params: { id: listId } }] })
          toast.success("Added to list")
        },
        onError: () => toast.error("Failed to add to list"),
      },
    )
    setOpen(false)
  }

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }
  }

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setOpen(false)
    }, 200)
  }

  return (
    <div
      className="relative inline-flex"
      onClick={(e) => e.stopPropagation()}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div>{children}</div>
        </PopoverTrigger>
        <PopoverContent
          className="w-[200px] p-1.5"
          align="start"
          side="right"
          sideOffset={8}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {isPending ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="grid gap-0.5">
              <button
                onClick={handleAddToFavorites}
                className={cn(
                  "flex items-center justify-between w-full px-2 py-1.5 rounded text-sm hover:bg-secondary transition-colors",
                  isFavorited ? "text-primary" : "text-foreground",
                )}
              >
                <div className="flex items-center gap-2">
                  <Heart className={cn("h-3.5 w-3.5", isFavorited && "fill-primary")} />
                  <span>Favorites</span>
                </div>
                {isFavorited && <Check className="h-3.5 w-3.5" />}
              </button>

              {lists.length > 0 && (
                <>
                  <div className="h-px bg-border my-1" />
                  {lists.map((list) => (
                    <button
                      key={list.id}
                      onClick={() => handleAddToList(list.id)}
                      className="flex items-center justify-between w-full px-2 py-1.5 rounded text-sm text-foreground hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {list.type === "DYNAMIC" ? (
                          <Star className="h-3.5 w-3.5 text-info shrink-0" />
                        ) : (
                          <Star className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate">{list.name}</span>
                      </div>
                    </button>
                  ))}
                </>
              )}

              {lists.length === 0 && (
                <>
                  <div className="h-px bg-border my-1" />
                  <div className="px-2 py-1.5 text-xs text-muted-foreground">
                    No custom lists yet
                  </div>
                </>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
