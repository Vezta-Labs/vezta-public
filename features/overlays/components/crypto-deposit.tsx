"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { Copy, X, AlertTriangle } from "lucide-react"
import Image from "next/image"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"

type DepositChain = "polygon" | "solana"

export function CryptoDepositModal({
  open,
  onOpenChange,
  initialChain,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-select a chain when the modal opens (e.g. when triggered from a SOL-needed gate). */
  initialChain?: DepositChain
}) {
  const [chain, setChain] = useState<DepositChain>(initialChain ?? "polygon")
  const { data: walletsData } = useGetSubWallets()

  // Re-sync the selected chain when the modal is reopened with a different
  // initialChain (e.g. opened from the SOL-required gate after closing earlier).
  useEffect(() => {
    if (open && initialChain) setChain(initialChain)
  }, [open, initialChain])

  const isPolygon = chain === "polygon"
  const subWallet = isPolygon ? walletsData?.polygon : walletsData?.solana
  const depositAddress = subWallet?.depositAddress ?? subWallet?.address ?? ''
  // Polygon Safe accepts both pUSD (V2 collateral) and USDC.e (legacy, auto-wrapped).
  // Solana sub-wallet holds USDC (Kalshi trading collateral) and SOL (Kalshi
  // market-init/swap gas). Surface both in the heading so users know the same
  // address receives either token natively.
  const tokenLabel = isPolygon ? "pUSD / USDC.e" : "USDC / SOL"
  const networkLabel = isPolygon ? "Polygon" : "Solana"
  const chainColor = isPolygon ? "#8247E5" : "#14F195"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-0 gap-0 bg-card border-border overflow-hidden rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 h-14 border-b border-border">
          <span className="text-lg font-bold text-foreground">Deposit</span>
          <button
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Chain selector */}
          <div className="space-y-2.5">
            <label className="text-[13px] font-bold text-muted-foreground uppercase tracking-[0.5px]">Deposit To</label>
            <div className="flex gap-2">
              <button
                onClick={() => setChain("polygon")}
                className={cn(
                  "flex-1 h-12 rounded-lg border font-bold text-sm transition-all flex items-center justify-center gap-2",
                  chain === "polygon"
                    ? "border-[#8247E5] bg-[#8247E5]/10 text-white shadow-[0_0_15px_rgba(130,71,229,0.15)]"
                    : "bg-secondary border-border text-muted-foreground hover:border-muted-foreground"
                )}
              >
                <Image src="/polygon/logo.svg" alt="Polygon" width={16} height={16} />
                <div className="flex flex-col items-start">
                  <span className="text-[11px]">Polygon</span>
                  <span className="text-[9px] opacity-60">Polymarket</span>
                </div>
              </button>
              <button
                onClick={() => setChain("solana")}
                className={cn(
                  "flex-1 h-12 rounded-lg border font-bold text-sm transition-all flex items-center justify-center gap-2",
                  chain === "solana"
                    ? "border-[#14F195] bg-[#14F195]/10 text-white shadow-[0_0_15px_rgba(20,241,149,0.15)]"
                    : "bg-secondary border-border text-muted-foreground hover:border-muted-foreground"
                )}
              >
                <Image src="/solana/logo.svg" alt="Solana" width={16} height={16} />
                <div className="flex flex-col items-start">
                  <span className="text-[11px]">Solana</span>
                  <span className="text-[9px] opacity-60">Kalshi</span>
                </div>
              </button>
            </div>
          </div>

          {/* QR code area */}
          <div className="flex justify-center">
            <div className="p-5 rounded-2xl bg-secondary border border-border">
              <div className="h-[200px] w-[200px] bg-[#1A1A1A] border border-[#333333] rounded-lg flex items-center justify-center">
                <div className="text-muted-foreground/20 flex flex-col items-center gap-2">
                  <div className="h-32 w-32 border-2 border-dashed border-muted-foreground/20 rounded-lg" />
                  <span className="text-[10px] font-bold uppercase tracking-[1px]">QR Code</span>
                </div>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2.5">
            <label className="text-[13px] font-bold text-muted-foreground uppercase tracking-[0.5px]">
              Your {tokenLabel} Deposit Address
            </label>
            <div className="flex items-center gap-2 p-1 pl-4 rounded-lg bg-[#0D0D0D] border border-[#333333]">
              <code className="flex-1 text-xs font-bold font-mono text-foreground truncate">
                {depositAddress}
              </code>
              <Button
                size="icon"
                className="h-9 w-9 bg-primary text-black hover:bg-primary/90 rounded-md shrink-0"
                onClick={() => {
                  navigator.clipboard.writeText(depositAddress)
                  toast.success("Address copied")
                }}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Network Row */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-secondary border border-border">
            <div className="flex items-center gap-2.5">
              <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: `${chainColor}20`, border: `1px solid ${chainColor}40` }}>
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: chainColor }} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground">{networkLabel} Network</span>
                <span className="text-[10px] text-muted-foreground">
                  {isPolygon ? "Polygon Wallet" : "Solana Wallet"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-success/10">
              <div className="h-1.5 w-1.5 rounded-full bg-success" />
              <span className="text-[10px] font-bold text-success uppercase">Active</span>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-muted-foreground">Minimum Deposit</span>
            <span className="text-xs font-bold font-mono text-foreground">
              {isPolygon ? "1.00 pUSD or USDC.e" : "1.00 USDC"}
            </span>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-muted-foreground">Current Balance</span>
            <span className="text-xs font-bold font-mono text-foreground">
              ${subWallet?.balance?.usdc ?? '0.00'} {isPolygon ? "pUSD" : "USDC"}
            </span>
          </div>

          {/* SOL balance row — Solana only. SOL is required for Kalshi market init gas. */}
          {/* TODO(kubb-regen): switch to typed `walletsData.solana.solBalance` once the
              backend `solBalance` field is in the regenerated client. Falling back to
              `(walletsData.solana as any).solBalance` then `balance.sol` until then. */}
          {!isPolygon && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-muted-foreground">SOL Balance</span>
              <span className="text-xs font-bold font-mono text-foreground">
                {(() => {
                  const raw =
                    (walletsData?.solana as { solBalance?: string } | undefined)?.solBalance ??
                    walletsData?.solana?.balance?.sol ??
                    '0'
                  const n = parseFloat(raw)
                  const safe = Number.isFinite(n) ? n : 0
                  // Up to 4 decimals; trim trailing zeros for readability
                  return `${safe.toFixed(4).replace(/\.?0+$/, '')} SOL`
                })()}
              </span>
            </div>
          )}

          {/* Warning box */}
          <div className="p-4 rounded-lg bg-[#F6851B0A] border border-[#F6851B20] flex gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
            <div className="space-y-1">
              <p className="text-[13px] font-bold text-white leading-none">Important Notice:</p>
              <p className="text-xs text-muted-foreground leading-normal">
                {isPolygon
                  ? `Only send pUSD or USDC.e to this address via the Polygon network. Both are accepted; USDC.e is auto-wrapped to pUSD on arrival. Sending other tokens or using other networks will result in permanent loss.`
                  : `Send USDC and SOL on the Solana network. SOL is required to pay tiny network fees when trading Kalshi markets. This is a derived keypair managed by Vezta. Other tokens or networks will result in permanent loss.`
                }
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
