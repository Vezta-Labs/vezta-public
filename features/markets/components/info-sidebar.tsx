"use client"

import { TrendingUp, TrendingDown, Activity, BarChart3, Calendar, Tag } from "lucide-react"
import type { Market } from "@/lib/types"
import { formatPrice, formatUsd, formatPercent, cn } from "@/lib/utils"
import { SourceBadge } from "./source-badge"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { AnimatedNumber } from "@/components/ui/animated-number"

function InfoRow({ label, value, numericValue, className }: { label: string; value: string; numericValue?: number; className?: string }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {numericValue !== undefined ? (
        <AnimatedNumber
          value={numericValue}
          format={{ style: "currency", currency: "USD", notation: "compact" }}
          className={cn("text-[13px] font-bold font-mono text-foreground", className)}
        />
      ) : (
        <span className={cn("text-[13px] font-bold font-mono text-foreground", className)}>{value}</span>
      )}
    </div>
  )
}

export function InfoSidebar({ market }: { market: Market }) {
  const trendUp = market.change24h >= 0
  const mockPerf = {
    "5m": market.change24h * 0.07,
    "1h": market.change24h * 0.15,
    "6h": market.change24h * 0.6,
    "24h": market.change24h,
  }

  return (
    <ScrollArea className="h-full w-full min-w-0 bg-background border-r border-border">
      <div className="p-4 lg:p-5 space-y-2.5 w-full min-w-0">
        {/* Price section */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-6">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">YES</span>
              <AnimatedNumber
                value={market.yesPrice}
                format={{ style: "currency", currency: "USD", minimumFractionDigits: 1 }}
                className="text-3xl font-bold font-mono text-success leading-none"
                trend={1}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">NO</span>
              <AnimatedNumber
                value={market.noPrice}
                format={{ style: "currency", currency: "USD", minimumFractionDigits: 1 }}
                className="text-3xl font-bold font-mono text-destructive leading-none"
                trend={-1}
              />
            </div>
          </div>
          <div className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-md w-fit",
            trendUp ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {trendUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            <AnimatedNumber
              value={market.change24h}
              format={{ style: "percent", minimumFractionDigits: 2 }}
              className="text-sm font-bold font-mono"
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.5px] opacity-70">24h</span>
          </div>
        </div>

        {/* <div className="h-[1px] bg-border" /> */}

        {/* Performance */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">
            Performance
          </span>
          <div className="grid grid-cols-4 gap-0 border-t border-border/50">
            {Object.entries(mockPerf).map(([period, val]) => (
              <div key={period} className="flex flex-col gap-0.5 py-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">{period}</span>
                <span
                  className={cn(
                    "text-[12px] font-bold font-mono",
                    val >= 0 ? "text-success" : "text-destructive"
                  )}
                >
                  {formatPercent(val)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="h-[1px] bg-border" />

        {/* Market metrics */}
        <div className="space-y-0">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px] block mb-0.5">
            Market Metrics
          </span>
          <InfoRow label="Volume 24h" value={formatUsd(market.volume24h)} numericValue={market.volume24h} />
          <InfoRow label="Total Volume" value={formatUsd(market.volumeTotal)} numericValue={market.volumeTotal} />
          <InfoRow label="Liquidity" value={formatUsd(market.liquidity)} numericValue={market.liquidity} />
          <InfoRow label="Open Interest" value={formatUsd(market.openInterest)} numericValue={market.openInterest} />
        </div>

        <div className="h-[1px] bg-border" />

        {/* Activity summary */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">
            Activity
          </span>
          <div className="space-y-1">
            <div className="flex items-center gap-2 p-1.5 rounded-md bg-secondary/30">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-[13px] text-foreground font-bold font-mono">{(market.tradesToday ?? 0).toLocaleString()} trades today</span>
            </div>
            <div className="flex items-center gap-2 p-1.5 rounded-md bg-secondary/30">
              <Activity className="h-4 w-4 text-primary" />
              <span className="text-[13px] text-foreground font-bold font-mono">{(market.uniqueTraders ?? 0).toLocaleString()} unique traders</span>
            </div>
          </div>
        </div>

        <div className="h-[1px] bg-border" />

        {/* Market info */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-[1px]">
            Market Info
          </span>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Category</span>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary-tint-20 text-primary border border-primary-tint-40">
                <Tag className="h-3 w-3" />
                <span className="text-[10px] font-bold uppercase tracking-[0.5px]">{market.category}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Source</span>
              <SourceBadge source={market.source} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Created</span>
              <span className="text-[12px] font-bold font-mono text-foreground">
                {new Date(market.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Closes</span>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-[12px] font-bold font-mono text-foreground">
                  {new Date(market.closesAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  )
}
