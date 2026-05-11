"use client"

import { cn } from "@/lib/utils"
import { Briefcase, History, CheckCircle2, Star, Link2 } from "lucide-react"

const TABS = [
  { id: "Active", label: "Active Positions", icon: Briefcase },
  { id: "Connections", label: "Connections", icon: Link2 },
  { id: "Order History", label: "Order History", icon: History },
  { id: "Resolved", label: "Resolved", icon: CheckCircle2 },
  { id: "Watchlist", label: "Watchlist", icon: Star },
] as const

export type PortfolioTab = (typeof TABS)[number]["id"]

interface PortfolioTabsProps {
  activeTab: PortfolioTab
  onTabChange: (tab: PortfolioTab) => void
  activePositionsCount?: number
}

export function PortfolioTabs({ activeTab, onTabChange, activePositionsCount }: PortfolioTabsProps) {
  return (
    <div className="flex border-b border-border px-4 md:px-6 gap-2 bg-background/50 backdrop-blur-sm sticky top-0 z-10 h-14 items-center overflow-x-auto no-scrollbar">
      {TABS.map((tab) => {
        const Icon = tab.icon
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex items-center gap-2 md:gap-2.5 px-3 md:px-4 h-full text-xs md:text-[13px] transition-all relative whitespace-nowrap tracking-[0.3px] shrink-0",
              isActive
                ? "text-foreground font-bold border-b-2 border-primary bg-primary/[0.04]"
                : "text-muted-foreground font-medium hover:text-foreground hover:bg-secondary/30"
            )}
          >
            <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
            {tab.label}
            {tab.id === 'Active' && activePositionsCount != null && activePositionsCount > 0 && (
              <div className="px-1.5 py-0.5 rounded-full bg-primary-tint-20 text-primary text-[10px] font-bold font-mono ml-0.5">
                {activePositionsCount}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
