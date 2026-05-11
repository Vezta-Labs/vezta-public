"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"
import type { MarketSource } from "@/lib/types"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const sourceConfig: Record<
  MarketSource,
  { label: string; icon: string; width: number; height: number }
> = {
  polymarket: {
    label: "Polymarket",
    icon: "/polymarket/logos/icon-blue.svg",
    width: 14,
    height: 14,
  },
  kalshi: {
    label: "Kalshi",
    icon: "/kalshi/Kalshi_idXAaM9M7o_4.svg",
    width: 40,
    height: 11,
  },
  dflow: {
    label: "Kalshi",
    icon: "/kalshi/Kalshi_idXAaM9M7o_4.svg",
    width: 40,
    height: 11,
  },
}

export function SourceBadge({
  source,
  className,
}: {
  source: MarketSource
  className?: string
}) {
  const config = sourceConfig[source]
  if (!config) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn(
            "inline-flex items-center justify-center px-1.5 py-1 shrink-0",
            className
          )}
        >
          <Image
            src={config.icon}
            alt={config.label}
            width={config.width}
            height={config.height}
            className="opacity-60 rounded-sm"
          />
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs">
        {config.label}
      </TooltipContent>
    </Tooltip>
  )
}
