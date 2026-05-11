"use client"

import { ServerOff, RefreshCw, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ErrorNetwork({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-5 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto p-6">
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-warning/20">
        <ServerOff className="h-3.5 w-3.5 text-warning" />
        <span className="text-[11px] font-bold text-warning tracking-[1px] uppercase">
          Network Error
        </span>
      </div>
      
      <ServerOff className="h-12 w-12 text-[#8C8C8C]" />
      
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-xl font-bold text-foreground">Market Data Unavailable</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[360px]">
          Failed to fetch market data from Polymarket API. The service may be experiencing downtime. Data will refresh automatically when available.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 w-full p-4 rounded-lg bg-[#0A0A0A] border border-[#262626]">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Polymarket API</span>
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-destructive" />
            <span className="text-[10px] font-bold text-destructive uppercase">Offline</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Kalshi API</span>
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[10px] font-bold text-success uppercase">Online</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Solana RPC</span>
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[10px] font-bold text-success uppercase">Online</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 w-full">
        <Button 
          className="flex-1 bg-primary text-primary-foreground font-bold py-5 rounded-sm gap-2"
          onClick={onRetry}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </Button>
        <Button 
          variant="outline"
          className="flex-1 border-border text-muted-foreground font-bold py-5 rounded-sm"
        >
          Status Page
        </Button>
      </div>

      <div className="flex items-center gap-1.5">
        <Timer className="h-3 w-3 text-[#666666]" />
        <span className="text-[11px] font-mono text-[#666666]">
          Auto-retry in 28s
        </span>
      </div>
    </div>
  )
}
