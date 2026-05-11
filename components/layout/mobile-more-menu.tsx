"use client"

import Link from "next/link"
import {
  Copy,
  Crosshair,
  Trophy,
  Gift,
  Brain,
  BarChart3,
  HelpCircle,
  Settings,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

const MORE_ITEMS = [
  { label: "Copy Trading", href: "/copy", icon: Copy },
  { label: "Trackers", href: "/trackers", icon: Crosshair },
  { label: "AI Signals", href: "/ai-signals", icon: Brain },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Rewards", href: "/rewards", icon: Gift },
  { label: "Top Traders", href: "/top-traders", icon: Trophy },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Docs", href: "https://docs.vezta.io", icon: HelpCircle },
] as const

export function MobileMoreMenu({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-xl pb-[env(safe-area-inset-bottom)]">
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base font-bold">More</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-4 gap-4 py-4">
          {MORE_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => onOpenChange(false)}
              className="flex flex-col items-center gap-2 py-3 rounded-lg hover:bg-secondary transition-colors"
            >
              <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                <item.icon className="h-5 w-5 text-muted-foreground" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
