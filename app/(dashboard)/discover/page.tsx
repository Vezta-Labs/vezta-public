"use client"

import { useState } from "react"
import { MonitorFeedPanel } from "@/features/monitor/components/monitor-feed-panel"
import { MoversPanel } from "@/features/social/components/movers-panel"
import { MarketsSidePanel } from "@/features/social/components/markets-side-panel"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { useIsDesktop } from "@/hooks/use-media-query"
import { cn } from "@/lib/utils"

const MOBILE_TABS = ["Movers", "Feed", "Discover"] as const
type MobileTab = (typeof MOBILE_TABS)[number]

export default function MarketPage() {
  const isDesktop = useIsDesktop()
  const [mobileTab, setMobileTab] = useState<MobileTab>("Movers")

  if (!isDesktop) {
    return (
      <div className="w-full h-full flex flex-col overflow-hidden">
        <div className="flex border-b border-border shrink-0">
          {MOBILE_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setMobileTab(tab)}
              className={cn(
                "flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative",
                mobileTab === tab
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
              {mobileTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-hidden">
          {mobileTab === "Feed" && <MonitorFeedPanel />}
          {mobileTab === "Movers" && <MoversPanel />}
          {mobileTab === "Discover" && <MarketsSidePanel />}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full overflow-hidden">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="20%" minSize="15%" maxSize="35%" className="overflow-hidden">
          <MonitorFeedPanel />
        </ResizablePanel>
        <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />
        <ResizablePanel defaultSize="55%" minSize="30%" className="overflow-hidden">
          <MoversPanel />
        </ResizablePanel>
        <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />
        <ResizablePanel defaultSize="25%" minSize="15%" maxSize="35%" className="overflow-hidden">
          <MarketsSidePanel />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
