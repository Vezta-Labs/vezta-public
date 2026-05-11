"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { useAtomValue } from "jotai"
import { Bell } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { cn, timeAgo, shortenAddress } from "@/lib/utils"
import { useGetMonitorSignals } from "@/lib/api/gen/hooks/monitorController/useGetMonitorSignals"
import { monitorSignalsAtom } from "@/lib/ws/atoms"
import type { SignalItemDto } from "@/lib/api/gen/models/SignalItemDto"
import type { MonitorSignal as WsSignal } from "@/lib/ws/atoms"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import { useGetTraderProfile } from "@/lib/api/gen/hooks/leaderboardController/useGetTraderProfile"

interface WhaleTrade {
  id: string
  market: string
  marketImageUrl: string | null
  marketSlug: string | null
  platform: "polymarket" | "kalshi"
  side: "Yes" | "No"
  action: "BUY" | "SELL"
  probability: number
  amount: number
  shares: number
  timeAgo: string
  wallet: string
  rawAddress: string
  isWhale: boolean
}

function formatAmount(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`
  return `$${n}`
}

function formatPnl(n: number | null | undefined): string {
  if (n == null) return "—"
  const prefix = n >= 0 ? "+" : ""
  if (Math.abs(n) >= 1_000_000) return `${prefix}$${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1000) return `${prefix}$${(n / 1000).toFixed(1)}K`
  return `${prefix}$${n.toFixed(0)}`
}

function normalizeImageUrl(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  }

  if (value && typeof value === "object") {
    const candidate = value as Record<string, unknown>
    const nested =
      candidate.imageUrl ?? candidate.url ?? candidate.src ?? candidate.thumb

    if (typeof nested === "string") {
      const trimmed = nested.trim()
      return trimmed.length > 0 ? trimmed : null
    }
  }

  return null
}

function mapSignalToWhaleTrade(signal: SignalItemDto): WhaleTrade {
  const platform = (signal.sourceHandle === "kalshi" ? "kalshi" : "polymarket") as "polymarket" | "kalshi"
  const price = signal.price || 0
  const amount = signal.amount || 0
  const relatedMarket = signal.relatedMarketDetails?.[0]
  const marketImage =
    normalizeImageUrl(relatedMarket?.imageUrl) ?? normalizeImageUrl(signal.imageUrl)

  return {
    id: signal.id,
    market: signal.marketTitle || signal.headline,
    marketImageUrl: marketImage,
    marketSlug: relatedMarket?.slug ?? null,
    platform,
    side: signal.side === "no" ? "No" : "Yes",
    action: "BUY",
    probability: Math.round(price * 100),
    amount,
    shares: price > 0 ? Math.round(amount / price) : 0,
    timeAgo: timeAgo(signal.timestamp),
    wallet: signal.address ? shortenAddress(signal.address) : "Anonymous",
    rawAddress: signal.address || "",
    isWhale: signal.severity === "critical" || amount >= 5000,
  }
}

function mapWsSignalToWhaleTrade(ws: WsSignal): WhaleTrade {
  const platform = (ws.sourceHandle === "kalshi" ? "kalshi" : "polymarket") as "polymarket" | "kalshi"
  const price = ws.price || 0
  const amount = ws.amount || 0

  return {
    id: ws.id,
    market: ws.marketTitle || ws.headline,
    marketImageUrl: ws.imageUrl || null,
    marketSlug: null,
    platform,
    side: ws.side === "no" ? "No" : "Yes",
    action: "BUY",
    probability: Math.round(price * 100),
    amount,
    shares: price > 0 ? Math.round(amount / price) : 0,
    timeAgo: timeAgo(new Date(ws.timestamp).toISOString()),
    wallet: ws.address ? shortenAddress(ws.address) : "Anonymous",
    rawAddress: ws.address || "",
    isWhale: ws.severity === "critical" || amount >= 5000,
  }
}

// ── Trader Stats Row ────────────────────────────────────────────────────────

function TraderStats({ address, platform }: { address: string; platform: "polymarket" | "kalshi" }) {
  const { data, isLoading } = useGetTraderProfile(
    address,
    { period: "ALL" },
    {
      query: {
        enabled: !!address && platform === "polymarket",
        staleTime: 5 * 60 * 1000,
        retry: false,
      },
    },
  )

  if (!address || platform !== "polymarket") {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        <StatCell label="Account Age" value="—" />
        <StatCell label="All-Time PnL" value="—" />
        <StatCell label="Win Rate" value="—" />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        <div className="h-10 bg-secondary rounded animate-pulse" />
        <div className="h-10 bg-secondary rounded animate-pulse" />
        <div className="h-10 bg-secondary rounded animate-pulse" />
      </div>
    )
  }

  const pnl = data?.pnl ?? null
  const winRate = data?.winRate ?? null
  const tradeCount = data?.tradeCount ?? 0

  return (
    <div className="grid grid-cols-3 gap-1.5">
      <StatCell
        label="Trades"
        value={tradeCount > 0 ? tradeCount.toLocaleString() : "—"}
      />
      <StatCell
        label="All-Time PnL"
        value={formatPnl(pnl)}
        className={
          pnl == null
            ? "text-muted-foreground"
            : pnl >= 0
              ? "text-success"
              : "text-destructive"
        }
      />
      <StatCell
        label="Win Rate"
        value={winRate != null ? `${winRate.toFixed(0)}%` : "—"}
        className={winRate != null ? "text-foreground" : "text-muted-foreground"}
      />
    </div>
  )
}

