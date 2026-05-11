"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Calendar,
  Flame,
  Trophy,
  Target,
  BarChart3,
  LogIn,
  ArrowRightLeft,
  DollarSign,
  Search,
  Crown,
  MessageCircle,
  Check,
  Wallet,
  ShieldCheck,
  Rocket,
  Compass,
  Star,
  Bell,
  BellRing,
  Users,
  Radar,
  PieChart,
  CalendarRange,
  LayoutDashboard,
  Share2,
  Zap,
  Newspaper,
  SlidersHorizontal,
  Layers,
  MapPin,
  Eye,
  TrendingDown,
  CalendarCheck,
  BadgeCheck,
  Award,
  Diamond,
  Gem,
  HeartPulse,
  UserCircle,
  UserPlus,
  UsersRound,
  Network,
  Share,
  MessageSquare,
  MessagesSquare,
  Bookmark,
  CalendarDays,
  Landmark,
  Bitcoin,
  Tv,
  Atom,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { XIcon } from "@/components/icons/x-icon"
import type { Mission } from "@/lib/types"
import { useCompleteMission } from "@/lib/api/gen/hooks/rewardsController/useCompleteMission"
import { useQueryClient } from "@tanstack/react-query"

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  calendar: Calendar,
  flame: Flame,
  trophy: Trophy,
  target: Target,
  "bar-chart": BarChart3,
  twitter: XIcon,
  "log-in": LogIn,
  "arrow-right-left": ArrowRightLeft,
  "dollar-sign": DollarSign,
  search: Search,
  crown: Crown,
  "message-circle": MessageCircle,
  // Phase 1: Onboarding icons
  wallet: Wallet,
  "shield-check": ShieldCheck,
  rocket: Rocket,
  compass: Compass,
  star: Star,
  bell: Bell,
  "bell-ring": BellRing,
  users: Users,
  radar: Radar,
  "pie-chart": PieChart,
  "calendar-range": CalendarRange,
  "layout-dashboard": LayoutDashboard,
  "share-2": Share2,
  // Phase 2: Trading icons
  zap: Zap,
  newspaper: Newspaper,
  "sliders-horizontal": SlidersHorizontal,
  layers: Layers,
  "map-pin": MapPin,
  eye: Eye,
  "trending-down": TrendingDown,
  "calendar-check": CalendarCheck,
  badge: Award,
  "badge-check": BadgeCheck,
  award: Award,
  diamond: Diamond,
  gem: Gem,
  "heart-pulse": HeartPulse,
  // Phase 3: Social icons
  "user-circle": UserCircle,
  "user-plus": UserPlus,
  "users-round": UsersRound,
  network: Network,
  share: Share,
  "message-square": MessageSquare,
  "messages-square": MessagesSquare,
  bookmark: Bookmark,
  // Phase 4: Monthly + Category icons
  "calendar-days": CalendarDays,
  fire: Flame,
  landmark: Landmark,
  bitcoin: Bitcoin,
  tv: Tv,
  atom: Atom,
  link: Share2,
}

const typeConfig: Record<string, { label: string; color: string }> = {
  daily: { label: "Daily", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  weekly: { label: "Weekly", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  monthly: { label: "Monthly", color: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
  one_time: { label: "One-Time", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  challenge: { label: "Challenge", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  seasonal: { label: "Seasonal", color: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
}

interface MissionCardProps {
  mission: Mission
  onReport?: (mission: Mission) => void
}

export function MissionCard({ mission, onReport }: MissionCardProps) {
  const progressPct = Math.min((mission.progress / mission.target) * 100, 100)
  const Icon = iconMap[mission.icon] ?? Target
  const type = typeConfig[mission.type] ?? typeConfig.daily
  const queryClient = useQueryClient()
  const completeMissionMutation = useCompleteMission({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/rewards' }] })
      },
    },
  })

  return (
    <div className="flex items-center gap-4 p-4 bg-card border border-border rounded-sm">
      <div className={cn(
        "flex items-center justify-center h-10 w-10 rounded-sm shrink-0",
        mission.completed ? "bg-primary/10" : "bg-secondary"
      )}>
        <Icon className={cn(
          "h-5 w-5",
          mission.completed ? "text-primary" : "text-muted-foreground"
        )} />
      </div>

      <div className="flex-1 space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-sm font-medium truncate">{mission.title}</p>
            <Badge
              variant="outline"
              className={cn("text-[10px] px-1.5 py-0 border shrink-0", type.color)}
            >
              {type.label}
            </Badge>
          </div>
          <span className="text-xs font-mono text-primary shrink-0">
            +{mission.reward} pts
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{mission.description}</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {mission.progress >= mission.target ? "Done" : `${mission.progress}/${mission.target}`}
          </span>
          {mission.icon === "twitter" && !mission.completed && !mission.claimed && onReport && (
            <Button
              size="sm"
              variant="outline"
              className="h-6 px-2 text-[10px]"
              onClick={() => onReport(mission)}
            >
              Report
            </Button>
          )}
        </div>
      </div>

      {mission.completed && mission.claimed ? (
        <div className="flex items-center gap-1.5 shrink-0 text-primary">
          <Check className="h-4 w-4" />
          <span className="text-xs font-semibold">Done</span>
        </div>
      ) : mission.completed && !mission.claimed ? (
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-3 text-xs shrink-0"
          onClick={() => completeMissionMutation.mutate({ id: mission.id })}
          disabled={completeMissionMutation.isPending}
        >
          {completeMissionMutation.isPending ? "Claiming..." : "Claim"}
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground shrink-0">In Progress</span>
      )}
    </div>
  )
}
