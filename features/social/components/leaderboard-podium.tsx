"use client"

import { useState } from "react"
import { cn, formatUsd, shortenAddress } from "@/lib/utils"
import type { LeaderboardTrader } from "@/lib/types/leaderboard"

interface LeaderboardPodiumProps {
  top3: LeaderboardTrader[]
  onTraderClick?: (trader: LeaderboardTrader) => void
}

function TraderAvatar({ src, alt, size = "md" }: { src: string; alt: string; size?: "md" | "sm" }) {
  const [errored, setErrored] = useState(false)
  const sizeClass = size === "md" ? "w-12 h-12 text-base" : "w-10 h-10 text-sm"

  if (errored || !src) {
    return (
      <div className={cn(sizeClass, "rounded-full border border-border bg-secondary flex items-center justify-center font-semibold text-muted-foreground")}>
        {alt?.charAt(0)?.toUpperCase() || "?"}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn(sizeClass, "rounded-full object-cover border border-border")}
      onError={() => setErrored(true)}
    />
  )
}

function truncateDisplayName(name: string): string {
  if (name.length > 20) return name.slice(0, 16) + "..."
  return name
}

export function LeaderboardPodium({ top3, onTraderClick }: LeaderboardPodiumProps) {
  if (top3.length < 3) return null

  const [first, second, third] = top3
  const won1 = Math.round(first.trades * first.winRate / 100)
  const lost1 = first.trades - won1
  const won2 = Math.round(second.trades * second.winRate / 100)
  const lost2 = second.trades - won2
  const won3 = Math.round(third.trades * third.winRate / 100)
  const lost3 = third.trades - won3

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* #1 Card - 560px, design TopCard */}
      <div
        className="w-full max-w-[560px] bg-card border-2 border-primary rounded-lg py-4 sm:py-5 px-4 sm:px-6 gap-3 sm:gap-4 flex flex-col cursor-pointer hover:bg-secondary/30 transition-colors"
        onClick={() => onTraderClick?.(first)}
      >
        <div className="flex justify-center">
          <div className="bg-primary text-primary-foreground rounded-xl px-2.5 py-0.5 text-sm font-bold">
            #1
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TraderAvatar src={first.avatarUrl} alt={first.displayName} size="md" />
            <div>
              <div className="font-semibold text-base">{truncateDisplayName(first.displayName)}</div>
              <div className="text-sm text-muted-foreground font-mono">
                {shortenAddress(first.address)}
              </div>
            </div>
          </div>
          <div className="text-right flex flex-col gap-0.5">
            <div className="text-xs text-muted-foreground uppercase tracking-wider">PNL</div>
            <div className={cn("text-lg font-mono font-bold", first.pnl >= 0 ? "text-success" : "text-destructive")}>
              {first.pnl >= 0 ? "+" : ""}${first.pnl.toLocaleString()}
            </div>
          </div>
        </div>
        <div className="flex justify-between">
          <div className="flex flex-col gap-0.5">
            <div className="text-base font-mono font-semibold">{won1}</div>
            <div className="text-xs text-muted-foreground">Trades Won</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="text-base font-mono font-semibold">{lost1}</div>
            <div className="text-xs text-muted-foreground">Trades Lost</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="text-base font-mono font-semibold">{formatUsd(first.volume)}</div>
            <div className="text-xs text-muted-foreground">Volume</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="text-base font-mono font-semibold">{first.trades.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Trades</div>
          </div>
        </div>
      </div>

      {/* #2 and #3 - side by side 440px each, design PodiumRow23 */}
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 justify-center w-full">
        <div
          className="w-full sm:w-[440px] bg-card border border-border rounded-lg py-4 px-4 sm:px-5 gap-3.5 flex flex-col cursor-pointer hover:bg-secondary/30 transition-colors"
          onClick={() => onTraderClick?.(second)}
        >
          <div className="flex justify-center">
            <div className="bg-secondary text-foreground rounded px-2.5 py-0.5 text-sm font-bold border border-border">
              #2
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TraderAvatar src={second.avatarUrl} alt={second.displayName} size="sm" />
              <div>
                <div className="font-semibold text-sm">{truncateDisplayName(second.displayName)}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {shortenAddress(second.address)}
                </div>
              </div>
            </div>
            <div className="text-right flex flex-col gap-0.5">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">PNL</div>
              <div className={cn("text-base font-mono font-bold", second.pnl >= 0 ? "text-success" : "text-destructive")}>
                {second.pnl >= 0 ? "+" : ""}${second.pnl.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="flex justify-between">
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{won2}</div>
              <div className="text-xs text-muted-foreground">Won</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{lost2}</div>
              <div className="text-xs text-muted-foreground">Lost</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{formatUsd(second.volume / 1000)}K</div>
              <div className="text-xs text-muted-foreground">Volume</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{second.trades.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Trades</div>
            </div>
          </div>
        </div>

        <div
          className="w-full sm:w-[440px] bg-card border border-border rounded-lg py-4 px-4 sm:px-5 gap-3.5 flex flex-col cursor-pointer hover:bg-secondary/30 transition-colors"
          onClick={() => onTraderClick?.(third)}
        >
          <div className="flex justify-center">
            <div className="bg-amber-600/90 text-white rounded px-2.5 py-0.5 text-sm font-bold">
              #3
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TraderAvatar src={third.avatarUrl} alt={third.displayName} size="sm" />
              <div>
                <div className="font-semibold text-sm">{truncateDisplayName(third.displayName)}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {shortenAddress(third.address)}
                </div>
              </div>
            </div>
            <div className="text-right flex flex-col gap-0.5">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">PNL</div>
              <div className={cn("text-base font-mono font-bold", third.pnl >= 0 ? "text-success" : "text-destructive")}>
                {third.pnl >= 0 ? "+" : ""}${third.pnl.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="flex justify-between">
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{won3}</div>
              <div className="text-xs text-muted-foreground">Won</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{lost3}</div>
              <div className="text-xs text-muted-foreground">Lost</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{formatUsd(third.volume / 1000)}K</div>
              <div className="text-xs text-muted-foreground">Volume</div>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="text-sm font-mono font-semibold">{third.trades.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Trades</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
