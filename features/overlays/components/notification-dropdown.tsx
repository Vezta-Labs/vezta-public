"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import {
  ArrowRightLeft,
  Bell,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Settings,
  Users,
  ExternalLink,
  X,
  Waves,
  ArrowDownToLine,
  ArrowUpFromLine,
  XCircle,
  Ban,
  Crosshair,
  Target,
  TrendingUp,
  TrendingDown,
  Trophy,
  MinusCircle,
} from "lucide-react"
import {
  useGetNotifications,
  getNotificationsQueryKey,
} from "@/lib/api/gen/hooks/notificationsController"
import { useMarkAllNotificationsRead } from "@/lib/api/gen/hooks/notificationsController/useMarkAllNotificationsRead"
import { useMarkNotificationRead } from "@/lib/api/gen/hooks/notificationsController/useMarkNotificationRead"
import { useDismissNotification } from "@/lib/api/gen/hooks/notificationsController/useDismissNotification"
import { timeAgo, cn } from "@/lib/utils"
import type { NotificationType, Notification } from "@/lib/types"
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
  "resolution_payout", "resolution_loss",
]
const SYSTEM_TYPES: NotificationType[] = [
  "system", "referral", "deposit", "withdrawal",
]

const filterTabs = ["All", "Trades", "Alerts", "System"] as const

export function NotificationDropdown({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [filter, setFilter] = useState<string>("All")
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: notificationsData } = useGetNotifications()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getNotificationsQueryKey() })
  }

  const markAllRead = useMarkAllNotificationsRead({
    mutation: { onSuccess: invalidate },
  })
  const markRead = useMarkNotificationRead({
    mutation: { onSuccess: invalidate },
  })
  const dismiss = useDismissNotification({
    mutation: { onSuccess: invalidate },
  })

  const notifications: Notification[] = (notificationsData?.notifications ?? []).map((n) => ({
    id: n.id,
    type: n.type as NotificationType,
    title: n.title,
    message: n.message,
    read: n.read,
    timestamp: n.createdAt,
    marketId: n.marketId,
    marketSlug: (n as any).marketSlug,
  }))

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "All") return true
    if (filter === "Trades") return TRADE_TYPES.includes(n.type)
    if (filter === "Alerts") return ALERT_TYPES.includes(n.type)
    if (filter === "System") return SYSTEM_TYPES.includes(n.type)
    return true
  })

  const unreadCount = notificationsData?.unreadCount ?? 0

  const handleNotificationClick = (notif: Notification & { marketSlug?: string }) => {
    if (!notif.read) {
      markRead.mutate({ id: notif.id })
    }
    if (notif.marketSlug) {
      router.push(`/market/${notif.marketSlug}`)
      onClose()
    } else if (notif.marketId) {
      router.push(`/market/${notif.marketId}`)
      onClose()
    }
  }

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    dismiss.mutate({ id })
  }

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-full right-0 mt-2 w-[380px] z-50 bg-card border border-border rounded-lg shadow-[0_4px_20px_rgba(0,0,0,0.4)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
          <span className="text-sm font-bold text-foreground">Notifications</span>
          <div className="flex items-center gap-2.5">
            {unreadCount > 0 && (
              <div className="px-2 py-0.5 rounded-full bg-destructive text-white text-[10px] font-bold">
                {unreadCount}
              </div>
            )}
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="text-[11px] font-bold text-primary hover:text-primary/80 transition-colors uppercase tracking-[0.5px]"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-border bg-background/50">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                filter === tab
                  ? "bg-primary-tint-20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="max-h-[400px] overflow-y-auto">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-bold text-muted-foreground">
                No notifications yet
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredNotifications.slice(0, 10).map((notif, i) => {
                const config: { icon: LucideIcon; color: string } = typeIcons[notif.type] ?? { icon: Bell, color: "text-muted-foreground" }
                const Icon = config.icon
                const bg = typeBackground[notif.type] ?? "bg-secondary"
                return (
                  <div key={notif.id}>
                    {i > 0 && <div className="h-[1px] bg-border mx-4" />}
                    <div
                      onClick={() => handleNotificationClick(notif)}
                      className={cn(
                        "flex gap-3 px-4 py-4 hover:bg-secondary/30 transition-colors cursor-pointer relative group",
                        !notif.read ? "bg-background" : "bg-background/40"
                      )}
                    >
                      <div className={cn(
                        "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                        bg,
                      )}>
                        <Icon className={cn("h-4 w-4", config.color)} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13px] font-bold text-foreground truncate">
                            {notif.title}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!notif.read && (
                              <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,255,43,0.6)]" />
                            )}
                            <button
                              onClick={(e) => handleDismiss(e, notif.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-secondary"
                            >
                              <X className="h-3 w-3 text-muted-foreground" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {notif.message}
                        </p>
                        <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.5px] mt-1">
                          {timeAgo(notif.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-border bg-background/80 flex items-center justify-between">
          <button
            onClick={() => {
              router.push("/notifications")
              onClose()
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View all notifications
          </button>
          <button
            onClick={() => {
              router.push("/settings")
              onClose()
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
      </div>
    </>
  )
}
