"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  ArrowRightLeft,
  Bell,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Settings,
  Users,
  Waves,
  ArrowDownToLine,
  ArrowUpFromLine,
  XCircle,
  Ban,
  Crosshair,
  Target,
  TrendingUp,
  Trophy,
  MinusCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  useGetNotifications,
  getNotificationsQueryKey,
} from "@/lib/api/gen/hooks/notificationsController"
import { useMarkAllNotificationsRead } from "@/lib/api/gen/hooks/notificationsController/useMarkAllNotificationsRead"
import { useMarkNotificationRead } from "@/lib/api/gen/hooks/notificationsController/useMarkNotificationRead"
import { useDismissNotification } from "@/lib/api/gen/hooks/notificationsController/useDismissNotification"
import { cn } from "@/lib/utils"
import { NotificationRow } from "@/components/notifications/notification-row"
import type { NotificationType } from "@/lib/types"
import type { LucideIcon } from "lucide-react"

const typeIcons: Record<NotificationType, { icon: LucideIcon; color: string }> = {
  trade: { icon: ArrowRightLeft, color: "text-blue-500" },
  order_filled: { icon: CheckCircle2, color: "text-success" },
  order_failed: { icon: XCircle, color: "text-destructive" },
  order_cancelled: { icon: Ban, color: "text-muted-foreground" },
  price_alert: { icon: AlertTriangle, color: "text-primary" },
  market_resolved: { icon: CheckCircle2, color: "text-success" },
  copy_trade: { icon: Copy, color: "text-blue-400" },
  counter_trade: { icon: ArrowRightLeft, color: "text-orange-400" },
  system: { icon: Settings, color: "text-muted-foreground" },
  referral: { icon: Users, color: "text-primary" },
  whale_alert: { icon: Waves, color: "text-yellow-500" },
  deposit: { icon: ArrowDownToLine, color: "text-success" },
  withdrawal: { icon: ArrowUpFromLine, color: "text-orange-400" },
  sniper_filled: { icon: Crosshair, color: "text-success" },
  sniper_failed: { icon: Target, color: "text-destructive" },
  tp_sl_triggered: { icon: TrendingUp, color: "text-primary" },
  resolution_payout: { icon: Trophy, color: "text-success" },
  resolution_loss: { icon: MinusCircle, color: "text-destructive" },
  mission_completed: { icon: Trophy, color: "text-primary" },
}

const typeBackground: Partial<Record<NotificationType, string>> = {
  market_resolved: "bg-success/10",
  order_filled: "bg-success/10",
  resolution_payout: "bg-success/10",
  price_alert: "bg-primary/10",
  tp_sl_triggered: "bg-primary/10",
  trade: "bg-blue-500/10",
  copy_trade: "bg-blue-500/10",
  whale_alert: "bg-yellow-500/10",
  deposit: "bg-success/10",
  sniper_filled: "bg-success/10",
  withdrawal: "bg-orange-400/10",
  counter_trade: "bg-orange-400/10",
  order_failed: "bg-destructive/10",
  sniper_failed: "bg-destructive/10",
  resolution_loss: "bg-destructive/10",
  order_cancelled: "bg-secondary",
  mission_completed: "bg-primary/10",
}

const TRADE_TYPES: NotificationType[] = [
  "trade", "order_filled", "order_failed", "order_cancelled",
  "copy_trade", "counter_trade", "sniper_filled", "sniper_failed", "tp_sl_triggered",
]
const ALERT_TYPES: NotificationType[] = [
  "price_alert", "market_resolved", "whale_alert",
  "resolution_payout", "resolution_loss", "mission_completed",
]
const SYSTEM_TYPES: NotificationType[] = [
  "system", "referral", "deposit", "withdrawal",
]

const filterTabs = ["All", "Trades", "Alerts", "System"] as const
const readFilters = ["All", "Unread", "Read"] as const

export default function NotificationsPage() {
  const [filter, setFilter] = useState<string>("All")
  const [readFilter, setReadFilter] = useState<string>("All")
  const queryClient = useQueryClient()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getNotificationsQueryKey() })
  }

  const { data: notificationsData, isLoading } = useGetNotifications()
  const markAllRead = useMarkAllNotificationsRead({ mutation: { onSuccess: invalidate } })
  const markRead = useMarkNotificationRead({ mutation: { onSuccess: invalidate } })
  const dismiss = useDismissNotification({ mutation: { onSuccess: invalidate } })

  const notifications = (notificationsData?.notifications ?? []).map((n) => ({
    id: n.id,
    type: n.type as NotificationType,
    title: n.title,
    message: n.message,
    read: n.read,
    timestamp: n.createdAt,
    marketId: n.marketId,
    marketSlug: n.marketSlug,
    metadata: n.metadata as Record<string, unknown> | null | undefined,
  }))

  const filteredNotifications = notifications.filter((n) => {
    // Type filter
    if (filter === "Trades" && !TRADE_TYPES.includes(n.type)) return false
    if (filter === "Alerts" && !ALERT_TYPES.includes(n.type)) return false
    if (filter === "System" && !SYSTEM_TYPES.includes(n.type)) return false
    // Read filter
    if (readFilter === "Unread" && n.read) return false
    if (readFilter === "Read" && !n.read) return false
    return true
  })

  const unreadCount = notificationsData?.unreadCount ?? 0

  const handleMarkRead = (id: string) => {
    markRead.mutate({ id })
  }

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    dismiss.mutate({ id })
  }

  return (
    <div className="max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight uppercase italic">Notifications</h1>
          <p className="text-sm text-muted-foreground font-medium mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
          >
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-1">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "px-4 py-3 text-sm font-bold transition-all border-b-2",
                filter === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 pb-1">
          {readFilters.map((rf) => (
            <button
              key={rf}
              onClick={() => setReadFilter(rf)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                readFilter === rf
                  ? "bg-primary-tint-20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {rf}
            </button>
          ))}
        </div>
      </div>

      {/* Notification list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-card border border-border rounded-sm animate-pulse" />
          ))}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="py-20 text-center">
          <Bell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-lg font-bold text-muted-foreground">No notifications</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            {filter !== "All" || readFilter !== "All"
              ? "Try changing your filters"
              : "You're all caught up"}
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-sm overflow-hidden divide-y divide-border">
          {filteredNotifications.map((notif) => {
            const config = typeIcons[notif.type] ?? { icon: Bell, color: "text-muted-foreground" }
            const bg = typeBackground[notif.type] ?? "bg-secondary"
            return (
              <NotificationRow
                key={notif.id}
                notif={notif}
                iconComponent={config.icon}
                iconColor={config.color}
                iconBg={bg}
                onDismiss={handleDismiss}
                onMarkRead={handleMarkRead}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
