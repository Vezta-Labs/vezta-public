"use client"

import {
  User,
  Wallet,
  Settings2,
  Bell,
  Monitor,
  Key,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type SettingsSection =
  | "profile"
  | "wallet"
  | "trading"
  | "notifications"
  | "display"
  | "api"

const sections: { id: SettingsSection; label: string; icon: LucideIcon }[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "wallet", label: "Wallet & Security", icon: Wallet },
  { id: "trading", label: "Trading Preferences", icon: Settings2 },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "display", label: "Display", icon: Monitor },
  { id: "api", label: "API Access", icon: Key },
]

export function SettingsSidebar({
  active,
  onChange,
}: {
  active: SettingsSection
  onChange: (section: SettingsSection) => void
}) {
  return (
    <div className="w-[260px] shrink-0 border-r border-border py-6 flex flex-col bg-card">
      <h2 className="px-6 text-lg font-bold">Settings</h2>
      <div className="mt-4 flex flex-col gap-[2px]">
        {sections.map((section) => {
          const Icon = section.icon
          const isActive = active === section.id
          return (
            <button
              key={section.id}
              onClick={() => onChange(section.id)}
              className={cn(
                "w-full flex items-center gap-3 px-6 py-2.5 text-sm transition-colors text-left border-l-[3px]",
                isActive
                  ? "bg-primary-tint-20 text-foreground border-primary font-medium"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:bg-secondary/50 font-medium"
              )}
            >
              <Icon className="h-5 w-5" />
              {section.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
