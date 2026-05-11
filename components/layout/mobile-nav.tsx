"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { BarChart3, Monitor, Briefcase, Activity, MoreHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { MobileMoreMenu } from "./mobile-more-menu"

const MOBILE_TABS = [
  { label: "Terminal", href: "/terminal", icon: BarChart3 },
  { label: "Monitor", href: "/monitor", icon: Activity },
  { label: "Discover", href: "/discover", icon: Monitor },
  { label: "Portfolio", href: "/portfolio", icon: Briefcase },
] as const

export function MobileNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  // Check if current path matches "More" items (not in main tabs)
  const isMoreActive = !["/terminal", "/discover", "/portfolio", "/monitor"].some(
    (href) => pathname.startsWith(href)
  ) && pathname !== "/"

  return (
    <>
      <nav className="flex lg:hidden h-14 w-full bg-background border-t border-border items-center justify-around shrink-0 z-50 pb-[env(safe-area-inset-bottom)]">
        {MOBILE_TABS.map((tab) => {
          const isActive = pathname.startsWith(tab.href)
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[44px] transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <tab.icon className="h-5 w-5" />
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </Link>
          )
        })}
        <button
          onClick={() => setMoreOpen(true)}
          className={cn(
            "flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[44px] transition-colors",
            isMoreActive ? "text-primary" : "text-muted-foreground"
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-semibold">More</span>
        </button>
      </nav>
      <MobileMoreMenu open={moreOpen} onOpenChange={setMoreOpen} />
    </>
  )
}