function StatCell({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className="bg-secondary rounded px-2 py-1.5">
      <div className="text-[9px] text-muted-foreground font-semibold tracking-wider uppercase">
        {label}
      </div>
      <div className={cn("text-[13px] font-mono font-semibold", className ?? "text-foreground")}>
        {value}
      </div>
    </div>
  )
}

// ── Market Avatar ───────────────────────────────────────────────────────────

function MarketAvatar({
  imageUrl,
  platform,
  title,
}: {
  imageUrl: string | null
  platform: "polymarket" | "kalshi"
  title: string
}) {
  const [imgError, setImgError] = useState(false)
  const normalizedImageUrl = useMemo(() => normalizeImageUrl(imageUrl), [imageUrl])

  useEffect(() => {
    setImgError(false)
  }, [normalizedImageUrl])

  return (
    <div className="relative shrink-0">
      {normalizedImageUrl && !imgError ? (
        <Image
          src={normalizedImageUrl}
          alt=""
          width={28}
          height={28}
          className="w-7 h-7 rounded-md object-cover"
          unoptimized
          placeholder="empty"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="w-7 h-7 rounded-md bg-secondary border border-border/50 flex items-center justify-center text-[10px] font-bold font-display text-muted-foreground">
          {title.charAt(0).toUpperCase()}
        </div>
      )}
      {/* Platform badge */}
      <div className="absolute -bottom-0.5 -right-0.5">
        {platform === "polymarket" ? (
          <div className="w-3.5 h-3.5 rounded-[2px] overflow-hidden">
            <Image
              src="/polymarket/logos/icon-blue.svg"
              alt="PM"
              width={14}
              height={14}
              className="object-cover"
            />
          </div>
        ) : (
          <div className="w-3.5 h-3.5 rounded-[2px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
            <Image
              src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
              alt="KL"
              width={8}
              height={6}
              className="object-contain"
            />
          </div>
        )}
      </div>
    </div>
  )
}

// ── Whale Trade Card ────────────────────────────────────────────────────────

function WhaleTradeCard({
  trade,
  onAddressClick,
}: {
  trade: WhaleTrade
  onAddressClick: (address: string, platform: "polymarket" | "kalshi") => void
}) {
  return (
    <div className="flex flex-col gap-2.5 p-4 border-b border-border hover:bg-secondary/30 transition-colors">
      {/* Market question */}
      <div className="flex items-start gap-2">
        <MarketAvatar
          imageUrl={trade.marketImageUrl}
          platform={trade.platform}
          title={trade.market}
        />
        {trade.marketSlug ? (
          <Link
            href={`/market/${trade.marketSlug}`}
            className="text-[13px] font-medium text-foreground leading-snug flex-1 hover:text-primary transition-colors"
          >
            {trade.market}
          </Link>
        ) : (
          <p className="text-[13px] font-medium text-foreground leading-snug flex-1">
            {trade.market}
          </p>
        )}
      </div>

      {/* Side + Amount row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-5 px-1.5 rounded text-[10px] font-bold flex items-center",
              trade.side === "Yes"
                ? "bg-success/20 text-success"
                : "bg-destructive/20 text-destructive"
            )}
          >
            {trade.side}
          </span>
          <span className="text-[12px] font-mono text-muted-foreground">
            {trade.probability}%
          </span>
          <span
            className={cn(
              "text-[11px] font-bold",
              trade.action === "BUY" ? "text-success" : "text-destructive"
            )}
          >
            {trade.action}
          </span>
        </div>
        <span className="text-sm font-mono font-bold text-foreground">
          {formatAmount(trade.amount)}
        </span>
      </div>

      {/* Shares + time */}
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-mono">{trade.shares.toLocaleString()} shares</span>
        <span>{trade.timeAgo}</span>
      </div>

      {/* Wallet — clickable */}
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded-full bg-amber-500/30 shrink-0" />
        <button
          onClick={() => trade.rawAddress && onAddressClick(trade.rawAddress, trade.platform)}
          className={cn(
            "text-[12px] font-mono transition-colors",
            trade.rawAddress
              ? "text-primary hover:text-primary/80 cursor-pointer"
              : "text-muted-foreground cursor-default"
          )}
        >
          {trade.wallet}
        </button>
        {trade.isWhale && (
          <span className="h-[18px] px-1.5 rounded bg-cyan-500/20 text-cyan-400 text-[9px] font-bold flex items-center gap-0.5">
            <span>🐋</span> WHALE
          </span>
        )}
      </div>

      {/* Stats row — fetched per trader */}
      <TraderStats address={trade.rawAddress} platform={trade.platform} />
    </div>
  )
}

