"use client"

import { Star, TrendingUp, TrendingDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn, formatUsd, formatPercent, formatPrice } from "@/lib/utils"
import type { WatchlistItem } from "@/lib/types/portfolio"

interface WatchlistCardProps {
  item: WatchlistItem
}

export function WatchlistCard({ item }: WatchlistCardProps) {
  const market = item.market
  const positive = market.change24h >= 0

  return (
    <div className="bg-card border border-border rounded-md p-4 hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {market.imageUrl ? (
            <img
              src={market.imageUrl}
              alt=""
              className="w-8 h-8 rounded-sm object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-sm bg-secondary shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{market.title}</div>
            <Badge variant="outline" className="text-[10px] mt-0.5 border-border text-muted-foreground capitalize">
              {market.source}
            </Badge>
          </div>
        </div>
        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500 shrink-0 ml-2" />
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-3">
          <div>
            <div className="text-[10px] text-muted-foreground mb-0.5">YES</div>
            <div className="text-sm font-mono font-semibold text-success">
              {formatPrice(market.yesPrice)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground mb-0.5">NO</div>
            <div className="text-sm font-mono font-semibold text-destructive">
              {formatPrice(market.noPrice)}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className={cn("flex items-center gap-1 text-sm font-mono", positive ? "text-success" : "text-destructive")}>
            {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {formatPercent(market.change24h)}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          Vol: <span className="font-mono">{formatUsd(market.volume24h)}</span>
        </div>
        <MiniSparkline data={market.sparklineData} positive={positive} />
      </div>
    </div>
  )
}

function MiniSparkline({ data, positive }: { data: number[]; positive: boolean }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const h = 24
  const w = 60

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w
      const y = h - ((v - min) / range) * h
      return `${x},${y}`
    })
    .join(" ")

  return (
    <svg width={w} height={h} className="shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke={positive ? "#22C55E" : "#EF4444"}
        strokeWidth="1.5"
      />
    </svg>
  )
}
