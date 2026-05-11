"use client"

import { useState, useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronRight, Star } from "lucide-react"
import type { EventGroup, EventOutcome } from "@/lib/types/event"
import { formatUsd, formatPercent, cn, extractOutcomeDiff } from "@/lib/utils"
import { Sparkline } from "./sparkline"
import { useWatchlist } from "@/hooks/use-watchlist"

function SourceBadge({ source }: { source: 'polymarket' | 'kalshi' | 'dflow' }) {
  if (source === 'polymarket') {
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

function OutcomeRow({
  outcome,
  event,
  index,
}: {
  outcome: EventOutcome
  event: EventGroup
  index: number
}) {
  const { isWatchlisted, toggleWatchlist } = useWatchlist()
  const [imgError, setImgError] = useState(false)
  const yesPrice = outcome.probability
  const noPrice = 1 - outcome.probability
  const marketHref = `/market/${outcome.marketSlug}`

  const closingIn = useMemo(() => {
    const closes = new Date(event.closesAt)
    const now = new Date()
    const diff = closes.getTime() - now.getTime()
    if (diff < 0) return "Closed"
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }, [event.closesAt])

  return (
    <tr
      className="relative h-[56px] border-b border-border/40 bg-[#0a0a0a] hover:bg-secondary/60 transition-colors cursor-pointer"
    >
      {/* Watchlist + row-wide Link overlay (see MarketTableRow for the pattern). */}
      <td className="w-10 text-center">
        <Link
          href={marketHref}
          aria-label={outcome.title}
          tabIndex={-1}
          prefetch={false}
          className="absolute inset-0 z-0"
        />
        <div className="relative z-10 flex justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleWatchlist(outcome.marketId)
            }}
          >
            <Star
              className={cn(
                "h-[18px] w-[18px] transition-colors",
                isWatchlisted(outcome.marketId)
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-muted-foreground/40 hover:text-primary"
              )}
            />
          </button>
        </div>
      </td>

      {/* Outcome name with source badge */}
      <td className="px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <div className="h-9 w-9 rounded-md bg-secondary overflow-hidden relative">
              {(outcome.imageUrl || event.imageUrl) && !imgError ? (
                <Image
                  src={outcome.imageUrl || event.imageUrl}
                  alt=""
                  fill
                  className="object-cover"
                  onError={() => setImgError(true)}
                />
              ) : null}
            </div>
            <div className="absolute -bottom-1 -right-1">
              <SourceBadge source={event.source} />
            </div>
          </div>
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <span className="text-[13px] font-medium text-foreground leading-tight line-clamp-1">
              {outcome.outcomeName ?? extractOutcomeDiff(outcome.title, event.title)}
            </span>
          </div>
        </div>
      </td>

      {/* Price YES | NO */}
      <td className="w-[140px] px-4 text-right">
        <div className="flex items-center justify-end gap-1">
          <span className="text-[14px] font-semibold text-[#22c05c] font-display">
            {(yesPrice * 100).toFixed(1)}¢
          </span>
          <span className="text-[14px] text-muted font-display">|</span>
          <span className="text-[14px] font-semibold text-destructive font-display">
            {(noPrice * 100).toFixed(1)}¢
          </span>
        </div>
      </td>

      {/* Probability */}
      <td className="hidden @min-[600px]:table-cell w-[80px] px-4 text-right">
        <span className="text-[14px] font-bold text-foreground font-display">
          {(outcome.probability * 100).toFixed(0)}%
        </span>
      </td>

      {/* Volume */}
      <td className="hidden @min-[500px]:table-cell w-[120px] px-4 text-right">
        <span className="text-[14px] font-medium text-foreground font-display">
          {formatUsd(outcome.volume)}
        </span>
      </td>

      {/* 24h Change */}
      <td className="hidden @min-[700px]:table-cell w-[110px] px-4 text-right">
        <span
          className={cn(
            "text-[14px] font-semibold font-display",
            outcome.change24h >= 0 ? "text-[#22c05c]" : "text-destructive"
          )}
        >
          {formatPercent(outcome.change24h)}
        </span>
      </td>

      {/* Liquidity */}
      <td className="hidden @min-[850px]:table-cell w-[120px] px-4 text-right">
        <span className="text-[14px] font-medium text-foreground font-display">
          {formatUsd(outcome.liquidity)}
        </span>
      </td>

      {/* Age */}
      <td className="hidden @min-[950px]:table-cell w-[70px] px-4 text-right">
        <span className="text-sm font-medium text-muted-foreground font-display">
          N/A
        </span>
      </td>

      {/* Closing In */}
      <td className="hidden @min-[1050px]:table-cell w-[100px] px-4 text-right">
        <span className="text-sm font-medium text-muted-foreground font-display">
          {closingIn}
        </span>
      </td>

      {/* Chart */}
      <td className="hidden @min-[1200px]:table-cell w-[180px] px-4">
        <div className="flex justify-center h-10 items-center">
          <Sparkline data={outcome.sparklineData} width={150} height={28} />
        </div>
      </td>

      {/* Action — Links so right-click on YES/NO offers "Open in new tab"
          for the side-specific URL. `relative z-10` keeps them above the
          row-wide Link overlay. */}
      <td className="hidden @min-[1350px]:table-cell w-[120px] px-4 text-right">
        <div className="relative z-10 flex items-center justify-end gap-1.5">
          <Link
            href={`${marketHref}?side=yes`}
            title={`Buy YES at ${(yesPrice * 100).toFixed(1)}¢`}
            prefetch={false}
            className="h-7 px-3 rounded-full bg-[#22c05c] text-black text-[11px] font-bold font-display tracking-wide uppercase flex items-center justify-center hover:bg-[#22c05c]/80 transition-colors"
          >
            YES
          </Link>
          <Link
            href={`${marketHref}?side=no`}
            title={`Buy NO at ${(noPrice * 100).toFixed(1)}¢`}
            prefetch={false}
            className="h-7 px-3 rounded-full bg-destructive text-black text-[11px] font-bold font-display tracking-wide uppercase flex items-center justify-center hover:bg-destructive/80 transition-colors"
          >
            NO
          </Link>
        </div>
      </td>
    </tr>
  )
}

