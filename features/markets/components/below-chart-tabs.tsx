"use client"

import { useState } from "react"
import { Activity, Users, MessageCircle, Newspaper, Link2, Crosshair, TrendingUp, ClipboardList, History } from "lucide-react"
import type { Market, OrderBook } from "@/lib/types"
import { ActivityTab } from "./below-chart/activity-tab"
import { PositionsTab } from "./below-chart/positions-tab"
import { HoldersTab } from "./below-chart/holders-tab"
import { CommentsTab } from "./below-chart/comments-tab"
import { NewsTab } from "./below-chart/news-tab"
import { RelatedTab } from "./below-chart/related-tab"
import { TopTradersTab } from "./below-chart/top-traders-tab"
import { OpenOrdersTab } from "./below-chart/open-orders-tab"
import { OrderHistoryTab } from "./below-chart/order-history-tab"
import { cn } from "@/lib/utils"

const TABS = [
  { key: "activity", label: "Activity", icon: Activity },
  { key: "positions", label: "Positions", icon: Crosshair },
  { key: "openOrders", label: "Open Orders", icon: ClipboardList },
  { key: "orderHistory", label: "Order History", icon: History },
  { key: "topTraders", label: "Top Traders", icon: TrendingUp },
  { key: "holders", label: "Holders", icon: Users },
  { key: "comments", label: "Comments", icon: MessageCircle },
  { key: "news", label: "News", icon: Newspaper },
  { key: "related", label: "Related Markets", icon: Link2 },
] as const

type TabKey = (typeof TABS)[number]["key"]

export function BelowChartTabs({
  market,
  orderBook,
  relatedMarkets = [],
}: {
  market: Market
  orderBook: OrderBook
  relatedMarkets?: any[]
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("activity")
  const isShortDuration = market.durationType === "SHORT_5M" || market.durationType === "SHORT_15M"

  return (
    <div className="flex flex-col h-full min-w-0">
      {/* Tab bar */}
      <div className="flex items-center gap-1 border-b border-border px-5 shrink-0 overflow-x-auto [&::-webkit-scrollbar]:hidden h-12">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-2 px-4 h-full text-[13px] transition-colors relative whitespace-nowrap tracking-[0.3px]",
                isActive
                  ? "text-foreground font-bold border-b-[3px] border-primary bg-primary/[0.04]"
                  : "text-muted-foreground font-medium hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-[14px] w-[14px]",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto">
        {activeTab === "activity" && (
          <ActivityTab marketId={market.id} marketSource={market.source} isShortDuration={isShortDuration} />
        )}
        {activeTab === "positions" && (
          <PositionsTab marketId={market.id} isShortDuration={isShortDuration} />
        )}
        {activeTab === "openOrders" && (
          <OpenOrdersTab marketId={market.id} isShortDuration={isShortDuration} />
        )}
        {activeTab === "orderHistory" && (
          <OrderHistoryTab marketId={market.id} isShortDuration={isShortDuration} />
        )}
        {activeTab === "topTraders" && (
          <TopTradersTab marketId={market.id} />
        )}
        {activeTab === "holders" && <HoldersTab marketId={market.id} isShortDuration={isShortDuration} />}
        {activeTab === "comments" && <CommentsTab marketId={market.id} />}
        {activeTab === "news" && <NewsTab marketId={market.id} />}
        {activeTab === "related" && <RelatedTab relatedMarkets={relatedMarkets} />}
      </div>
    </div>
  )
}
