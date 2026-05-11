"use client"

import { useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import { MarketImage } from "@/components/ui/market-image"
import { Star } from "lucide-react"
import type { Market } from "@/lib/types"
import { formatUsd, formatPercent, formatPrice, cn, timeAgo } from "@/lib/utils"
import { Sparkline } from "./sparkline"
import { TickFlash } from "@/components/ui/tick-flash"
import { useTickDirection } from "@/hooks/use-tick-direction"
import { useSimulatedUpdates } from "@/hooks/use-simulated-updates"
import { useWatchlist } from "@/hooks/use-watchlist"

export function MarketTableRow({ market, index = 0 }: { market: Market; index?: number }) {
  const { isWatchlisted, toggleWatchlist } = useWatchlist()
  const marketHref = `/market/${market.slug}`

  // Prefer lastTradePrice over the midpoint when the exchange surfaces it —
  // that's what users see on Polymarket / Kalshi UIs. Fall back to yesPrice
  // (midpoint) for markets where no last trade has been recorded.
  const displayYes = market.lastTradePrice ?? market.yesPrice
  const displayNo = market.lastTradePrice != null
    ? +(1 - market.lastTradePrice).toFixed(4)
    : market.noPrice

  // Y/N action buttons show real tradeable prices: bestAsk to BUY YES,
  // (1 - bestBid) to BUY NO. Falls back to display prices for markets without
  // bid/ask quotes.
  const buyYesPrice = market.bestAsk ?? displayYes
  const buyNoPrice = market.bestBid != null
    ? +(1 - market.bestBid).toFixed(4)
    : displayNo

  const sim = useSimulatedUpdates(
    {
      yesPrice: displayYes,
      noPrice: displayNo,
      volume24h: market.volume24h,
      change24h: market.change24h,
      liquidity: market.liquidity,
    },
    ["yesPrice", "noPrice", "volume24h", "change24h", "liquidity"],
    2500,
    0.5
  )

  const changeTick = useTickDirection(sim.change24h)
  const prob = displayYes * 100

  const closingIn = useMemo(() => {
    const closes = new Date(market.closesAt)
    const now = new Date()
    const diff = closes.getTime() - now.getTime()
    if (diff < 0) return "Closed"
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }, [market.closesAt])

  return (
    <tr
      className="relative h-[72px] border-b border-border bg-background hover:bg-secondary transition-colors cursor-pointer group"
    >
      {/* Watchlist + row-wide Link overlay.
          The absolute Link (z-0) covers the entire <tr> so right-click,
          middle-click, and Cmd/Ctrl-click get the browser's native
          "Open in new tab". Interactive elements use `relative z-10` so
          their clicks land on them, not the link. */}
      <td className="w-10 text-center">
        <Link
          href={marketHref}
          aria-label={market.title}
          tabIndex={-1}
          prefetch={false}
          className="absolute inset-0 z-0"
        />
        <div className="relative z-10 flex justify-center">
          <button
            onClick={(e) => {
              e.stopPropagation()
              toggleWatchlist(market.id)
            }}
          >
            <Star
              className={cn(
                "h-[18px] w-[18px] transition-colors",
                isWatchlisted(market.id)
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-muted-foreground/40 hover:text-primary"
              )}
            />
          </button>
        </div>
      </td>

      {/* Market */}
      <td className="px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <MarketImage src={market.imageUrl} size={44} />
            {/* Source badge - bottom-right corner overlay */}
            <div className="absolute -bottom-1 -right-1 flex items-center justify-center">
              {market.source === 'polymarket' ? (
                <div className="w-[18px] h-[18px] rounded-[4px] overflow-hidden flex items-center justify-center">
                  <Image
                    src="/polymarket/logos/icon-blue.svg"
                    alt="Polymarket"
                    width={18}
                    height={18}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-[18px] h-[18px] rounded-[4px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                    alt="Kalshi"
                    width={11}
                    height={8}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-foreground leading-tight line-clamp-2 max-h-[2.5rem] overflow-hidden">
              {market.title}
            </div>
          </div>
        </div>
      </td>

      {/* Price YES/NO */}
      <td className="w-[140px] px-4 text-right">
        <div className="flex items-center justify-end gap-1">
          <TickFlash value={sim.yesPrice} flash showArrow className="tick-flash-directional text-[#22c05c]" as="span">
            <span className="text-[15px] font-semibold text-[#22c05c] font-display">
              {formatPrice(displayYes)}
            </span>
          </TickFlash>
          <span className="text-[15px] text-muted font-display">|</span>
          <TickFlash value={sim.noPrice} flash showArrow className="tick-flash-directional text-destructive" as="span">
            <span className="text-[15px] font-semibold text-destructive font-display">
              {formatPrice(displayNo)}
            </span>
          </TickFlash>
        </div>
      </td>

      {/* Prob (%) */}
      <td className="hidden @min-[600px]:table-cell w-[80px] px-4 text-right">
        <TickFlash value={sim.yesPrice} flash className="tick-flash-directional" as="span">
          <span className="text-base font-bold text-foreground font-display">
            {prob.toFixed(0)}%
          </span>
        </TickFlash>
      </td>

      {/* Volume 24h */}
      <td className="hidden @min-[500px]:table-cell w-[120px] px-4 text-right">
        <TickFlash value={sim.volume24h} flash className="tick-flash-directional" as="span">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(market.volume24h)}
          </span>
        </TickFlash>
      </td>

      {/* 24h Change */}
      <td className="hidden @min-[700px]:table-cell w-[110px] px-4 text-right">
        <TickFlash value={sim.change24h} flash className="tick-flash-directional" as="span">
          <span
            className={cn(
              "text-[15px] font-semibold font-display inline-block transition-transform duration-200",
              market.change24h >= 0 ? "text-[#22c05c]" : "text-destructive",
              changeTick.direction !== "neutral" && "animate-[scale-bounce_300ms_ease-out]"
            )}
          >
            {formatPercent(market.change24h)}
          </span>
        </TickFlash>
      </td>

      {/* Liquidity */}
      <td className="hidden @min-[850px]:table-cell w-[120px] px-4 text-right">
        <TickFlash value={sim.liquidity} flash className="tick-flash-directional" as="span">
          <span className="text-[15px] font-medium text-foreground font-display">
            {formatUsd(market.liquidity)}
          </span>
        </TickFlash>
      </td>

      {/* Age */}
      <td className="hidden @min-[950px]:table-cell w-[70px] px-4 text-right">
        <span className="text-sm font-medium text-muted-foreground font-display">
          {timeAgo(market.createdAt).replace(' ago', '')}
        </span>
      </td>

      {/* Closing In */}
      <td className="hidden @min-[1050px]:table-cell w-[100px] px-4 text-right">
        <span className="text-sm font-medium text-muted-foreground font-display">
          {closingIn}
        </span>
      </td>

      {/* Sparkline */}
      <td className="hidden @min-[1200px]:table-cell w-[180px] px-4">
        <div className="flex justify-center h-10 items-center">
          <Sparkline data={market.sparklineData} width={150} height={28} />
        </div>
      </td>

      {/* Action — full YES/NO labels. Prices live in the PRICE column already.
          Rendered as Links so right-click also offers "Open in new tab" with
          the side query intact. `relative z-10` keeps them above the row-wide
          Link overlay so clicks land on the side-specific link. */}
      <td className="hidden @min-[1350px]:table-cell w-[120px] px-4 text-right">
        <div className="relative z-10 flex items-center justify-end gap-1.5">
          <Link
            href={`${marketHref}?side=yes`}
            title={`Buy YES at ${formatPrice(buyYesPrice)}`}
            prefetch={false}
            className="h-7 px-3 rounded-full bg-[#22c05c] text-black text-[11px] font-bold font-display tracking-wide uppercase flex items-center justify-center hover:bg-[#22c05c]/80 transition-colors"
          >
            YES
          </Link>
          <Link
            href={`${marketHref}?side=no`}
            title={`Buy NO at ${formatPrice(buyNoPrice)}`}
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
