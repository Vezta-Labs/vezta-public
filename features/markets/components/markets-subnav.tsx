"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  { label: "All Markets", href: "/terminal" },
  { label: "New Markets", href: "/terminal/new" },
  { label: "Sports", href: "/terminal/sports" },
  { label: "Calendar", href: "/terminal/calendar" },
]

export function MarketsSubnav() {
  const pathname = usePathname()

  return (
    <div className="flex items-center gap-8 px-3 sm:px-4 h-12 border-b border-border bg-background">
      {NAV_ITEMS.map((item) => {
        // We consider it active if the pathname exactly matches, or if we want to handle sub-routes.
        // For simplicity, exact match for now, except maybe /markets/new which doesn't exist yet.
        const isActive = pathname === item.href

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "text-[15px] font-medium transition-colors relative h-full flex items-center",
              isActive ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
            {isActive && (
              <div className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-primary" />
            )}
          </Link>
        )
      })}
    </div>
  )
}
