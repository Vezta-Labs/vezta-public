"use client"

import { useState, useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronRight, Zap, ArrowUpDown, Star } from "lucide-react"
import type { ArbitrageOpportunity, ArbitrageSource } from "@/lib/types/arbitrage"
import { formatUsd, formatPercent, cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MarketImage } from "@/components/ui/market-image"
import { Sparkline } from "./sparkline"
import { useWatchlist } from "@/hooks/use-watchlist"

function SourceBadge({ source }: { source: "polymarket" | "kalshi" | "dflow" }) {
  if (source === "polymarket") {
    return (
      <div className="w-[18px] h-[18px] rounded-[4px] overflow-hidden flex items-center justify-center">
        <Image
          src="/polymarket/logos/icon-blue.svg"
          alt="Polymarket"
          width={18}
          height={18}
          className="object-cover"
        />
      </div>
    )
  }
  return (
    <div className="w-[18px] h-[18px] rounded-[4px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
      <Image
        src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
        alt="Kalshi"
        width={11}
        height={8}
        className="object-contain"
      />
    </div>
  )
}

function SourceRow({
  arbSource,
  opportunity,
  index,
}: {
  arbSource: ArbitrageSource
  opportunity: ArbitrageOpportunity
  index: number
}) {
  const { isWatchlisted, toggleWatchlist } = useWatchlist()
  const probability = arbSource.yesPrice
  const marketHref = `/market/${arbSource.slug}`

  const closingIn = useMemo(() => {
    const closes = new Date(opportunity.closesAt)
    const now = new Date()
    const diff = closes.getTime() - now.getTime()
    if (diff < 0) return "Closed"
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor(
      (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    )
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }, [opportunity.closesAt])

  return (
    <motion.tr
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ delay: index * 0.03, duration: 0.15 }}
      className="relative h-[56px] border-b border-border/40 bg-[#0a0a0a] hover:bg-secondary/60 transition-colors cursor-pointer"
    >
      {/* Watchlist (per-source) + row-wide Link overlay
          (see MarketTableRow for the pattern). */}
      <td className="w-10 text-center">
        <Link
          href={marketHref}
          aria-label={opportunity.title}
          tabIndex={-1}
          prefetch={false}
          className="absolute inset-0 z-0"
        />
        <div className="relative z-10 flex justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleWatchlist(arbSource.marketId)
            }}
            aria-label={
              isWatchlisted(arbSource.marketId)
                ? "Remove from watchlist"
                : "Add to watchlist"
            }
          >
            <Star
              className={cn(
                "h-[14px] w-[14px] transition-colors",
                isWatchlisted(arbSource.marketId)
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-muted-foreground/40 hover:text-primary"
              )}
            />
          </button>
        </div>
      </td>

      {/* Source + market title */}
      <td className="px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <MarketImage src={opportunity.imageUrl} size={36} />
            <div className="absolute -bottom-1 -right-1">
              <SourceBadge source={arbSource.source} />
            </div>
          </div>
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <span className="text-[13px] font-medium text-foreground leading-tight line-clamp-1">
              {opportunity.title}
            </span>
          </div>
        </div>
      </td>

      {/* Price YES | NO */}
      <td className="w-[140px] px-4 text-right">
        <div className="flex items-center justify-end gap-1">
          <span className="text-[14px] font-semibold text-[#22c05c] font-display">
            {(arbSource.yesPrice * 100).toFixed(1)}¢
          </span>
          <span className="text-[14px] text-muted font-display">|</span>
          <span className="text-[14px] font-semibold text-destructive font-display">
            {(arbSource.noPrice * 100).toFixed(1)}¢
          </span>
        </div>
      </td>

      {/* Probability */}
      <td className="hidden @min-[600px]:table-cell w-[80px] px-4 text-right">
        <span className="text-[14px] font-bold text-foreground font-display">
          {(probability * 100).toFixed(0)}%
        </span>
      </td>

      {/* Volume 24h */}
      <td className="hidden @min-[500px]:table-cell w-[120px] px-4 text-right">
        <span className="text-[14px] font-medium text-foreground font-display">
          {formatUsd(arbSource.volume24h)}
        </span>
      </td>

      {/* 24h Change */}
      <td className="hidden @min-[700px]:table-cell w-[110px] px-4 text-right">
        <span
          className={cn(
            "text-[14px] font-semibold font-display",
            arbSource.change24h >= 0 ? "text-[#22c05c]" : "text-destructive"
          )}
        >
          {formatPercent(arbSource.change24h)}
        </span>
      </td>

      {/* Liquidity */}
      <td className="hidden @min-[850px]:table-cell w-[120px] px-4 text-right">
        <span className="text-[14px] font-medium text-foreground font-display">
          {formatUsd(arbSource.liquidity)}
        </span>
      </td>

      {/* Spread — empty for child */}
      <td className="hidden @min-[850px]:table-cell w-[70px] px-4 text-right" />

      {/* Closing In */}
      <td className="hidden @min-[1050px]:table-cell w-[100px] px-4 text-right">
        <span className="text-sm font-medium text-muted-foreground font-display">
          {closingIn}
        </span>
      </td>

      {/* Chart */}
      <td className="hidden @min-[1200px]:table-cell w-[180px] px-4">
        <div className="flex justify-center h-10 items-center">
          <Sparkline data={arbSource.sparklineData} width={150} height={28} />
        </div>
      </td>

      {/* Action — Links so right-click on YES/NO offers "Open in new tab"
          for the side-specific URL. `relative z-10` keeps them above the
          row-wide Link overlay. */}
      <td className="hidden @min-[1350px]:table-cell w-[120px] px-4 text-right">
        <div className="relative z-10 flex items-center justify-end gap-1.5">
          <Link
            href={`${marketHref}?side=yes`}
            title={`Buy YES at ${(arbSource.yesPrice * 100).toFixed(1)}¢`}
            prefetch={false}
            className="h-7 px-3 rounded-full bg-[#22c05c] text-black text-[11px] font-bold font-display tracking-wide uppercase flex items-center justify-center hover:bg-[#22c05c]/80 transition-colors"
          >
            YES
          </Link>
          <Link
            href={`${marketHref}?side=no`}
            title={`Buy NO at ${(arbSource.noPrice * 100).toFixed(1)}¢`}
            prefetch={false}
            className="h-7 px-3 rounded-full bg-destructive text-black text-[11px] font-bold font-display tracking-wide uppercase flex items-center justify-center hover:bg-destructive/80 transition-colors"
          >
            NO
          </Link>
        </div>
      </td>
    </motion.tr>
  )
}