function WhaleSkeleton() {
  return (
    <>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-2.5 p-4 border-b border-border animate-pulse">
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-md bg-secondary" />
            <div className="flex-1 space-y-1">
              <div className="h-3.5 bg-secondary rounded w-5/6" />
              <div className="h-3 bg-secondary rounded w-2/3" />
            </div>
          </div>
          <div className="flex justify-between">
            <div className="flex gap-2">
              <div className="h-5 w-10 bg-secondary rounded" />
              <div className="h-5 w-8 bg-secondary rounded" />
            </div>
            <div className="h-5 w-14 bg-secondary rounded" />
          </div>
          <div className="flex gap-2">
            <div className="w-4 h-4 rounded-full bg-secondary" />
            <div className="h-3 w-24 bg-secondary rounded" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-10 bg-secondary rounded" />
            <div className="h-10 bg-secondary rounded" />
            <div className="h-10 bg-secondary rounded" />
          </div>
        </div>
      ))}
    </>
  )
}

export function WhaleTrackerFeed() {
  const [profileAddress, setProfileAddress] = useState<string | undefined>()
  const [profilePlatform, setProfilePlatform] = useState<"polymarket" | "kalshi">("polymarket")
  const [profileOpen, setProfileOpen] = useState(false)

  const liveSignals = useAtomValue(monitorSignalsAtom)

  // REST: fetch whale signals
  const { data, isLoading } = useGetMonitorSignals(
    { type: "whale_trade", limit: 30 },
    {
      query: {
        enabled: !liveSignals.some((s) => s.type === "whale_trade"),
        staleTime: 15_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
      },
    },
  )

  // Merge REST + WS, dedup by id, newest first
  // Enrich WS signals with slug/image from REST when available
  const whaleTrades = useMemo(() => {
    const restTrades = (data?.signals ?? []).map(mapSignalToWhaleTrade)
    const wsTrades = liveSignals
      .filter((s) => s.type === "whale_trade")
      .map(mapWsSignalToWhaleTrade)

    // Build a lookup from REST trades to enrich WS trades
    const restMap = new Map<string, WhaleTrade>()
    for (const t of restTrades) restMap.set(t.id, t)

    const seen = new Set<string>()
    const merged: WhaleTrade[] = []
    for (const t of [...wsTrades, ...restTrades]) {
      if (!seen.has(t.id)) {
        seen.add(t.id)
        // WS trades may lack slug/image — enrich from REST
        if (!t.marketSlug && restMap.has(t.id)) {
          const rest = restMap.get(t.id)!
          merged.push({
            ...t,
            marketSlug: rest.marketSlug,
            marketImageUrl: t.marketImageUrl || rest.marketImageUrl,
          })
        } else {
          merged.push(t)
        }
      }
    }

    return merged
  }, [data, liveSignals])

  const handleAddressClick = useCallback((address: string, platform: "polymarket" | "kalshi") => {
    setProfileAddress(address)
    setProfilePlatform(platform)
    setProfileOpen(true)
  }, [])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between h-10 px-4 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold font-display tracking-wide text-foreground">
            WHALE TRADES
          </span>
          <span className="text-[12px] font-mono text-muted-foreground">
            {whaleTrades.length}
          </span>
        </div>
        <Bell className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors" />
      </div>

      {/* Trade list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {isLoading ? (
          <WhaleSkeleton />
        ) : whaleTrades.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2 text-muted-foreground">
            <span className="text-2xl opacity-40">🐋</span>
            <span className="text-sm">No whale trades detected</span>
            <span className="text-xs text-muted">Large trades (&gt;$5K) will appear here</span>
          </div>
        ) : (
          whaleTrades.map((trade) => (
            <WhaleTradeCard
              key={trade.id}
              trade={trade}
              onAddressClick={handleAddressClick}
            />
          ))
        )}
      </div>

      {/* Trader Profile Modal */}
      <TraderProfileModal
        open={profileOpen}
        onOpenChange={setProfileOpen}
        address={profileAddress}
        period="ALL"
        platform={profilePlatform}
      />
    </div>
  )
}
