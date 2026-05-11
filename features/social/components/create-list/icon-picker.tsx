"use client"

import { useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import {
  Star,
  Heart,
  Trophy,
  Rocket,
  Users,
  DollarSign,
  TrendingUp,
  Zap,
  Target,
  Crown,
  Flame,
  Gem,
  Briefcase,
  Wallet,
  Sparkles,
} from "lucide-react"

const ICONS = [
  { id: "star", icon: Star, label: "Star" },
  { id: "heart", icon: Heart, label: "Heart" },
  { id: "trophy", icon: Trophy, label: "Trophy" },
  { id: "rocket", icon: Rocket, label: "Rocket" },
  { id: "users", icon: Users, label: "Users" },
  { id: "dollar", icon: DollarSign, label: "Dollar" },
  { id: "trending", icon: TrendingUp, label: "Trending" },
  { id: "zap", icon: Zap, label: "Zap" },
  { id: "target", icon: Target, label: "Target" },
  { id: "crown", icon: Crown, label: "Crown" },
  { id: "flame", icon: Flame, label: "Flame" },
  { id: "gem", icon: Gem, label: "Gem" },
  { id: "briefcase", icon: Briefcase, label: "Briefcase" },
  { id: "wallet", icon: Wallet, label: "Wallet" },
  { id: "sparkles", icon: Sparkles, label: "Sparkles" },
]

interface IconPickerProps {
  value: string
  onChange: (iconId: string) => void
  trigger?: React.ReactNode
}

export function IconPicker({ value, onChange, trigger }: IconPickerProps) {
  const [open, setOpen] = useState(false)

  const selectedIcon = ICONS.find((i) => i.id === value) ?? ICONS[0]
  const IconComponent = selectedIcon.icon

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-secondary hover:bg-secondary/80 transition-colors"
          >
            <IconComponent className="h-4 w-4 text-primary" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[240px] p-2" align="start">
        <div className="grid grid-cols-5 gap-1">
          {ICONS.map((item) => {
            const Icon = item.icon
            const isSelected = item.id === value
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChange(item.id)
                  setOpen(false)
                }}
                className={cn(
                  "h-9 w-9 rounded-md flex items-center justify-center transition-colors",
                  isSelected
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary",
                )}
                title={item.label}
              >
                <Icon className="h-4 w-4" />
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function getIconComponent(iconId: string) {
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    star: Star,
    heart: Heart,
    trophy: Trophy,
    rocket: Rocket,
    users: Users,
    dollar: DollarSign,
    trending: TrendingUp,
    zap: Zap,
    target: Target,
    crown: Crown,
    flame: Flame,
    gem: Gem,
    briefcase: Briefcase,
    wallet: Wallet,
    sparkles: Sparkles,
  }
  return iconMap[iconId] ?? Star
}

export function getListIconClassName(iconId: string, type?: "STATIC" | "DYNAMIC") {
  const iconColorMap: Record<string, string> = {
    star: "text-primary",
    heart: "text-primary",
    trophy: "text-warning",
    rocket: "text-info",
    users: "text-muted-foreground",
    dollar: "text-success",
    trending: "text-success",
    zap: "text-warning",
    target: "text-info",
    crown: "text-warning",
    flame: "text-destructive",
    gem: "text-info",
    briefcase: "text-muted-foreground",
    wallet: "text-muted-foreground",
    sparkles: "text-info",
  }

  if (type === "DYNAMIC") return "text-info"
  return iconColorMap[iconId] ?? "text-muted-foreground"
}
