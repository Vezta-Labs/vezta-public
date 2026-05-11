"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, Star, User, CheckCircle2, AlertCircle, Plus, Loader2 } from "lucide-react"
import type { WalletList } from "@/lib/types/wallet-list"
import { toast } from "sonner"
import { isValidEthAddress } from "@/lib/utils"
import { useDebounce } from "@/hooks/use-debounce"
import { useGetTraderProfile } from "@/lib/api/gen/hooks/leaderboardController/useGetTraderProfile"

interface AddWalletModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lists: WalletList[]
  onAddWallet: (data: { name: string; address: string; listId: string }) => void
  onCreateList?: () => void
}

export function AddWalletModal({
  open,
  onOpenChange,
  lists,
  onAddWallet,
  onCreateList,
}: AddWalletModalProps) {
  const [walletName, setWalletName] = useState("")
  const [walletAddress, setWalletAddress] = useState("")
  
  const staticLists = lists.filter((l) => l.type === "STATIC")
  const [selectedListId, setSelectedListId] = useState<string>(
    staticLists[0]?.id ?? "",
  )

  const selectedList = staticLists.find((l) => l.id === selectedListId)

  const debouncedAddress = useDebounce(walletAddress, 500)
  const isFormatValid = debouncedAddress ? isValidEthAddress(debouncedAddress) : false

  const { data: profile, isLoading, isError } = useGetTraderProfile(
    debouncedAddress as string,
    { period: "7D" },
    {
      query: {
        enabled: isFormatValid && open,
        retry: false,
      }
    }
  )

  // Auto-fill name when profile is found
  useEffect(() => {
    if (profile?.displayName) {
      setWalletName(profile.displayName)
    }
  }, [profile?.displayName])

  // Clear state when modal closes
  useEffect(() => {
    if (!open) {
      setWalletName("")
      setWalletAddress("")
      setSelectedListId(staticLists[0]?.id ?? "")
    }
  }, [open, staticLists])

  const handleAdd = () => {
    if (!isFormatValid) {
      toast.error("Please enter a valid Ethereum address")
      return
    }
    if (!selectedListId) {
      toast.error("Please select a list")
      return
    }
    
    onAddWallet({
      name: walletName.trim(),
      address: walletAddress.trim(),
      listId: selectedListId,
    })
    onOpenChange(false)
  }

  const showLoader = walletAddress !== debouncedAddress || isLoading
  const showSuccess = isFormatValid && !showLoader && !isError && !!profile
  const showError = walletAddress === debouncedAddress && walletAddress.length > 0 && (!isFormatValid || isError)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-base">Add Wallet</DialogTitle>
          <DialogDescription className="sr-only">Add a wallet to track</DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-5">
          {/* Wallet Name */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Wallet Name
            </label>
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center h-10 w-10 rounded-md bg-secondary border border-border shrink-0">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input
                placeholder="Add Name"
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                className="h-10 bg-secondary border-border"
              />
            </div>
          </div>

          {/* Wallet Address */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Wallet Address
            </label>
            <div className="relative">
              <Input
                placeholder="Enter Wallet Address"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                className={`h-10 bg-secondary border-border font-mono text-sm pr-10 ${showError ? 'border-destructive focus-visible:ring-destructive' : ''} ${showSuccess ? 'border-success focus-visible:ring-success' : ''}`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {showLoader && <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />}
                {showSuccess && <CheckCircle2 className="h-4 w-4 text-success" />}
                {showError && <AlertCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
            
            {showSuccess && profile?.displayName && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                This wallet belongs to Polymarket user: <span className="font-medium text-foreground">{profile.displayName}</span>
              </p>
            )}
            
            {showError && (
              <p className="text-xs text-destructive mt-1">
                Invalid Address
              </p>
            )}
          </div>

          {/* Lists selector */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground">Lists</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-secondary text-sm hover:bg-secondary/80 transition-colors">
                  <Star className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{selectedList?.name ?? "Select list"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                <DropdownMenuRadioGroup value={selectedListId} onValueChange={setSelectedListId}>
                  {staticLists.map((l) => (
                    <DropdownMenuRadioItem key={l.id} value={l.id}>
                      {l.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                
                {onCreateList && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={onCreateList}
                      className="gap-2 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Create List
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Add button */}
          <Button
            onClick={handleAdd}
            disabled={!isFormatValid || !selectedListId || showLoader || isError}
            className="w-full"
          >
            Add Wallet
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}