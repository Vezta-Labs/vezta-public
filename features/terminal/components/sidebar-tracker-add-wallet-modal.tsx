"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AlertCircle, CheckCircle2, Loader2, User } from "lucide-react"
import { cn, isValidEthAddress, isValidSolanaAddress, isValidWalletAddress } from "@/lib/utils"
import { useAddTrackedWallet } from "@/lib/api/gen/hooks/trackerController/useAddTrackedWallet"
import { getTrackedWalletsQueryKey } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWallets"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import type { WalletCategory } from "@/lib/types/wallet-tracker"

interface SidebarTrackerAddWalletModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const TAG_OPTIONS: { value: WalletCategory; label: string; dot: string; ring: string }[] = [
  { value: "whale", label: "Whale", dot: "bg-blue-500", ring: "ring-blue-500" },
  { value: "kol", label: "KOL", dot: "bg-purple-500", ring: "ring-purple-500" },
  { value: "insider", label: "Insider", dot: "bg-amber-500", ring: "ring-amber-500" },
  { value: "custom", label: "Custom", dot: "bg-gray-500", ring: "ring-gray-500" },
]

export function SidebarTrackerAddWalletModal({
  open,
  onOpenChange,
}: SidebarTrackerAddWalletModalProps) {
  const [address, setAddress] = useState("")
  const [label, setLabel] = useState("")
  const [tag, setTag] = useState<WalletCategory | undefined>(undefined)

  const queryClient = useQueryClient()

  const trimmed = address.trim()
  const isFormatValid = trimmed.length > 0 && isValidWalletAddress(trimmed)
  const showError = trimmed.length > 0 && !isFormatValid
  const detectedChain = isValidEthAddress(trimmed)
    ? "EVM"
    : isValidSolanaAddress(trimmed)
      ? "Solana"
      : null

  const { mutate, isPending } = useAddTrackedWallet({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getTrackedWalletsQueryKey() })
        toast.success("Wallet added", { soundCategory: "wallet" })
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(err?.message || "Failed to add wallet")
      },
    },
  })

  // Reset state when the modal closes
  useEffect(() => {
    if (!open) {
      setAddress("")
      setLabel("")
      setTag(undefined)
    }
  }, [open])

  const handleSubmit = () => {
    if (!isFormatValid) {
      toast.error("Enter a valid Solana or EVM address")
      return
    }
    mutate({
      data: {
        address: trimmed,
        displayName: label.trim() || undefined,
        category: tag,
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] bg-card border-border p-0 gap-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-base">Add Wallet</DialogTitle>
          <DialogDescription className="sr-only">
            Track a Solana or EVM wallet
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-5">
          {/* Wallet Address */}
          <div className="space-y-2">
            <label
              htmlFor="tracker-wallet-address"
              className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider"
            >
              Wallet Address
            </label>
            <div className="relative">
              <Input
                id="tracker-wallet-address"
                placeholder="Solana or EVM address..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={cn(
                  "h-10 bg-secondary border-border font-mono text-sm pr-10",
                  showError && "border-destructive focus-visible:ring-destructive",
                  isFormatValid && "border-success focus-visible:ring-success",
                )}
                autoFocus
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {isFormatValid && (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                )}
                {showError && (
                  <AlertCircle className="h-4 w-4 text-destructive" />
                )}
              </div>
            </div>
            {isFormatValid && detectedChain && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                Detected as <span className="font-medium text-foreground">{detectedChain}</span>
              </p>
            )}
            {showError && (
              <p className="text-xs text-destructive">
                Not a valid Solana (base58, 32–44 chars) or EVM (0x + 40 hex) address
              </p>
            )}
          </div>

          {/* Label (optional) */}
          <div className="space-y-2">
            <label
              htmlFor="tracker-wallet-label"
              className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider"
            >
              Label <span className="text-muted-foreground/60 normal-case">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center h-10 w-10 rounded-md bg-secondary border border-border shrink-0">
                <User className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input
                id="tracker-wallet-label"
                placeholder="Add a name..."
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="h-10 bg-secondary border-border"
                maxLength={64}
              />
            </div>
          </div>

          {/* Color tag (optional) */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Tag <span className="text-muted-foreground/60 normal-case">(optional)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TAG_OPTIONS.map((option) => {
                const selected = tag === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTag(selected ? undefined : option.value)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors",
                      selected
                        ? cn("border-foreground/40 bg-secondary text-foreground ring-1", option.ring)
                        : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className={cn("h-2 w-2 rounded-full", option.dot)} />
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Submit */}
          <Button
            onClick={handleSubmit}
            disabled={!isFormatValid || isPending}
            className="w-full"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              "Add Wallet"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
