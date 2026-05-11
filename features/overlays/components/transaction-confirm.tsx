"use client"

import { Button } from "@/components/ui/button"
import { X, TrendingUp, Loader2, ShieldCheck, Zap, Info, SlidersHorizontal, Lock } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import type { DflowTradeStatus } from "@/hooks/use-dflow-trade"
import type { MarketDurationType } from "@/lib/types/market"

interface OrderDetails {
  side: 'yes' | 'no'
  type: 'market' | 'limit'
  amount: number
  shares: number
  price: number
  fee: number
  total: number
  payout: number
  marketTitle: string
  marketImageUrl?: string
  /** Live YES probability (0-1) for the Market Odds bar. Falls back to `price` when omitted. */
  yesPrice?: number
  /** Live NO probability (0-1). Computed as `1 - yesPrice` when omitted. */
  noPrice?: number
  /** 24h change as a decimal (e.g. -0.021 for -2.1%). Hidden when undefined. */
  change24h?: number
  /** ISO date string for the market close time. Renders as "Ends MMM d, yyyy" when set. */
  closesAt?: string
}

interface PositionSummary {
  shares: number
  entryPrice: number
}

interface SlippageSummary {
  mode: 'auto' | 'custom'
  value: string
}

interface TransactionConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  source?: 'polymarket' | 'kalshi'
  order?: OrderDetails
  onConfirm?: () => void
  isConfirming?: boolean
  isBuy?: boolean
  /** Existing user position on this market+outcome — surfaces a Your Position row above the summary. */
  position?: PositionSummary
  /** Current slippage selection. When omitted the slippage row is hidden. */
  slippage?: SlippageSummary
  /** When set, the modal shows DFlow-specific status messaging instead of the default confirming state */
  dflowStatus?: DflowTradeStatus
  dflowError?: string | null
  /** Market duration type — when SHORT_5M or SHORT_15M, YES/NO labels render as UP/DOWN. */
  durationType?: MarketDurationType
}

const DFLOW_STATUS_LABELS: Record<DflowTradeStatus, string> = {
  idle: 'Confirm',
  signing: 'Waiting for wallet signature...',
  submitting: 'Submitting to Solana...',
  confirming: 'Confirming on-chain...',
  success: 'Trade confirmed!',
  error: 'Trade failed',
}

const DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function formatCloseDate(iso?: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return DATE_FMT.format(d)
}

function formatPercent(decimal: number, sign = false): string {
  const pct = decimal * 100
  const prefix = sign && pct >= 0 ? '+' : ''
  return `${prefix}${pct.toFixed(1)}%`
}

