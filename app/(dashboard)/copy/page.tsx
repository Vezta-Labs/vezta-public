"use client"

import { useState } from "react"
import { MonitorFeedPanel } from "@/features/monitor/components/monitor-feed-panel"
import { CopyTradeTable } from "@/features/social/components/copy-trade-table"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { useIsDesktop } from "@/hooks/use-media-query"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { MessageSquare } from "lucide-react"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import type { LeaderboardTraderDto } from "@/lib/api/gen/models/LeaderboardTraderDto"

export default function CopyTradePage() {
  const isDesktop = useIsDesktop()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [traderProfileOpen, setTraderProfileOpen] = useState(false)
  const [selectedTraderAddress, setSelectedTraderAddress] = useState<string | undefined>()

  const handleTraderClick = (trader: LeaderboardTraderDto) => {
    setSelectedTraderAddress(trader.address)
    setTraderProfileOpen(true)
  }

  if (!isDesktop) {
    return (
      <div className="h-full w-full min-w-0 overflow-hidden flex flex-col">
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border shrink-0">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-card text-sm font-medium text-foreground hover:bg-secondary transition-colors">
                <MessageSquare className="h-4 w-4" />
                Social Feed
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[320px] p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Social Feed</SheetTitle>
              </SheetHeader>
              <MonitorFeedPanel />
            </SheetContent>
          </Sheet>
        </div>
        <div className="flex-1 overflow-hidden">
          <CopyTradeTable onTraderClick={handleTraderClick} />
        </div>
        <TraderProfileModal
          open={traderProfileOpen}
          onOpenChange={setTraderProfileOpen}
          address={selectedTraderAddress}
        />
      </div>
    )
  }

  return (
    <div className="h-full w-full min-w-0 overflow-hidden">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="26%" minSize="20%" maxSize="40%" className="overflow-hidden">
          <MonitorFeedPanel />
        </ResizablePanel>
        <ResizableHandle withHandle className="hover:after:bg-primary/50 transition-colors" />
        <ResizablePanel defaultSize="74%" minSize="60%" className="overflow-hidden">
          <CopyTradeTable onTraderClick={handleTraderClick} />
        </ResizablePanel>
      </ResizablePanelGroup>
      <TraderProfileModal
        open={traderProfileOpen}
        onOpenChange={setTraderProfileOpen}
        address={selectedTraderAddress}
      />
    </div>
  )
}
