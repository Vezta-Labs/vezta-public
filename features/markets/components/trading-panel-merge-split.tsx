"use client"

import { useState, useMemo } from "react"
import type { Market, MergeSplitAction } from "@/lib/types"
import { cn, formatSide } from "@/lib/utils"
import {
  Merge,
  Split,
  Info,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ArrowDown,
  ArrowUp,
} from "lucide-react"
import { useGetSubWallets, getSubWalletsQueryKey } from "@/lib/api/gen/hooks/walletController"
import { useGetPositions, getPositionsQueryKey } from "@/lib/api/gen/hooks/portfolioController"
import { useMerge } from "@/lib/api/gen/hooks/mergeSplitController/useMerge"
import { useSplit } from "@/lib/api/gen/hooks/mergeSplitController/useSplit"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"

const MERGE_PRESETS = [10, 25, 50] as const
const SPLIT_PRESETS = [1, 2, 5] as const

export function TradingPanelMergeSplit({
  market,
  initialAction = "merge",
  isShortDuration = false,
}: {
  market: Market
  initialAction?: MergeSplitAction
  isShortDuration?: boolean
}) {
  const yesLabel = formatSide("yes", isShortDuration)
  const noLabel = formatSide("no", isShortDuration)
  const action: MergeSplitAction = initialAction
  const isMerge = action === "merge"
  const [amountStr, setAmountStr] = useState("")
  const [activePreset, setActivePreset] = useState<number | null>(null)

  const queryClient = useQueryClient()
  const { data: walletsData } = useGetSubWallets()
  const { data: positionsData } = useGetPositions()
  const { mutate: executeMerge, isPending: isMerging } = useMerge()
  const { mutate: executeSplit, isPending: isSplitting } = useSplit()
  const isExecuting = isMerging || isSplitting

  const holdings = useMemo(() => {
    if (!positionsData?.positions) return null
    const marketPositions = positionsData.positions.filter((p: any) => p.marketId === market.id)
    const yesPos = marketPositions.find((p: any) => p.side === "yes")
    const noPos = marketPositions.find((p: any) => p.side === "no")
    const yesShares = yesPos?.shares ?? 0
    const noShares = noPos?.shares ?? 0
    return { yesShares, noShares, maxMerge: Math.min(yesShares, noShares) }
  }, [positionsData, market.id])

  const maxMerge = holdings?.maxMerge ?? 0
  const yesShares = holdings?.yesShares ?? 0
  const noShares = holdings?.noShares ?? 0

  const amount = parseInt(amountStr) || 0
  const totalUsd = amount * 1
  const fee = amount > 0 ? Math.max(0.01, amount * 0.002) : 0
  const netUsd = isMerge ? totalUsd - fee : totalUsd + fee

  const availableBalance = market.source === "polymarket"
    ? (walletsData?.polygon?.balance?.usdc ?? "0.00")
    : (walletsData?.solana?.balance?.usdc ?? "0.00")
  const availableNum = parseFloat(availableBalance) || 0

  if (market.source !== "polymarket") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
        <Merge className="h-8 w-8 text-muted-foreground/40" />
        <div>
          <p className="text-sm font-semibold text-muted-foreground font-display">
            Merge & Split Coming Soon
          </p>
          <p className="text-xs text-muted-foreground/60 font-display mt-1 max-w-[240px]">
            Merge and split are currently only available for Polymarket markets. DFlow support is on the way.
          </p>
        </div>
      </div>
    )
  }

  const presets = isMerge ? MERGE_PRESETS : SPLIT_PRESETS
  const ceiling = isMerge ? maxMerge : Math.floor(availableNum)

  const canExecute = isMerge
    ? amount > 0 && amount <= maxMerge
    : amount > 0 && netUsd <= availableNum

  function handlePreset(size: number) {
    setActivePreset(size)
    const clamped = Math.min(size, ceiling)
    setAmountStr(clamped.toString())
  }

  function handleMax() {
    setActivePreset(null)
    setAmountStr(ceiling.toString())
  }

  function handleRefresh() {
    queryClient.invalidateQueries({ queryKey: getPositionsQueryKey() })
    queryClient.invalidateQueries({ queryKey: getSubWalletsQueryKey() })
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Info banner */}
      <div className="p-2.5 rounded-sm bg-card border border-border flex gap-2 items-start">
        <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-foreground leading-snug font-display">
            {isMerge
              ? `Combine 1 ${yesLabel} + 1 ${noLabel} share into $1.00 USDC.`
              : `Pay $1 USDC to receive 1 ${yesLabel} + 1 ${noLabel} share.`}
          </p>
          <p className="text-[11px] text-muted-foreground leading-snug font-display">
            {isMerge ? "Requires holding both sides." : "Useful for selling a side you don't hold."}
          </p>
        </div>
      </div>

      {/* Holdings card */}
      <div className="p-3 rounded-sm bg-card border border-border flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-muted-foreground tracking-[1px] uppercase font-display">
            Your Holdings
          </span>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors font-display"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[13px] font-medium font-display text-foreground">{yesLabel} shares</span>
          </div>
          <span className="text-[13px] font-semibold font-mono text-success">
            {yesShares.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
            <span className="text-[13px] font-medium font-display text-foreground">{noLabel} shares</span>
          </div>
          <span className="text-[13px] font-semibold font-mono text-destructive">
            {noShares.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center gap-2">
            {isMerge ? (
              <Merge className="h-3 w-3 text-muted-foreground" />
            ) : (
              <Split className="h-3 w-3 text-muted-foreground" />
            )}
            <span className="text-[13px] font-medium font-display text-muted-foreground">
              {isMerge ? "Max mergeable pairs" : "USDC available"}
            </span>
          </div>
          <span className="text-[13px] font-bold font-mono text-primary">
            {isMerge ? maxMerge.toLocaleString() : `$${availableBalance}`}
          </span>
        </div>
      </div>

      {/* Merge: disabled if no pairs */}
      {isMerge && maxMerge === 0 && (
        <div className="p-3 rounded-sm bg-[#1A1A00] border border-[#F59E0B40] flex gap-2 items-start">
          <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed font-display">
            You need both {yesLabel} and {noLabel} shares on this market to merge. Buy the opposite side or use Split instead.
          </p>
        </div>
      )}

      {(!isMerge || maxMerge > 0) && (
        <>
          {/* Section heading */}
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-xs font-medium text-foreground font-display">
              {isMerge ? "Pairs to merge" : "Units to split"}
            </span>
            <span className="text-[11px] text-muted-foreground font-display">= $1 each</span>
          </div>

          {/* Amount input */}
          <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-sm bg-card border border-border">
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value.replace(/[^0-9]/g, ""))
                setActivePreset(null)
              }}
              className="bg-transparent text-[28px] font-semibold font-display text-foreground outline-none w-full min-w-0"
            />
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-muted-foreground font-display whitespace-nowrap">
                {isMerge
                  ? `of ${maxMerge.toLocaleString()} max`
                  : `of $${availableBalance} cash`}
              </span>
              <button
                onClick={handleMax}
                className="px-2 py-1 rounded-sm border border-primary text-primary text-[11px] font-bold font-display hover:bg-primary/10 transition-colors"
              >
                MAX
              </button>
            </div>
          </div>

          {/* Preset chips */}
          <div className="flex items-center gap-1.5">
            {presets.map((size) => (
              <button
                key={size}
                onClick={() => handlePreset(size)}
                className={cn(
                  "flex-1 py-1.5 rounded-sm text-xs font-bold transition-all border font-display",
                  activePreset === size
                    ? "border-primary/60 bg-primary/20 text-primary shadow-[inset_0_1px_0_rgba(212,255,43,0.1)]"
                    : "border-border bg-secondary/40 text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/[0.06]",
                )}
              >
                {size}
              </button>
            ))}
            <button
              onClick={handleMax}
              className={cn(
                "flex-1 py-1.5 rounded-sm text-xs font-bold transition-all border font-display",
                amountStr !== "" && activePreset === null && parseInt(amountStr) === ceiling
                  ? "border-primary/60 bg-primary/20 text-primary shadow-[inset_0_1px_0_rgba(212,255,43,0.1)]"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/[0.06]",
              )}
            >
              MAX
            </button>
          </div>

          {/* Effects rows */}
          <div className="flex flex-col gap-1 pt-1">
            {isMerge ? (
              <>
                <div className="flex items-center justify-between text-sm font-display">
                  <div className="flex items-center gap-1.5">
                    <ArrowDown className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">YES burned</span>
                  </div>
                  <span className="font-bold text-destructive font-mono">-{amount}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-display">
                  <div className="flex items-center gap-1.5">
                    <ArrowDown className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">NO burned</span>
                  </div>
                  <span className="font-bold text-destructive font-mono">-{amount}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm font-display">
                  <div className="flex items-center gap-1.5">
                    <ArrowUp className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">YES received</span>
                  </div>
                  <span className="font-bold text-success font-mono">+{amount}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-display">
                  <div className="flex items-center gap-1.5">
                    <ArrowUp className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">NO received</span>
                  </div>
                  <span className="font-bold text-success font-mono">+{amount}</span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between text-sm font-display">
              <span className="text-muted-foreground">Network fee</span>
              <span className="text-muted-foreground font-mono">${fee.toFixed(2)}</span>
            </div>
          </div>

          {/* You spend / receive strip */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-sm bg-success/10 border border-success/30">
            <div className="flex items-start gap-2 min-w-0">
              {isMerge ? (
                <ArrowUp className="h-4 w-4 text-success shrink-0 mt-0.5" />
              ) : (
                <ArrowDown className="h-4 w-4 text-success shrink-0 mt-0.5" />
              )}
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[13px] font-semibold text-foreground font-display">
                  {isMerge ? "You receive" : "You spend"}
                </span>
                <span className="text-[11px] text-muted-foreground font-display truncate">
                  {isMerge
                    ? "USDC instantly"
                    : `+ Receive ${amount} YES & ${amount} NO`}
                </span>
              </div>
            </div>
            <span className="text-success font-mono text-2xl font-bold shrink-0">
              ${netUsd.toFixed(2)}
            </span>
          </div>

          {/* Execute button */}
          <button
            disabled={!canExecute || isExecuting}
            onClick={() => {
              const mutate = isMerge ? executeMerge : executeSplit
              mutate(
                { data: { marketId: market.id, amount } },
                {
                  onSuccess: (res: any) => {
                    queryClient.invalidateQueries({ queryKey: getPositionsQueryKey() })
                    queryClient.invalidateQueries({ queryKey: getSubWalletsQueryKey() })
                    const txHash = res?.txHash
                    toast.success(
                      isMerge
                        ? `Merged ${amount} pairs${txHash ? ` · tx: ${txHash.slice(0, 8)}...` : ""}`
                        : `Split ${amount} units${txHash ? ` · tx: ${txHash.slice(0, 8)}...` : ""}`,
                    )
                    setAmountStr("")
                    setActivePreset(null)
                  },
                  onError: (err) => {
                    toast.error(err.message || `Failed to ${action}`)
                  },
                },
              )
            }}
            className={cn(
              "w-full h-12 rounded-sm font-bold text-base flex items-center justify-center gap-2 transition-colors font-display",
              canExecute && !isExecuting
                ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_20px_rgba(212,255,43,0.25)]"
                : "bg-secondary text-muted-foreground cursor-not-allowed",
            )}
          >
            {isExecuting ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" />
            ) : isMerge ? (
              <Merge className="h-[18px] w-[18px]" />
            ) : (
              <Split className="h-[18px] w-[18px]" />
            )}
            {isExecuting
              ? isMerge
                ? "Merging..."
                : "Splitting..."
              : isMerge
                ? `Merge ${amount || 0} Pairs`
                : `Split $${totalUsd.toFixed(2)} USDC`}
          </button>
        </>
      )}

      {/* Routing footer */}
      <p className="text-[11px] text-muted-foreground/70 text-center font-display w-full pt-1">
        {isMerge
          ? "Redeems token pairs on-chain via Polymarket CTF"
          : "Mints YES + NO token pair on-chain via Polymarket CTF"}
      </p>
    </div>
  )
}
