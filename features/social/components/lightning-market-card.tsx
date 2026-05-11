"use client"

import { TrendingUp, TrendingDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn, formatUsd, formatPercent, formatPrice } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { useTickDirection } from "@/hooks/use-tick-direction"
import { useSimulatedUpdates } from "@/hooks/use-simulated-updates"
import type { Market } from "@/lib/types/market"

interface LightningMarketCardProps {
  market: Market
  tradeSize: number
}

export function LightningMarketCard({ market, tradeSize }: LightningMarketCardProps) {
  const live = useSimulatedUpdates(
    { yesPrice: market.yesPrice, noPrice: market.noPrice, change24h: market.change24h },
    ['yesPrice', 'noPrice', 'change24h'],
    3000,
    2
  )
  const { direction } = useTickDirection(live.yesPrice)
  const positive = market.change24h >= 0

  const handleTrade = (side: "YES" | "NO") => {
    const price = side === "YES" ? market.yesPrice : market.noPrice
    toast.success(`Order placed: $${tradeSize} ${side} on ${market.title}`, {
      description: `Price: ${formatPrice(price)}`,
    })
  }

  return (
    <div
      className={cn(
        "bg-card border border-border rounded-md p-3 hover:border-primary/20 transition-all duration-300 flex items-center gap-4",
        direction === 'up' && "shadow-[0_0_12px_rgba(34,197,94,0.3)]",
        direction === 'down' && "shadow-[0_0_12px_rgba(239,68,68,0.3)]"
      )}
    >
      {/* Market info */}
      {market.imageUrl ? (
        <img
          src={market.imageUrl}
          alt=""
          className="w-8 h-8 rounded-sm object-cover shrink-0"
        />
      ) : (
        <div className="w-8 h-8 rounded-sm bg-secondary shrink-0" />
      )}

      <div className="flex-1 min-w-0">
        <div className="text-sm truncate">{market.title}</div>
        <div className="text-xs text-muted-foreground">
          Vol: <span className="font-mono">{formatUsd(market.volume24h)}</span>
        </div>
      </div>

      {/* Probability */}
      <div className="text-right shrink-0 w-[80px]">
        <AnimatedNumber
          value={market.yesPrice * 100}
          triggerValue={live.yesPrice * 100}
          format={{ maximumFractionDigits: 0 }}
          className="text-lg font-bold"
        />
        <span className="text-lg font-mono font-bold">%</span>
        <div className={cn("flex items-center justify-end gap-0.5 text-xs font-mono", positive ? "text-success" : "text-destructive")}>
          {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {formatPercent(market.change24h)}
        </div>
      </div>

      {/* Sparkline */}
      <MiniSparkline data={market.sparklineData} positive={positive} />

      {/* Trade buttons */}
      <div className="flex gap-1.5 shrink-0">
        <Button
          size="sm"
          className="h-8 px-3 text-xs font-mono bg-success/15 text-success border border-success/30 hover:bg-success/25"
          onClick={() => handleTrade("YES")}
        >
          YES {formatPrice(market.yesPrice)}
        </Button>
        <Button
          size="sm"
          className="h-8 px-3 text-xs font-mono bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive/25"
          onClick={() => handleTrade("NO")}
        >
          NO {formatPrice(market.noPrice)}
        </Button>
      </div>
    </div>
  )
}

function MiniSparkline({ data, positive }: { data: number[]; positive: boolean }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const h = 24
  const w = 48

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
