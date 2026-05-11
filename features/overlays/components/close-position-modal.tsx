"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, ArrowUpRight, ArrowDownRight, ShieldCheck, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { cn, formatUsdExact, formatPnlPercent, formatSide } from "@/lib/utils"
import type { Position } from "@/lib/types/portfolio"
import { useClosePosition } from "@/lib/api/gen/hooks/portfolioController"
import { useQueryClient } from "@tanstack/react-query"
import { handleApiError, isDflowLiquidityError, isMarketNotTradeableError } from "@/lib/api/errors"
import { ApiResponseError } from "@/lib/api/kubb-fetch"
import { toast } from "@/lib/toast"

interface ClosePositionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  position: Position | null
  isShortDuration?: boolean
}

export function ClosePositionModal({
  open,
  onOpenChange,
  position,
  isShortDuration = false,
}: ClosePositionModalProps) {
  const queryClient = useQueryClient()
  const { mutateAsync: closePosition, isPending: isClosing } = useClosePosition()
  const [closed, setClosed] = useState(false)
  const [liquidityIssue, setLiquidityIssue] = useState(false)
  const [marketResolved, setMarketResolved] = useState(false)

  if (!position) return null

  const closeableShares = position.availableToCloseShares ?? position.shares
  const totalCost = closeableShares * position.entryPrice
  const estimatedPayout = closeableShares * position.currentPrice
  const pnl = position.unrealizedPnl
  const pnlPercent = position.unrealizedPnlPercent
  const isProfit = pnl >= 0

  const router = useRouter()
  const oppositeSide = position.side === 'yes' ? 'no' : 'yes'
  const isDflow = position.source === 'kalshi' || position.source === 'dflow'
  const sideLabel = formatSide(position.side, isShortDuration)
  const oppositeLabel = formatSide(oppositeSide, isShortDuration)
  const SideIcon = position.side === 'yes' ? ArrowUpRight : ArrowDownRight

  const handleBuyOpposite = () => {
    const slug = (position as any).marketSlug
    if (slug) {
      router.push(`/market/${slug}?tab=trade&side=${oppositeSide}`)
    }
    onOpenChange(false)
  }

  const handleClose = async () => {
    try {
      await closePosition({ id: position.id })
      setClosed(true)
      toast.success('Position closed')
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/positions' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/summary' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/orders' }] })
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/wallet/sub-wallets' }] })
    } catch (error) {
      if (error instanceof ApiResponseError && error.status === 409) {
        toast.error('Position is already being closed. Please wait for the close order to complete.')
      } else if (isMarketNotTradeableError(error)) {
        setMarketResolved(true)
      } else if (isDflowLiquidityError(error)) {
        setLiquidityIssue(true)
      } else {
        handleApiError(error)
      }
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setClosed(false)
      setLiquidityIssue(false)
      setMarketResolved(false)
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-[440px] bg-card border-border p-0 gap-0 overflow-hidden">
        <div className="p-6 space-y-5">
          <h2 className="text-lg font-bold uppercase italic tracking-tighter">Close Position</h2>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-foreground leading-tight">
              {position.marketTitle}
            </h3>
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "text-xs font-mono uppercase",
                  position.side === "yes"
                    ? "border-success/30 text-success bg-success/10"
                    : "border-destructive/30 text-destructive bg-destructive/10"
                )}
              >
                {sideLabel}
              </Badge>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded capitalize">
                {position.source}
              </span>
            </div>
          </div>

          <div className="bg-secondary/40 border border-border rounded-sm p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Position Details</span>
              <div className={cn("flex items-center gap-1", isProfit ? "text-success" : "text-destructive")}>
                <span className="text-xs font-bold uppercase italic">{sideLabel}</span>
                <SideIcon className="h-3 w-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-4">
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Shares</span>
                <span className="text-sm font-bold font-mono text-foreground">{closeableShares.toLocaleString()}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Entry Price</span>
                <span className="text-sm font-bold font-mono text-foreground">{(position.entryPrice * 100).toFixed(1)}&cent;</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Current Price</span>
                <span className="text-sm font-bold font-mono text-foreground">{(position.currentPrice * 100).toFixed(1)}&cent;</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Total Cost</span>
                <span className="text-sm font-bold font-mono text-foreground">{formatUsdExact(totalCost)}</span>
              </div>
            </div>
          </div>
          {position.sharesMismatch && (
            <div className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              Recorded shares differ from executable venue balance. Close uses executable shares.
            </div>
          )}

          {marketResolved ? (
            <>
              <div className="rounded-sm border border-muted-foreground/30 bg-secondary/40 px-4 py-3 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-foreground uppercase tracking-wide">
                      Market Resolved
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      This market has been resolved and is no longer tradeable.
                      Your {sideLabel} position cannot be closed through the trading venue.
                    </p>
                    {isDflow ? (
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        DFlow positions on resolved markets will be redeemable through the DFlow contract
                        when redemption is available. Your {sideLabel} tokens remain in your wallet.
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Your position will be settled automatically when the resolution payout is processed.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 font-bold uppercase tracking-widest h-11"
                  onClick={() => onOpenChange(false)}
                >
                  Dismiss
                </Button>
              </div>
            </>
          ) : liquidityIssue && isDflow ? (
            <>
              <div className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-4 py-3 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-amber-200 uppercase tracking-wide">
                      Sell Unavailable — One-Sided Liquidity
                    </p>
                    <p className="text-[11px] text-amber-300/80 leading-relaxed">
                      This market's liquidity pool is too thin at this extreme probability to support selling your {sideLabel} tokens.
                      This typically happens below ~1% probability.
                    </p>
                    <p className="text-[11px] text-amber-300/80 leading-relaxed">
                      To exit, you can buy equal {oppositeLabel} tokens to neutralize your position.
                      Your {sideLabel} shares pay out at resolution whether or not you also hold {oppositeLabel} tokens.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 font-bold uppercase tracking-widest h-11"
                  onClick={() => setLiquidityIssue(false)}
                >
                  Dismiss
                </Button>
                <Button
                  className="flex-1 bg-primary text-primary-foreground font-bold uppercase tracking-widest h-11 hover:bg-primary/90"
                  onClick={handleBuyOpposite}
                >
                  Buy {oppositeLabel} Instead
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  <span>Estimated Payout</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Total Cost</span>
                    <span className="font-mono text-foreground">{formatUsdExact(totalCost)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Est. Payout ({closeableShares.toLocaleString()} x {(position.currentPrice * 100).toFixed(1)}&cent;)</span>
                    <span className="font-mono text-foreground">{formatUsdExact(estimatedPayout)}</span>
                  </div>
                  <div className="pt-2 border-t border-border/50 flex justify-between items-end">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">
                      {isProfit ? 'Profit' : 'Loss'}
                    </span>
                    <div className="text-right">
                      <span className={cn(
                        "text-2xl font-bold font-mono",
                        isProfit ? "text-success" : "text-destructive"
                      )}>
                        {isProfit ? '+' : ''}{formatUsdExact(pnl)}
                      </span>
                      <div className={cn(
                        "text-xs font-mono",
                        isProfit ? "text-success" : "text-destructive"
                      )}>
                        {formatPnlPercent(pnlPercent)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {closed ? (
                  <Button className="w-full bg-primary/20 text-primary font-bold uppercase tracking-widest h-12" disabled>
                    Position Closed
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-destructive text-destructive-foreground font-bold uppercase tracking-widest h-12 hover:bg-destructive/90"
                    onClick={handleClose}
                    disabled={isClosing}
                  >
                    {isClosing ? (
                      <><Loader2 className="h-4 w-4 animate-spin mr-2" />Closing...</>
                    ) : (
                      `Close Position — ${formatUsdExact(estimatedPayout)}`
                    )}
                  </Button>
                )}
                <div className="flex items-center justify-center gap-1.5 text-[9px] text-muted-foreground uppercase tracking-widest font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Secure Close
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}