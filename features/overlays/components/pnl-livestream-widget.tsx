"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

interface PnlLivestreamWidgetProps {
  className?: string
  pnl?: number
  roi?: number
  period?: string
}

export function PnlLivestreamWidget({
  className,
  pnl = 1247.5,
  roi = 12.4,
  period = "7D",
}: PnlLivestreamWidgetProps) {
  const isPositive = pnl >= 0

  return (
    <div
      className={cn(
        "w-[320px] bg-card/95 backdrop-blur border border-border rounded-lg p-4 shadow-xl",
        className
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <Image
          src="/logo/1.png"
          alt="Vezta"
          width={64}
          height={22}
          className="h-4 w-auto opacity-90"
        />
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
          {period} PnL
        </span>
      </div>
      <div className="text-center">
        <p
          className={cn(
            "text-2xl font-bold font-mono",
            isPositive ? "text-success" : "text-destructive"
          )}
        >
          {isPositive ? "+" : ""}${Math.abs(pnl).toLocaleString("en-US", { minimumFractionDigits: 2 })}
        </p>
        <p
          className={cn(
            "text-xs font-mono mt-0.5",
            isPositive ? "text-success" : "text-destructive"
          )}
        >
          {isPositive ? "+" : ""}{roi}% ROI
        </p>
      </div>
      <div className="mt-2 pt-2 border-t border-border flex justify-center">
        <span className="text-[10px] text-muted-foreground">vezta.io</span>
      </div>
    </div>
  )
}
