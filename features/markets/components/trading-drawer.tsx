"use client"

import { TradingPanel } from "./trading-panel"
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
} from "@/components/ui/drawer"
import type { Market } from "@/lib/types"

export function TradingDrawer({
  open,
  onOpenChange,
  market,
  onTradeSubmit,
  defaultSide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  market: Market
  onTradeSubmit?: () => void
  defaultSide?: "yes" | "no"
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerTitle className="sr-only">Trade {market.title}</DrawerTitle>
        <div className="overflow-y-auto px-1 pb-[env(safe-area-inset-bottom)]">
          <TradingPanel
            market={market}
            onTradeSubmit={onTradeSubmit}
            defaultSide={defaultSide}
          />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