function SpreadIndicatorRow({
  opportunity,
  index,
}: {
  opportunity: ArbitrageOpportunity
  index: number
}) {
  return (
    <motion.tr
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ delay: index * 0.03, duration: 0.15 }}
      className="h-[40px] border-b border-border/40 bg-[#0a0a0a]"
    >
      <td colSpan={11}>
        <div className="flex items-center justify-center gap-3 px-4">
          <div className="flex items-center gap-2 text-[13px]">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#22c05c]" />
            <span className="text-[#22c05c] font-semibold font-display">
              {(opportunity.spread * 100).toFixed(1)}¢ spread
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground font-medium">
              {opportunity.direction}
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-[#22c05c] font-semibold font-display">
              +{(opportunity.roi * 100).toFixed(1)}% ROI
            </span>
          </div>
          <Button
            size="sm"
            className="bg-[#22c05c] text-black hover:bg-[#22c05c]/90 font-bold text-[12px] h-7 px-3 rounded-md gap-1 tracking-[0.5px]"
            onClick={(e) => e.stopPropagation()}
          >
            <Zap className="h-3 w-3 fill-current" />
            Execute Arb
          </Button>
        </div>
      </td>
    </motion.tr>
  )
}

export function ArbScannerRow({
  opportunity,
  index = 0,
}: {
  opportunity: ArbitrageOpportunity
  index?: number
}) {
  const [expanded, setExpanded] = useState(false)

  const avgProb = useMemo(() => {
    const sum = opportunity.sources.reduce((acc, s) => acc + s.yesPrice, 0)
    return (sum / opportunity.sources.length) * 100
  }, [opportunity.sources])

  const avgChange = useMemo(() => {
    const sum = opportunity.sources.reduce((acc, s) => acc + s.change24h, 0)
    return sum / opportunity.sources.length
  }, [opportunity.sources])

  const closingIn = useMemo(() => {
    const closes = new Date(opportunity.closesAt)
    const now = new Date()
    const diff = closes.getTime() - now.getTime()
    if (diff < 0) return "Closed"
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor(
      (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    )
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }, [opportunity.closesAt])

  return (
    <>
      {/* Parent arbitrage row */}
      <tr
        onClick={() => setExpanded(!expanded)}
        className="h-[72px] border-b border-border bg-background hover:bg-secondary transition-colors cursor-pointer group"
      >
        {/* Expand chevron — per-source watchlist stars live on the source rows */}
        <td className="w-10 text-center">
          <div className="flex justify-center">
            <ChevronRight
              className={cn(
                "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200",
                expanded && "rotate-90"
              )}
            />
          </div>
        </td>

        {/* Market title + image */}
        <td className="px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <MarketImage src={opportunity.imageUrl} size={44} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground leading-tight line-clamp-2 max-h-[2.5rem] overflow-hidden">
                {opportunity.title}
              </div>
            </div>
          </div>
        </td>

        {/* Price area — show source count */}
        <td className="w-[140px] px-4 text-right">
          <span className="text-[14px] font-medium text-muted-foreground font-display">
            {opportunity.sources.length} Sources
          </span>
        </td>

        {/* Prob — average across sources */}
        <td className="hidden @min-[600px]:table-cell w-[80px] px-4 text-right">
          <span className="text-base font-bold text-foreground font-display">
            {avgProb.toFixed(0)}%
          </span>
        </td>

        {/* Combined Volume */}
        <td className="hidden @min-[500px]:table-cell w-[120px] px-4 text-right">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(opportunity.combinedVolume)}
          </span>
        </td>

        {/* 24h Change — average across sources */}
        <td className="hidden @min-[700px]:table-cell w-[110px] px-4 text-right">
          <span
            className={cn(
              "text-[15px] font-semibold font-display",
              avgChange >= 0 ? "text-[#22c05c]" : "text-destructive"
            )}
          >
            {formatPercent(avgChange)}
          </span>
        </td>

        {/* Combined Liquidity */}
        <td className="hidden @min-[850px]:table-cell w-[120px] px-4 text-right">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(opportunity.combinedLiquidity)}
          </span>
        </td>

        {/* Spread badge */}
        <td className="hidden @min-[850px]:table-cell w-[70px] px-4 text-right">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[12px] font-bold font-display bg-primary/15 text-[#22c05c]">
            {(opportunity.spread * 100).toFixed(1)}¢
          </span>
        </td>

        {/* Closing In */}
        <td className="hidden @min-[1050px]:table-cell w-[100px] px-4 text-right">
          <span className="text-sm font-medium text-muted-foreground font-display">
            {closingIn}
          </span>
        </td>

        {/* Chart — show ROI instead */}
        <td className="hidden @min-[1200px]:table-cell w-[180px] px-4">
          <div className="flex justify-center h-10 items-center">
            <span className="text-[15px] font-bold text-[#22c05c] font-display">
              +{(opportunity.roi * 100).toFixed(1)}% ROI
            </span>
          </div>
        </td>

        {/* Action */}
        <td className="hidden @min-[1350px]:table-cell w-[120px] px-4 text-right">
          <button
            className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded(!expanded)
            }}
          >
            {expanded ? "Hide" : "Show"}
          </button>
        </td>
      </tr>

      {/* Expanded source rows — rendered as sibling <tr> elements sharing the same columns */}
      <AnimatePresence>
        {expanded && (
          <>
            {opportunity.sources.map((arbSource, i) => (
              <SourceRow
                key={`${opportunity.id}-${arbSource.source}`}
                arbSource={arbSource}
                opportunity={opportunity}
                index={i}
              />
            ))}
            <SpreadIndicatorRow
              key={`${opportunity.id}-spread`}
              opportunity={opportunity}
              index={opportunity.sources.length}
            />
          </>
        )}
      </AnimatePresence>
    </>
  )
}