export function EventTableRow({
  event,
  index = 0,
}: {
  event: EventGroup
  index?: number
}) {
  const [expanded, setExpanded] = useState(false)
  const [imgError, setImgError] = useState(false)

  const closingIn = useMemo(() => {
    const closes = new Date(event.closesAt)
    const now = new Date()
    const diff = closes.getTime() - now.getTime()
    if (diff < 0) return "Closed"
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor(
      (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    )
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }, [event.closesAt])

  return (
    <>
      {/* Parent event row */}
      <tr
        onClick={() => setExpanded(!expanded)}
        className="h-[72px] border-b border-border bg-background hover:bg-secondary transition-colors cursor-pointer group"
      >
        {/* Expand chevron */}
        <td className="w-10 text-center">
          <div className="flex justify-center">
            <ChevronRight
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                expanded && "rotate-90"
              )}
            />
          </div>
        </td>

        {/* Event title + image + single source badge */}
        <td className="px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="h-11 w-11 rounded-md bg-secondary overflow-hidden relative">
                {event.imageUrl && !imgError ? (
                  <Image
                    src={event.imageUrl}
                    alt=""
                    fill
                    className="object-cover"
                    onError={() => setImgError(true)}
                  />
                ) : null}
              </div>
              <div className="absolute -bottom-1 -right-1">
                <SourceBadge source={event.source} />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground leading-tight line-clamp-2 max-h-[2.5rem] overflow-hidden">
                {event.title}
              </div>
            </div>
          </div>
        </td>

        {/* Price area — show outcome count */}
        <td className="w-[140px] px-4 text-right">
          <span className="text-[14px] font-medium text-muted-foreground font-display">
            {event.outcomes.length} Outcomes
          </span>
        </td>

        {/* Prob — empty for parent */}
        <td className="hidden @min-[600px]:table-cell w-[80px] px-4 text-right" />

        {/* Volume */}
        <td className="hidden @min-[500px]:table-cell w-[120px] px-4 text-right">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(event.totalVolume)}
          </span>
        </td>

        {/* 24h Change — empty for parent */}
        <td className="hidden @min-[700px]:table-cell w-[110px] px-4 text-right" />

        {/* Liquidity */}
        <td className="hidden @min-[850px]:table-cell w-[120px] px-4 text-right">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(event.totalLiquidity)}
          </span>
        </td>

        {/* Age — N/A for events */}
        <td className="hidden @min-[950px]:table-cell w-[70px] px-4 text-right">
          <span className="text-sm font-medium text-muted-foreground font-display">
            N/A
          </span>
        </td>

        {/* Closing In */}
        <td className="hidden @min-[1050px]:table-cell w-[100px] px-4 text-right">
          <span className="text-sm font-medium text-muted-foreground font-display">
            {closingIn}
          </span>
        </td>

        {/* Chart — empty for parent */}
        <td className="hidden @min-[1200px]:table-cell w-[180px] px-4" />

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

      {/* Expanded outcome rows */}
      {expanded &&
        event.outcomes.map((outcome, i) => (
          <OutcomeRow
            key={outcome.id}
            outcome={outcome}
            event={event}
            index={i}
          />
        ))}
    </>
  )
}
