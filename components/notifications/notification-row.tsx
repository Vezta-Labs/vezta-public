"use client"

import { useRouter } from "next/navigation"
import {
  Bell,
  X,
  ExternalLink,
} from "lucide-react"
import { cn, timeAgo, getExplorerTxUrl } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"
import type { NotificationType } from "@/lib/types"

type NotificationRowData = {
  id: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  timestamp: string
  marketId?: string
  marketSlug?: string
  metadata?: Record<string, unknown> | null
}

type Props = {
  notif: NotificationRowData
  iconComponent: LucideIcon
  iconColor: string
  iconBg: string
  onDismiss: (e: React.MouseEvent, id: string) => void
  onMarkRead: (id: string) => void
}

function ExchangeBadge({ exchange }: { exchange: string }) {
  const isPolymarket = exchange === "POLYMARKET"
  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded",
        isPolymarket
          ? "bg-blue-500/15 text-blue-400"
          : "bg-orange-500/15 text-orange-400",
      )}
    >
      {isPolymarket ? "Polymarket" : "Kalshi"}
    </span>
  )
}

export function NotificationRow({ notif, iconComponent: Icon, iconColor, iconBg, onDismiss, onMarkRead }: Props) {
  const router = useRouter()
  const { metadata } = notif

  const handleClick = () => {
    if (!notif.read) {
      onMarkRead(notif.id)
    }
    // Deposit/withdraw rows with txHash link out to explorer
    if (metadata?.kind === "deposit" || metadata?.kind === "withdraw") {
      const m = metadata as { chain?: string; txHash?: string }
      if (m.chain && m.txHash) {
        window.open(getExplorerTxUrl(m.chain, m.txHash), "_blank", "noopener,noreferrer")
        return
      }
    }

    // Order rows navigate to market
    if (notif.marketSlug) {
      router.push(`/market/${notif.marketSlug}`)
    } else if (notif.marketId) {
      router.push(`/market/${notif.marketId}`)
    }
  }

  const renderBody = () => {
    // Rich order metadata
    if (metadata?.kind === "order") {
      const m = metadata as {
        exchange: string
        side: string
        yesNo: string
        shares: string
        price: string
        notional: string
        marketTitle: string
        status: string
        failureReason?: string
      }
      const sharesNum = parseFloat(m.shares)
      const priceNum = parseFloat(m.price)
      const notionalNum = parseFloat(m.notional)

      return (
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <ExchangeBadge exchange={m.exchange} />
              <span className="text-sm font-bold text-foreground truncate">
                {m.side} {sharesNum > 0 ? sharesNum.toLocaleString() : m.shares}{" "}
                <span className={m.yesNo === "YES" ? "text-success" : "text-destructive"}>
                  {m.yesNo}
                </span>{" "}
                @ <span className="font-mono">${priceNum.toFixed(2)}</span>
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                ${notionalNum.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-[0.5px]">
                {timeAgo(notif.timestamp)}
              </span>
              {!notif.read && (
                <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,255,43,0.6)]" />
              )}
              <button
                onClick={(e) => onDismiss(e, notif.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-secondary"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground truncate">{m.marketTitle}</p>
          {m.status === "FAILED" && m.failureReason && (
            <p className="text-[11px] text-destructive/70 leading-relaxed line-clamp-2">
              {m.failureReason}
            </p>
          )}
        </div>
      )
    }

    // Deposit / withdraw — clickable explorer link
    if (metadata?.kind === "deposit" || metadata?.kind === "withdraw") {
      const m = metadata as { chain?: string; txHash?: string; amountUsd?: string }
      const amount = m.amountUsd ? `$${parseFloat(m.amountUsd).toFixed(2)}` : ""

      return (
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <p className={cn(
                "text-sm truncate",
                !notif.read ? "font-bold text-foreground" : "font-medium text-foreground/80"
              )}>
                {notif.title}
              </p>
              {amount && (
                <span className="text-xs text-muted-foreground font-mono">{amount}</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-[0.5px]">
                {timeAgo(notif.timestamp)}
              </span>
              {!notif.read && (
                <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,255,43,0.6)]" />
              )}
              <button
                onClick={(e) => onDismiss(e, notif.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-secondary"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-1">
              {notif.message}
            </p>
            {m.txHash && (
              <ExternalLink className="h-3 w-3 text-primary shrink-0" />
            )}
          </div>
        </div>
      )
    }

    // Mission completed — show points earned if available
    if (notif.type === "mission_completed") {
      const m = metadata as any
      const pointsEarned = m?.pointsEarned != null ? Number(m.pointsEarned) : null

      return (
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <p className={cn(
                "text-sm truncate",
                !notif.read ? "font-bold text-foreground" : "font-medium text-foreground/80"
              )}>
                {notif.title}
              </p>
              {pointsEarned != null && (
                <span className="text-xs font-bold text-primary font-mono">
                  +{pointsEarned} pts
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-[0.5px]">
                {timeAgo(notif.timestamp)}
              </span>
              {!notif.read && (
                <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,255,43,0.6)]" />
              )}
              <button
                onClick={(e) => onDismiss(e, notif.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-secondary"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {notif.message}
          </p>
        </div>
      )
    }

    // Legacy fallback — plain message row
    return (
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-3">
          <p className={cn(
            "text-sm truncate",
            !notif.read ? "font-bold text-foreground" : "font-medium text-foreground/80"
          )}>
            {notif.title}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-[0.5px]">
              {timeAgo(notif.timestamp)}
            </span>
            {!notif.read && (
              <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(212,255,43,0.6)]" />
            )}
            <button
              onClick={(e) => onDismiss(e, notif.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-secondary"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
          {notif.message}
        </p>
      </div>
    )
  }

  return (
    <div
      onClick={handleClick}
      className={cn(
        "flex gap-4 px-5 py-4 hover:bg-secondary/30 transition-colors cursor-pointer relative group",
        !notif.read ? "bg-background" : "bg-background/40"
      )}
    >
      <div className={cn(
        "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
        iconBg,
      )}>
        <Icon className={cn("h-5 w-5", iconColor)} />
      </div>
      {renderBody()}
    </div>
  )
}
