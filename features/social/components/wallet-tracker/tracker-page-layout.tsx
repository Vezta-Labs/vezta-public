"use client"

import { cn } from "@/lib/utils"
import { Wallet, Activity } from "lucide-react"

type TrackerView = "tracked-wallets" | "activity-tracker"

interface TrackerPageLayoutProps {
  activeView: TrackerView
  onViewChange: (view: TrackerView) => void
  children: React.ReactNode
}

export function TrackerPageLayout({
  activeView,
  onViewChange,
  children,
}: TrackerPageLayoutProps) {
  return (
    <div className="w-full min-w-0 flex flex-col h-full overflow-hidden bg-background">
      {/* Breadcrumb navigation */}
      <div className="flex items-center gap-1.5 px-4 sm:px-6 py-3 border-b border-border shrink-0">
        <button
          onClick={() => onViewChange("tracked-wallets")}
          className={cn(
            "flex items-center gap-1.5 text-sm transition-colors",
            activeView === "tracked-wallets"
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Wallet className="h-4 w-4" />
          Tracked Wallets
        </button>
        <span className="text-muted-foreground text-sm">/</span>
        <button
          onClick={() => onViewChange("activity-tracker")}
          className={cn(
            "flex items-center gap-1.5 text-sm transition-colors",
            activeView === "activity-tracker"
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Activity className="h-4 w-4" />
          Activity Tracker
        </button>
      </div>

      {/* View content */}
      <div className="flex-1 overflow-hidden">{children}</div>
    </div>
  )
}

export type { TrackerView }
