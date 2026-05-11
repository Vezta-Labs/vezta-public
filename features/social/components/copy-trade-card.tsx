"use client"

import { Pause, Play, Settings, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn, shortenAddress, formatPercent } from "@/lib/utils"
import type { CopyTradeConfig } from "../data/copy-trade-data"
import { toast } from "@/lib/toast"

interface CopyTradeCardProps {
  config: CopyTradeConfig
  onConfigure: (id: string) => void
}

export function CopyTradeCard({ config, onConfigure }: CopyTradeCardProps) {
  const pnlPositive = config.pnl >= 0

  return (
    <div className="bg-card border border-border rounded-md p-4 hover:border-primary/20 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <img
            src={config.traderAvatar}
            alt={config.traderName}
            className="w-9 h-9 rounded-full object-cover"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold">{config.traderName}</span>
              {config.targetChain && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-[0.5px] border",
                    config.targetChain === "polygon"
                      ? "bg-[#8247E5]/10 text-[#8247E5] border-[#8247E5]/30"
                      : "bg-[#14F195]/10 text-[#14F195] border-[#14F195]/30",
                  )}
                >
                  {config.targetChain === "polygon" ? "Polygon" : "Solana"}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              {shortenAddress(config.traderAddress)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              config.status === "active" ? "bg-success" : "bg-yellow-500"
            )}
          />
          <span className={cn("text-xs capitalize", config.status === "active" ? "text-success" : "text-yellow-500")}>
            {config.status}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <div className="text-[10px] text-muted-foreground mb-0.5">PnL</div>
          <div className={cn("text-sm font-mono font-semibold", pnlPositive ? "text-success" : "text-destructive")}>
            {pnlPositive ? "+" : ""}${Math.abs(config.pnl).toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-muted-foreground mb-0.5">Win Rate</div>
          <div className="text-sm font-mono font-semibold">{config.winRate}%</div>
        </div>
        <div>
          <div className="text-[10px] text-muted-foreground mb-0.5">Trades</div>
          <div className="text-sm font-mono font-semibold">{config.tradesCopied}</div>
        </div>
      </div>

      {/* Allocation bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted-foreground">Allocation</span>
          <span className="font-mono">{config.allocation}%</span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full" style={{ width: `${config.allocation}%` }} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 h-8 text-xs border-border"
          onClick={() => toast.info(config.status === "active" ? `Paused copying ${config.traderName}` : `Resumed copying ${config.traderName}`)}
        >
          {config.status === "active" ? (
            <>
              <Pause className="h-3 w-3 mr-1" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3 w-3 mr-1" />
              Resume
            </>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-8 w-8 p-0 border-border"
          onClick={() => onConfigure(config.id)}
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-8 w-8 p-0 border-border text-destructive hover:text-destructive"
          onClick={() => toast.warning(`Stopped copying ${config.traderName}`)}
        >
          <Square className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
