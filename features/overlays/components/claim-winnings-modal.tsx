"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

import type { ResolvedPosition } from "@/lib/types/portfolio"
import { useClaimWinnings } from "@/lib/api/gen/hooks/portfolioController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"

import { Trophy, ArrowUpRight, ArrowDownRight, ShieldCheck, ExternalLink, Loader2 } from "lucide-react"
import Image from "next/image"
import { useState } from "react"

// Platform fee rate (volume-tiered: BRONZE 0.95% → DIAMOND 0.665%).
// Default is the BRONZE rate. Actual rate applied server-side per user.
const DEFAULT_PLATFORM_FEE_RATE = 0.0095

interface ClaimWinningsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  position: ResolvedPosition | null
}

export function ClaimWinningsModal({
  open,
  onOpenChange,
  position,
}: ClaimWinningsModalProps) {
  const queryClient = useQueryClient()
  const { mutateAsync: claimWinnings, isPending: isClaiming } = useClaimWinnings()
  const [claimResult, setClaimResult] = useState<{ txHash?: string; claimed: boolean } | null>(null)

  if (!position) return null

  const isPolygon = position.source === 'polymarket'
  const isWin = position.realizedPnl >= 0
  const totalCost = position.shares * position.entryPrice
  const platformFee = position.payout * DEFAULT_PLATFORM_FEE_RATE
  const netWinnings = position.payout - platformFee
  const resolvedDate = new Date(position.resolvedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const handleClaim = async () => {
    try {
      const result = await claimWinnings({ id: position.id })
      setClaimResult({ txHash: result.txHash, claimed: true })
      toast.success('Winnings claimed!')
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/resolved' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/summary' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/wallet/sub-wallets' }] })
    } catch {
      toast.error('Failed to claim winnings')
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setClaimResult(null)
    onOpenChange(nextOpen)
  }

  const isClaimed = position.claimed || claimResult?.claimed
  const SideIcon = position.side === 'yes' ? ArrowUpRight : ArrowDownRight

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0 overflow-hidden">
        {/* Success Banner */}
        <div className="bg-primary/10 border-b border-primary/20 p-8 flex flex-col items-center text-center gap-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(212,255,43,0.1)_0%,transparent_70%)]" />
          <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 relative z-10">
            <Trophy className="h-8 w-8 text-primary" />
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold uppercase italic tracking-tighter text-primary">Market Resolved</h2>
            <p className="text-[10px] font-bold text-primary/60 uppercase tracking-[0.2em] mt-1">
              {isWin ? 'Congratulations, You Won!' : 'Position Resolved'}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Market Info */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-foreground leading-tight">
              {position.marketTitle}
            </h3>
            <div className="flex items-center gap-2">
              <Badge className={cn(
                "border-none text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                position.resolution === 'yes'
                  ? "bg-success text-success-foreground"
                  : "bg-destructive text-destructive-foreground"
              )}>
                Outcome: {position.resolution.toUpperCase()}
              </Badge>
              <span className="text-[10px] text-muted-foreground font-medium">{resolvedDate}</span>
              <span
                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={isPolygon
                  ? { backgroundColor: 'rgba(130, 71, 229, 0.15)', color: '#8247E5' }
                  : { backgroundColor: 'rgba(20, 241, 149, 0.12)', color: '#14F195' }
                }
              >
                {isPolygon ? 'Polymarket' : 'Kalshi'}
              </span>
            </div>
          </div>

          {/* Position Card */}
          <div className="bg-secondary/40 border border-border rounded-sm p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Your Position</span>
              <div className={cn("flex items-center gap-1", position.side === 'yes' ? "text-success" : "text-destructive")}>
                <span className="text-xs font-bold uppercase italic">{position.side.toUpperCase()}</span>
                <SideIcon className="h-3 w-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-4">
              {[
                { label: "Shares Held", value: position.shares.toLocaleString(undefined, { minimumFractionDigits: 2 }) },
                { label: "Avg Entry", value: `${(position.entryPrice * 100).toFixed(1)}\u00A2` },
                { label: "Total Cost", value: `$${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
                { label: "Payout Rate", value: isWin ? "$1.00 / share" : "$0.00 / share" },
              ].map((row) => (
                <div key={row.label} className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{row.label}</span>
                  <span className="text-sm font-bold font-mono text-foreground">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chain-specific settlement info */}
          <div className="p-3 rounded-lg bg-secondary/40 border border-border">
            {isPolygon ? (
              <div className="flex items-start gap-3">
                <Image src="/polygon/logo.svg" alt="Polygon" width={24} height={24} className="h-6 w-6 shrink-0 rounded-full" />
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-foreground">Redeeming outcome tokens on Polygon</span>
                  <span className="text-[10px] text-muted-foreground">
                    Redemption will be processed through your Polygon wallet. USDC will be credited to your wallet.
                  </span>
                  {claimResult?.txHash && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">txHash:</span>
                      <code className="text-[10px] font-mono text-muted-foreground">
                        {claimResult.txHash.slice(0, 6)}...{claimResult.txHash.slice(-4)}
                      </code>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <Image src="/solana/logo.svg" alt="Solana" width={24} height={24} className="h-6 w-6 shrink-0" />
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-foreground">Auto-settled via Kalshi</span>
                  <span className="text-[10px] text-muted-foreground">
                    Kalshi markets are auto-settled. USDC has been credited to your Solana sub-wallet automatically.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Winnings Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Winnings Breakdown</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Gross Payout</span>
                <span className="font-mono text-foreground">${position.payout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Platform Fee</span>
                <span className="font-mono text-destructive">-${platformFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="pt-2 border-t border-border/50 flex justify-between items-end">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Net Winnings</span>
                <span className="text-2xl font-bold font-mono text-primary">${netWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {position.payout <= 0 ? (
              <Button className="w-full bg-secondary/40 text-muted-foreground font-bold uppercase tracking-widest h-12" disabled>
                No Winnings to Claim
              </Button>
            ) : isClaimed ? (
              <Button className="w-full bg-primary/20 text-primary font-bold uppercase tracking-widest h-12" disabled>
                Claimed — ${netWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC
              </Button>
            ) : isPolygon ? (
              <Button
                className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 shadow-[0_0_20px_rgba(212,255,43,0.15)] hover:shadow-[0_0_25px_rgba(212,255,43,0.25)] transition-all"
                onClick={handleClaim}
                disabled={isClaiming}
              >
                {isClaiming ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Claiming...</>
                ) : (
                  `Claim $${netWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC`
                )}
              </Button>
            ) : (
              <Button className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 shadow-[0_0_20px_rgba(212,255,43,0.15)] hover:shadow-[0_0_25px_rgba(212,255,43,0.25)] transition-all" disabled>
                Auto-Settled — ${netWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC Credited
              </Button>
            )}
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground uppercase tracking-widest font-bold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isPolygon ? 'Safe Claim' : 'Auto-Settled'}
              </div>
              {claimResult?.txHash && (
                <button className="flex items-center gap-1 text-[9px] text-muted-foreground uppercase tracking-widest font-bold hover:text-foreground transition-colors">
                  View Transaction
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
