import { MarketHeaderSkeleton } from "@/components/states/market-header-skeleton"
import { ChartSkeleton } from "@/components/states/chart-skeleton"
import { OrderBookSkeleton } from "@/components/states/order-book-skeleton"
import { TradingPanelSkeleton } from "@/components/states/trading-panel-skeleton"
import { BelowChartSkeleton } from "@/components/states/below-chart-skeleton"

export default function Loading() {
  return (
    <div className="h-full w-full min-w-0 flex flex-col overflow-hidden">
      <MarketHeaderSkeleton />
      <div className="flex-1 flex gap-0 min-h-0 overflow-hidden">
        {/* Center: Chart + OrderBook (top) and BelowChartTabs (bottom) */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex h-[55%] min-h-0">
            <div className="flex-1 min-w-0">
              <ChartSkeleton />
            </div>
            <div className="w-[22%] min-w-[200px] shrink-0">
              <OrderBookSkeleton />
            </div>
          </div>
          <div className="border-t border-border h-[45%] min-h-0">
            <BelowChartSkeleton />
          </div>
        </div>
        {/* Right: TradingPanel */}
        <div className="w-[22%] min-w-[280px] shrink-0">
          <TradingPanelSkeleton />
        </div>
      </div>
    </div>
  )
}
