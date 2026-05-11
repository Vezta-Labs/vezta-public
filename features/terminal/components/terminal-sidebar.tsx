"use client"

import { useState, useEffect } from "react"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import {
  restrictToVerticalAxis,
  restrictToParentElement,
} from "@dnd-kit/modifiers"
import { Star, Eye } from "lucide-react"
import { SidebarPanelWrapper } from "./sidebar-panel-wrapper"
import { SidebarWatchlist } from "./sidebar-watchlist"
import { SidebarTracker } from "./sidebar-tracker"
import {
  useTerminalSidebarStore,
  type SidebarPanelId,
} from "../store/use-terminal-sidebar-store"
import { useGetWatchlist } from "@/lib/api/gen/hooks/portfolioController"
import { useSidebarWallets } from "@/hooks/use-sidebar-wallets"
import { useAuth } from "@/providers/auth-provider"
import { cn } from "@/lib/utils"

const panelConfig: Record<
  SidebarPanelId,
  { title: string; icon: typeof Star }
> = {
  watchlist: {
    title: "Watchlist",
    icon: Star,
  },
  tracker: {
    title: "Wallet Tracker",
    icon: Eye,
  },
}

const panelComponents: Record<SidebarPanelId, () => React.ReactNode> = {
  watchlist: () => <SidebarWatchlist />,
  tracker: () => <SidebarTracker />,
}

export function TerminalSidebar() {
  const {
    panelOrder,
    panels,
    togglePanelCollapsed,
    closePanel,
    openPanel,
    setPanelOrder,
  } = useTerminalSidebarStore()

  // Fetch counts for badge display — gated on auth + beta access. Without
  // this gate the queries fire unconditionally on every dashboard load,
  // adding wasted round-trips for unauthenticated visitors.
  const { isAuthenticated, hasBetaAccess } = useAuth()
  const userQueriesEnabled = isAuthenticated && hasBetaAccess
  const { data: watchlistData } = useGetWatchlist({ query: { enabled: userQueriesEnabled } })
  const { totalCount: trackerCount } = useSidebarWallets(userQueriesEnabled)

  const watchlistCount = watchlistData?.markets?.length ?? 0

  const badgeCounts: Record<SidebarPanelId, number> = {
    watchlist: watchlistCount,
    tracker: trackerCount,
  }

  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor)
  )

  const visiblePanels = panelOrder.filter((id) => panels[id].visible)
  const hiddenPanels = panelOrder.filter((id) => !panels[id].visible)

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = panelOrder.indexOf(active.id as SidebarPanelId)
    const newIndex = panelOrder.indexOf(over.id as SidebarPanelId)
    setPanelOrder(arrayMove(panelOrder, oldIndex, newIndex))
  }

  // If no panels visible, show restore controls
  if (visiblePanels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 gap-2">
        {hiddenPanels.map((id) => {
          const config = panelConfig[id]
          const Icon = config.icon
          return (
            <button
              key={id}
              onClick={() => openPanel(id)}
              className="flex items-center gap-2 px-3 py-1.5 rounded bg-secondary text-[11px] text-muted-foreground hover:text-foreground transition-colors w-full"
            >
              <Icon className="h-3.5 w-3.5" />
              Show {config.title}
            </button>
          )
        })}
      </div>
    )
  }

  if (!mounted) {
    return <div className="flex flex-col h-full overflow-hidden" />
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      >
        <SortableContext
          items={visiblePanels}
          strategy={verticalListSortingStrategy}
        >
          {visiblePanels.map((id) => {
            const config = panelConfig[id]
            return (
              <SidebarPanelWrapper
                key={id}
                id={id}
                title={config.title}
                badge={badgeCounts[id]}
                collapsed={panels[id].collapsed}
                onToggleCollapse={() => togglePanelCollapsed(id)}
                onClose={() => closePanel(id)}
              >
                {panelComponents[id]()}
              </SidebarPanelWrapper>
            )
          })}
        </SortableContext>
      </DndContext>

      {/* Hidden Panel Restore */}
      {hiddenPanels.length > 0 && (
        <div className="shrink-0 border-t border-border px-2 py-1.5 bg-[#080808]">
          {hiddenPanels.map((id) => {
            const config = panelConfig[id]
            const Icon = config.icon
            return (
              <button
                key={id}
                onClick={() => openPanel(id)}
                className="flex items-center gap-1.5 w-full px-2 py-1 rounded text-[10px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <Icon className="h-3 w-3" />
                Show {config.title}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