export function TransactionConfirmModal({
  open,
  onOpenChange,
  source = 'polymarket',
  order,
  onConfirm,
  isConfirming,
  isBuy: isBuyProp,
  position,
  slippage,
  dflowStatus,
  dflowError,
  durationType,
}: TransactionConfirmModalProps) {
  const isPolygon = source === 'polymarket'
  const chainLabel = isPolygon ? 'Polygon' : 'Solana'
  const exchangeLabel = isPolygon ? 'Polymarket' : 'Kalshi'

  if (!order) return null

  const isShortDuration = durationType === 'SHORT_5M' || durationType === 'SHORT_15M'
  const yesLabel = isShortDuration ? 'UP' : 'YES'
  const noLabel = isShortDuration ? 'DOWN' : 'NO'
  const sideLabel = order.side === 'yes' ? yesLabel : noLabel
  const isBuy = isBuyProp ?? true
  const actionLabel = isBuy ? 'Buy' : 'Sell'
  const typeLabel = order.type === 'limit' ? 'Limit Order' : 'Market Order'
  const isMarketOrder = order.type === 'market'

  const amountStr = `$${order.amount.toFixed(2)}`
  const sharesStr = order.shares.toLocaleString(undefined, { maximumFractionDigits: 4 })
  const priceCents = `${(order.price * 100).toFixed(1)}¢`
  const feeStr = `$${order.fee.toFixed(2)}`
  const totalStr = `$${order.total.toFixed(2)}`
  const payoutStr = `$${order.payout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const yesProb = order.yesPrice ?? order.price
  const noProb = order.noPrice ?? (1 - yesProb)
  const yesPct = Math.max(0, Math.min(1, yesProb)) * 100
  const noPct = Math.max(0, Math.min(1, noProb)) * 100

  const closeDate = formatCloseDate(order.closesAt)
  const hasPosition = !!position && position.shares > 0
  const returnPct = isBuy && order.total > 0 ? (order.payout / order.total - 1) : null

  // DFlow-specific state
  const isDflowActive = !!dflowStatus && dflowStatus !== 'idle'
  const isDflowInProgress = isDflowActive && dflowStatus !== 'success' && dflowStatus !== 'error'
  const isDflowSuccess = dflowStatus === 'success'
  const isDflowError = dflowStatus === 'error'

  const exchangeBadge = (
    <Image
      src={isPolygon ? '/polymarket/logos/icon-blue.svg' : '/kalshi/Kalshi_idXAaM9M7o_4.svg'}
      alt={exchangeLabel}
      width={14}
      height={14}
      className="h-full w-full object-cover"
      unoptimized
    />
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[480px] p-0 gap-0 bg-card border-border overflow-hidden rounded-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 h-14 border-b border-border">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span className="text-[15px] font-bold text-foreground">Confirm Order</span>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Side bar — BUY YES · Market Order  ‖  Instant */}
        {/* <div
          className={cn(
            "flex items-center justify-between px-6 py-2.5 border-b",
            isBuy
              ? "bg-success/10 border-l-2 border-l-success border-b-success/40"
              : "bg-destructive/10 border-l-2 border-l-destructive border-b-destructive/40",
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isBuy ? "bg-success" : "bg-destructive",
              )}
            />
            <span
              className={cn(
                "text-[12px] font-bold uppercase tracking-[0.6px]",
                isBuy ? "text-success" : "text-destructive",
              )}
            >
              {actionLabel} {sideLabel}
            </span>
            <span className={cn("text-[12px] font-bold", isBuy ? "text-success" : "text-destructive")}>
              ·
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">{typeLabel}</span>
          </div>
          {isMarketOrder && (
            <div className={cn("flex items-center gap-1.5", isBuy ? "text-success" : "text-destructive")}>
              <Zap className="h-2.5 w-2.5 fill-current" />
              <span className="text-[11px] font-semibold">Instant</span>
            </div>
          )}
        </div> */}

        {/* Market section — avatar (with bottom-right exchange badge) + title + meta */}
        <div className="flex items-start gap-3 px-6 py-3.5 border-b border-border">
          <div className="relative shrink-0 mt-0.5">
            <div className="h-10 w-10 bg-[#1F1F1F] border border-border flex items-center justify-center overflow-hidden relative">
              {order.marketImageUrl ? (
                <Image
                  src={order.marketImageUrl}
                  alt=""
                  fill
                  sizes="40px"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            {/* Polymarket / Kalshi badge — flush to bottom-right corner of avatar */}
            <div className="absolute bottom-0 right-0 h-3.5 w-3.5 flex items-center justify-center overflow-hidden">
              {exchangeBadge}
            </div>
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[13px] font-medium text-foreground leading-snug">
              {order.marketTitle}
            </span>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              {/* <span
                className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm font-semibold",
                  isPolygon ? "bg-info/15 text-info" : "bg-primary/15 text-primary",
                )}
              >
                <span className="h-2.5 w-2.5 inline-flex items-center justify-center">{exchangeBadge}</span>
                {exchangeLabel}
              </span> */}
              {closeDate && (
                <>
                  {/* <span className="text-muted-foreground/60">·</span> */}
                  <span>Ends {closeDate}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Market odds + Your Position */}
        <div className="flex flex-col gap-2.5 px-6 pt-3.5 pb-2 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="h-3 w-3 text-muted-foreground" />
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.4px]">Market Odds</span>
            </div>
            {order.change24h != null && (
              <div
                className={cn(
                  "flex items-center gap-1 text-[11px] font-mono font-semibold",
                  order.change24h >= 0 ? "text-success" : "text-destructive",
                )}
              >
                <span>{formatPercent(order.change24h, true)}</span>
                <span className="text-muted-foreground font-normal">24h</span>
              </div>
            )}
          </div>

          <div className="flex h-2 rounded-sm overflow-hidden gap-[2px] bg-background-subtle">
            <div className="bg-success" style={{ width: `${yesPct}%` }} />
            <div className="bg-muted-foreground/30" style={{ width: `${noPct}%` }} />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              <span className="text-success font-semibold">{yesLabel} {yesPct.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-semibold">{noPct.toFixed(1)}% {noLabel}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
            </div>
          </div>

          {hasPosition && position && (
            <div className="flex items-center justify-between bg-background-subtle border border-border rounded-md px-2.5 py-2 mt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>Your Position</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono">
                <span className="text-foreground font-semibold">
                  {Math.round(position.shares).toLocaleString()} shares
                </span>
                <span className="text-muted-foreground">
                  Break-even <span className="text-primary font-semibold">{(position.entryPrice * 100).toFixed(1)}¢</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Summary rows */}
        <div className="flex flex-col gap-3 px-6 py-4">
          <Row label="Amount" value={isBuy ? amountStr : `${sharesStr} shares`} mono />
          <Row
            label="Avg. Price"
            value={
              <span className="flex items-center gap-1">
                <span>{priceCents}</span>
                <span className="text-muted-foreground font-normal text-[11px]">/ share</span>
              </span>
            }
            mono
          />
          <Row
            label="Est. Shares"
            value={
              <span className="flex items-center gap-1.5">
                <span>{sharesStr}</span>
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-[0.4px]",
                    order.side === 'yes' ? "text-success" : "text-destructive",
                  )}
                >
                  {sideLabel}
                </span>
              </span>
            }
            mono
          />
          <Row
            label={
              <span className="inline-flex items-center gap-1">
                <span>Network Fee</span>
                <Info className="h-2.5 w-2.5 text-muted-foreground/70" />
              </span>
            }
            value={feeStr}
            valueClassName="text-muted-foreground"
            mono
          />
        </div>

        <div className="px-6">
          <div className="h-px bg-border" />
        </div>

        {/* Totals — Max Cost / Max Payout pill */}
        <div className="flex flex-col gap-3 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[15px] font-bold text-foreground">{isBuy ? "Max Cost" : "Proceeds"}</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-[0.4px]">{isBuy ? "you pay" : "you receive"}</span>
            </div>
            <span className="text-[18px] font-bold font-mono text-foreground">{totalStr}</span>
          </div>
          {isBuy && (
            <div className="flex items-center justify-between bg-success/10 border border-success/30 rounded-md px-3 py-2.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-3 w-3 text-success" />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-success">Max Payout</span>
                  <span className="text-[10px] text-success/70 uppercase tracking-[0.4px]">if {sideLabel} wins</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-bold font-mono text-success">{payoutStr}</span>
                {returnPct != null && returnPct > 0 && (
                  <span className="text-[10px] font-mono font-bold text-success bg-success/15 px-1.5 py-0.5 rounded">
                    +{(returnPct * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Slippage row */}
        {/* {slippage && isMarketOrder && (
          <div className="flex items-center justify-between px-6 py-2.5 border-t border-border">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-2.5 w-2.5 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Slippage</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              {slippage.mode === 'auto' && (
                <span className="text-primary font-semibold">Auto</span>
              )}
              <span className="text-muted-foreground/60">·</span>
              <span className="text-foreground font-mono">{slippage.value}%</span>
            </div>
          </div>
        )} */}

        {/* DFlow status banner */}
        {isDflowActive && (
          <div className="px-6 pt-3">
            <div
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border",
                isDflowSuccess
                  ? "bg-success/10 border-success/30"
                  : isDflowError
                    ? "bg-destructive/10 border-destructive/30"
                    : "bg-secondary/60 border-border",
              )}
            >
              {isDflowInProgress && (
                <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin shrink-0" />
              )}
              <span
                className={cn(
                  "text-[12px] font-medium font-display",
                  isDflowSuccess ? "text-success" : isDflowError ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {dflowError ?? DFLOW_STATUS_LABELS[dflowStatus!]}
              </span>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5 px-6 pt-3.5 pb-3">
          <Button
            variant="outline"
            className="flex-1 h-11 border-border text-muted-foreground font-bold rounded-lg"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming || isDflowInProgress}
          >
            {isDflowSuccess ? 'Close' : 'Cancel'}
          </Button>
          {!isDflowActive && (
            <Button
              className={cn(
                "flex-1 h-11 font-bold rounded-lg flex items-center justify-center gap-2",
                isBuy
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-destructive text-white hover:bg-destructive/90",
              )}
              onClick={onConfirm}
              disabled={isConfirming}
            >
              {isConfirming ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Placing order...</span>
                </>
              ) : (
                <>
                  <Zap className={cn("h-3.5 w-3.5", isBuy ? "fill-current" : "")} />
                  <span>Confirm {actionLabel} {sideLabel}</span>
                </>
              )}
            </Button>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 pt-2.5 pb-3 border-t border-border">
          <div className="flex items-center gap-2 min-w-0">
            <Image
              src={isPolygon ? '/polygon/logo.svg' : '/solana/logo.svg'}
              alt={chainLabel}
              width={14}
              height={14}
            />
            <p className="text-[11px] font-medium text-foreground">{chainLabel}</p>
            <span className="text-muted-foreground/60 text-[11px]">·</span>
            <p className="text-[11px] text-muted-foreground truncate">Routed via {exchangeLabel}</p>
          </div>
          <div className="flex items-center gap-1 text-success shrink-0">
            <Lock className="h-2.5 w-2.5" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.4px]">Secure</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({
  label,
  value,
  mono,
  valueClassName,
}: {
  label: React.ReactNode
  value: React.ReactNode
  mono?: boolean
  valueClassName?: string
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-[13px] font-semibold text-foreground",
          mono && "font-mono",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  )
}
