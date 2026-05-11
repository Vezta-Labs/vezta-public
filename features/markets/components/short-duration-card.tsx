"use client"

import Image from "next/image"
import Link from "next/link"
import type { Market } from "@/lib/types"
import { CountdownTimer } from "./countdown-timer"
import { cn, formatUsd } from "@/lib/utils"

function SourceBadge({ source }: { source: "polymarket" | "kalshi" | "dflow" }) {
  if (source === "polymarket") {
    return (
      <div className="w-[14px] h-[14px] rounded-[3px] overflow-hidden flex items-center justify-center">
        <Image src="/polymarket/logos/icon-blue.svg" alt="Polymarket" width={14} height={14} unoptimized />
      </div>
    )
  }
  return (
    <div className="w-[14px] h-[14px] rounded-[3px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
      <Image src="/kalshi/Kalshi_idXAaM9M7o_4.svg" alt="Kalshi" width={9} height={6} className="object-contain" unoptimized />
    </div>
  )
}

const TOKEN_META: Record<string, { icon: string; color: string }> = {
  BTC: { icon: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png", color: "#F7931A" },
  ETH: { icon: "https://assets.coingecko.com/coins/images/279/small/ethereum.png", color: "#627EEA" },
  SOL: { icon: "https://assets.coingecko.com/coins/images/4128/small/solana.png", color: "#9945FF" },
  XRP: { icon: "https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png", color: "#23292F" },
  DOGE: { icon: "https://assets.coingecko.com/coins/images/5/small/dogecoin.png", color: "#C2A633" },
  BNB: { icon: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png", color: "#F3BA2F" },
  HYPE: { icon: "https://assets.coingecko.com/coins/images/40488/small/hyperliquid.jpeg", color: "#00D1FF" },
}

interface ShortDurationCardProps {
  market: Market
}

export function ShortDurationCard({ market }: ShortDurationCardProps) {
  const asset = market.underlyingAsset ?? "BTC"
  const meta = TOKEN_META[asset] ?? TOKEN_META.BTC
  const duration = market.durationType === "SHORT_5M" ? "5 min" : "15 min"

  const upProb = Math.round(market.yesPrice * 100)
  const downProb = Math.round(market.noPrice * 100)
  const upMultiplier = market.yesPrice > 0 ? (1 / market.yesPrice).toFixed(2) : "—"
  const downMultiplier = market.noPrice > 0 ? (1 / market.noPrice).toFixed(2) : "—"

  // Display closesAt in user's local timezone
  const closesDate = new Date(market.closesAt)
  const dateStr = closesDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  const timeStr = closesDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })

  const isExpired = closesDate.getTime() < Date.now()

  return (
    <Link
      href={`/market/${market.slug}`}
      prefetch={false}
      className={cn(
        "block w-full text-left rounded-xl border border-border bg-card p-4 transition-all",
        "hover:border-primary/40 hover:bg-card/80 cursor-pointer",
        isExpired && "opacity-50",
      )}
    >
      {/* Header: Token icon + name + source badge */}
      <div className="flex items-center gap-2 mb-2">
        <div className="relative h-8 w-8 rounded-full overflow-hidden shrink-0" style={{ backgroundColor: meta.color }}>
          <Image src={meta.icon} alt="" fill sizes="32px" className="object-cover" unoptimized />
        </div>
        <span className="text-sm font-bold text-foreground">{asset}</span>
        <SourceBadge source={market.source} />
      </div>

      {/* Title: "BTC 5 min · $69,046.66 target" */}
      <div className="text-sm font-semibold text-foreground mb-0.5">
        {asset} {duration} {market.targetPrice ? `· ${formatUsd(market.targetPrice)} target` : ""}
      </div>

      {/* LIVE badge + time */}
      <div className="flex items-center gap-2 mb-3">
        {!isExpired ? (
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive" />
            </span>
            <span className="text-xs font-bold text-destructive">LIVE</span>
          </div>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">ENDED</span>
        )}
        <span className="text-xs text-muted-foreground">
          {dateStr} @ {timeStr}
        </span>
        {!isExpired && (
          <CountdownTimer closesAt={market.closesAt} className="text-xs ml-auto" />
        )}
      </div>

      {/* Up bar */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xs font-medium text-foreground w-10">Up</span>
        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-success rounded-full transition-all duration-500"
            style={{ width: `${Math.max(upProb, 2)}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground font-mono w-12 text-right">{upMultiplier}x</span>
        <span className="text-xs font-bold text-foreground border border-border rounded-full px-2 py-0.5 min-w-[40px] text-center">
          {upProb}%
        </span>
      </div>

      {/* Down bar */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-medium text-foreground w-10">Down</span>
        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-destructive rounded-full transition-all duration-500"
            style={{ width: `${Math.max(downProb, 2)}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground font-mono w-12 text-right">{downMultiplier}x</span>
        <span className="text-xs font-bold text-foreground border border-border rounded-full px-2 py-0.5 min-w-[40px] text-center">
          {downProb}%
        </span>
      </div>

      {/* Footer: Volume + market count */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatUsd(market.volume24h)} vol</span>
        <span>1 market</span>
      </div>
    </Link>
  )
}
