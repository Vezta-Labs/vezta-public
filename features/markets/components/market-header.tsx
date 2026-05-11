"use client"

import { useState } from "react"
import Image from "next/image"
import { MarketImage } from "@/components/ui/market-image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Share2, Star, Bell, ChevronDown, Check } from "lucide-react"
import { useAtomValue } from "jotai"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Market } from "@/lib/types"
import { wsStatusAtom } from "@/lib/ws/atoms"
import { CountdownTimer } from "./countdown-timer"
import type { EventMarketDto } from "@/lib/api/gen/models/EventMarketDto"
import { useGetEventBySlug } from "@/lib/api/gen/hooks/eventsController/useGetEventBySlug"
import { formatPrice, formatUsd, formatPercent, cn } from "@/lib/utils"

export function MarketHeader({
  market,
  isStarred,
  onShareClick,
  onStarClick,
  onAlertClick,
  minimal,
  eventGroupSlug,
}: {
  market: Market
  isStarred?: boolean
  onShareClick?: () => void
  onStarClick?: () => void
  onAlertClick?: () => void
  minimal?: boolean
  eventGroupSlug?: string
}) {
  const router = useRouter()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const wsStatus = useAtomValue(wsStatusAtom)
  const wsLabel =
    wsStatus === "connected"
      ? "Live"
      : wsStatus === "connecting"
        ? "Connecting"
        : wsStatus === "reconnecting"
          ? "Reconnecting"
          : "Offline"
  const wsDotClass =
    wsStatus === "connected"
      ? "bg-success"
      : wsStatus === "connecting" || wsStatus === "reconnecting"
        ? "bg-yellow-400"
        : "bg-destructive"

  const isShortDuration =
    market.durationType === "SHORT_5M" || market.durationType === "SHORT_15M"

  const { data: eventData } = useGetEventBySlug(eventGroupSlug ?? "", {
    query: { enabled: !!eventGroupSlug },
  })

  const siblingMarkets = eventData?.markets
  const hasEventDropdown = !!siblingMarkets && siblingMarkets.length > 1

  return (
    <div className="h-13 bg-background border-b border-border flex items-center px-4 gap-4 shrink-0 z-10">
      {/* Left: Back + Market info */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {!minimal && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
            onClick={() => router.push("/terminal")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}

        {/* Avatar with source badge overlay */}
        <div className="relative shrink-0">
          <MarketImage src={market.imageUrl} size={40} />
          <div className="absolute -bottom-1 -right-1 flex items-center justify-center">
            {market.source === "polymarket" ? (
              <div className="w-4.5 h-4.5 rounded-md overflow-hidden flex items-center justify-center">
                <Image
                  src="/polymarket/logos/icon-blue.svg"
                  alt="Polymarket"
                  width={18}
                  height={18}
                  className="object-cover"
                />
              </div>
            ) : market.source === "kalshi" ? (
              <div className="w-4.5 h-4.5 rounded-md bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                <Image
                  src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                  alt="Kalshi"
                  width={11}
                  height={8}
                  className="object-contain"
                />
              </div>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 flex flex-col gap-0.5">
          {hasEventDropdown ? (
            <Popover open={dropdownOpen} onOpenChange={setDropdownOpen}>
              <PopoverTrigger asChild>
                <button className="flex items-center gap-1.5 min-w-0 group cursor-pointer">
                  <h1 className="text-base font-bold text-foreground truncate">
                    {market.title}
                  </h1>
                  <ChevronDown className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                    dropdownOpen && "rotate-180"
                  )} />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                className="w-95 p-0 border-border bg-background overflow-hidden"
              >
                <div className="px-3 py-2 border-b border-border">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-[1px]">
                    {eventData?.title ?? "Event Markets"}
                  </span>
                </div>
                <div className="max-h-80 overflow-y-auto py-1">
                  {siblingMarkets.map((m: EventMarketDto) => {
                    const isActive = m.slug === market.slug
                    return (
                      <Link
                        key={m.id}
                        href={`/market/${m.slug}`}
                        onClick={() => setDropdownOpen(false)}
                        className={cn(
                          "flex items-center justify-between gap-3 px-3 py-2 transition-colors",
                          isActive
                            ? "bg-secondary/60"
                            : "hover:bg-secondary/40"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={cn(
                            "h-6 w-6 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold uppercase overflow-hidden relative",
                            isActive ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
                          )}>
                            {(m as any).imageUrl ? (
                              <Image src={(m as any).imageUrl} alt="" fill className="object-cover" unoptimized />
                            ) : (
                              m.title.charAt(0)
                            )}
                          </div>
                          {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                          <span className={cn(
                            "text-sm truncate",
                            isActive ? "text-foreground font-semibold" : "text-muted-foreground"
                          )}>
                            {m.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-mono font-bold text-success">
                            {(m.yesPrice * 100).toFixed(0)}¢
                          </span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {formatUsd(m.volume24h)}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-foreground truncate">
                {market.title}
              </h1>
            </div>
          )}
          {isShortDuration && market.targetPrice != null && (
            <div className="text-xs text-muted-foreground">
              {market.underlyingAsset ? `${market.underlyingAsset.toUpperCase()} ` : ""}
              Up or Down vs
              <span className="ml-1 font-mono font-medium text-foreground">
                {formatUsd(market.targetPrice)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Short-duration badge + countdown */}
      {isShortDuration && (
        <div className="flex items-center gap-3 shrink-0">
          <span className="rounded bg-primary/20 text-primary text-xs font-bold px-2 py-0.5">
            {market.durationType === "SHORT_5M" ? "5M" : "15M"}
          </span>
          <CountdownTimer closesAt={market.closesAt} className="text-base" />
        </div>
      )}

      {/* Center: Stats */}
      {!minimal && (
        <div className="hidden lg:flex items-center gap-6 shrink-0">
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">24h Vol</span>
            <span className="text-sm text-foreground font-bold font-mono">{formatUsd(market.volume24h)}</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">Total Vol</span>
            <span className="text-sm text-foreground font-bold font-mono">{formatUsd(market.volumeTotal)}</span>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex flex-col items-center gap-0.5 cursor-help">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">O.I.</span>
                <span className="text-sm text-foreground font-bold font-mono">{formatUsd(market.openInterest)}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs max-w-50">
              <p className="font-bold">Open Interest</p>
              <p className="text-muted-foreground">Total value of outstanding contracts that have not been settled</p>
            </TooltipContent>
          </Tooltip>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">Liquidity</span>
            <span className="text-sm text-foreground font-bold font-mono">{formatUsd(market.liquidity)}</span>
          </div>
        </div>
      )}

      {/* Right: Actions */}
      <div className={cn("flex items-center gap-2 shrink-0", minimal && "ml-auto")}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className="flex items-center gap-1.5 px-2 h-7 rounded-md border border-border/60 bg-background/40"
              aria-label={`WebSocket ${wsLabel}`}
            >
              <span className="relative flex h-1.5 w-1.5">
                {wsStatus === "connected" && (
                  <span className="absolute inline-flex h-full w-full rounded-full bg-success/60 animate-ping" />
                )}
                <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", wsDotClass)} />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[1px] text-muted-foreground">
                {wsLabel}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Real-time data feed status
          </TooltipContent>
        </Tooltip>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
          onClick={onShareClick}
        >
          <Share2 className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={cn("h-9 w-9", isStarred ? "text-primary" : "text-muted-foreground")}
          onClick={onStarClick}
        >
          <Star className={cn("h-5 w-5", isStarred && "fill-current")} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
          onClick={onAlertClick}
        >
          <Bell className="h-5 w-5" />
        </Button>
      </div>
    </div>
  )
}
