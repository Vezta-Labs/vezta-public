"use client"

import { useState } from "react"
import { Coins, Copy, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { toast } from "@/lib/toast"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"

interface SolRequiredGateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * Triggered when the user clicks the primary CTA. The caller should open the
   * crypto-deposit modal with `initialChain="solana"`.
   */
  onOpenDeposit: () => void
  /**
   * Optional structured shortfall payload from the backend
   * (`INSUFFICIENT_SOL` / `INSUFFICIENT_SOL_FOR_INIT` `details`).
   * When present, the gate renders concrete required/current/top-up
   * amounts. When absent, falls back to generic init-time copy.
   */
  shortfall?: {
    address?: string
    currentSol?: string
    requiredSol?: string
    minDeposit?: string
  }
  /**
   * Which variant of the gate to render.
   * - `init`: one-time market init fee (~0.05 SOL recommended)
   * - `trade`: per-swap gas shortfall (~0.003 SOL required)
   * Defaults to `init` for backward compatibility.
   */
  variant?: "init" | "trade"
}

function formatSol(value: string | undefined, fallback = "—"): string {
  if (!value) return fallback
  const n = parseFloat(value)
  if (!Number.isFinite(n)) return fallback
  // Trim trailing zeros, keep up to 6 decimals.
  return n.toFixed(6).replace(/\.?0+$/, "") || "0"
}

/**
 * Surfaced when the backend returns `INSUFFICIENT_SOL` (per-trade gas) or
 * `INSUFFICIENT_SOL_FOR_INIT` (one-time market activation) on order
 * placement. Both block the trade and route the user to deposit SOL.
 */
export function SolRequiredGate({
  open,
  onOpenChange,
  onOpenDeposit,
  shortfall,
  variant = "init",
}: SolRequiredGateProps) {
  const { data: walletsData } = useGetSubWallets()
  const [copied, setCopied] = useState(false)

  const solanaAddress =
    shortfall?.address ??
    walletsData?.solana?.depositAddress ??
    walletsData?.solana?.address ??
    ""

  // Prefer the backend's reported balance when present (it's the value that
  // triggered this gate); fall back to whatever the wallet hook surfaced.
  // TODO(kubb-regen): switch to typed `walletsData.solana.solBalance` once
  // the backend `solBalance` field lands in the regenerated client.
  const fallbackSolBalance =
    (walletsData?.solana as { solBalance?: string } | undefined)?.solBalance ??
    walletsData?.solana?.balance?.sol ??
    "0"
  const currentSolStr = shortfall?.currentSol ?? fallbackSolBalance

  const title =
    variant === "trade"
      ? "Not enough SOL for this trade"
      : "You need SOL to trade Kalshi markets"
  const subtitle =
    variant === "trade" ? "Cover swap network fees" : "One-time market init fee"
  const description =
    variant === "trade" ? (
      <>
        Your Solana sub-wallet doesn&rsquo;t have enough SOL to cover the
        network fee for this swap. Top up SOL to continue trading.
      </>
    ) : (
      <>
        This Kalshi market needs to be initialized on Solana. Send a small
        amount of SOL (
        <span className="text-foreground font-medium font-mono">
          &ge; 0.05
        </span>{" "}
        recommended) to your Solana sub-wallet to continue.
      </>
    )

  async function handleCopy() {
    if (!solanaAddress) return
    try {
      await navigator.clipboard.writeText(solanaAddress)
      setCopied(true)
      toast.success("Address copied")
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Failed to copy address")
    }
  }

  const hasShortfallNumbers =
    !!shortfall?.requiredSol || !!shortfall?.minDeposit

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[420px] bg-card border-border p-0 gap-0 overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Coins className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogHeader className="space-y-0.5">
                <DialogTitle className="text-sm font-bold uppercase tracking-wider italic">
                  {title}
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground font-medium uppercase tracking-widest">
                  {subtitle}
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>
          <p className="text-xs text-muted-foreground font-display leading-relaxed">
            {description}
          </p>
        </div>

        {/* Address + balance */}
        <div className="p-6 space-y-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[1px] font-mono">
            Your Solana sub-wallet
          </p>

          <div className="flex items-center gap-2 p-1 pl-4 rounded-lg bg-[#0D0D0D] border border-[#333333]">
            <code className="flex-1 text-xs font-bold font-mono text-foreground truncate">
              {solanaAddress || "—"}
            </code>
            <Button
              size="icon"
              className="h-9 w-9 bg-primary text-black hover:bg-primary/90 rounded-md shrink-0"
              onClick={handleCopy}
              disabled={!solanaAddress}
              aria-label={copied ? "Address copied" : "Copy address"}
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-[#0D0D0D] divide-y divide-border">
            {hasShortfallNumbers && shortfall?.requiredSol && (
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Required for this trade
                </span>
                <span className="text-xs font-bold font-mono text-foreground">
                  {formatSol(shortfall.requiredSol)} SOL
                </span>
              </div>
            )}
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-xs font-medium text-muted-foreground">
                You have
              </span>
              <span className="text-xs font-bold font-mono text-foreground">
                {formatSol(currentSolStr, "0")} SOL
              </span>
            </div>
            {hasShortfallNumbers && shortfall?.minDeposit && (
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Deposit at least
                </span>
                <span className="text-xs font-bold font-mono text-primary">
                  {formatSol(shortfall.minDeposit)} SOL
                </span>
              </div>
            )}
          </div>

          <Button
            onClick={onOpenDeposit}
            disabled={!solanaAddress}
            className="w-full h-11 mt-2 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-xs hover:bg-primary/90 shadow-[0_0_20px_rgba(212,255,43,0.15)] disabled:opacity-50"
          >
            Open Deposit
          </Button>

          <button
            onClick={() => onOpenChange(false)}
            className="w-full text-[10px] font-bold text-muted-foreground hover:text-foreground uppercase tracking-widest transition-colors font-display py-1"
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
