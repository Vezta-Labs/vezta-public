"use client"

import { useState } from "react"
import { ArrowUpDown } from "lucide-react"
import { useGetKalshiLeaderboard } from "@/lib/api/gen/hooks/leaderboardController/useGetKalshiLeaderboard"
import type { KalshiLeaderboardEntryDto } from "@/lib/api/gen/models/KalshiLeaderboardEntryDto"
import type {
  GetKalshiLeaderboardQueryParamsTimePeriodEnumKey,
  GetKalshiLeaderboardQueryParamsMetricEnumKey,
} from "@/lib/api/gen/models/GetKalshiLeaderboard"
import { cn, formatUsd, formatUsdExact } from "@/lib/utils"
import { kalshiAvatarUrl, avatarColorForNickname } from "@/lib/kalshi-avatar"
import type { LeaderboardCategoryFilter } from "./leaderboard-filters"

const COLUMN_LIMIT = 25

type SortMetric = "pnl" | "volume" | "num_markets_traded"

interface ColumnDef {
  metric: SortMetric
  label: string
  align: "left" | "right"
}

const COLUMNS: ColumnDef[] = [
  { metric: "pnl", label: "Profit", align: "right" },
  { metric: "volume", label: "Volume", align: "right" },
  { metric: "num_markets_traded", label: "Predictions", align: "right" },
]

function formatProfit(entry: KalshiLeaderboardEntryDto): { text: string; className: string } {
  const pnl = entry.pnl as number | null
  if (pnl == null) return { text: "Private", className: "text-muted-foreground" }
  const dollars = pnl / 100
  const exact = formatUsdExact(dollars)
  const text = dollars > 0 ? `+${exact}` : exact
  const className = dollars > 0 ? "text-success" : dollars < 0 ? "text-destructive" : "text-foreground"
  return { text, className }
}

function formatVolume(entry: KalshiLeaderboardEntryDto): string {
  const volume = entry.volume as number | null
  if (volume == null) return "—"
  return formatUsd(volume / 100)
}

function formatPredictions(entry: KalshiLeaderboardEntryDto): string {
  const count = entry.numMarketsTraded as number | null
  if (count == null) return "—"
  return count.toLocaleString("en-US")
}

interface KalshiLeaderboardColumnsProps {
  timePeriod: GetKalshiLeaderboardQueryParamsTimePeriodEnumKey
  category: LeaderboardCategoryFilter
  onTraderClick: (nickname: string) => void
}

export function KalshiLeaderboardColumns({
  timePeriod,
  category,
  onTraderClick,
}: KalshiLeaderboardColumnsProps) {
  const [sortMetric, setSortMetric] = useState<SortMetric>("volume")

  const { data, isLoading, error } = useGetKalshiLeaderboard({
    metric: sortMetric as GetKalshiLeaderboardQueryParamsMetricEnumKey,
    timePeriod,
    category: category !== "all" ? category : undefined,
    limit: COLUMN_LIMIT,
  })

  const traders = data?.traders ?? []

  return (
    <div className="flex flex-col bg-card border border-border rounded-md overflow-hidden">
      {isLoading ? (
        <TableSkeleton />
      ) : error ? (
        <div className="py-10 text-center text-[12px] text-muted-foreground">
          Failed to load
        </div>
      ) : traders.length === 0 ? (
        <div className="py-10 text-center text-[12px] text-muted-foreground">
          No data available
        </div>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-card/60">
              <th className="w-12 px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                #
              </th>
              <th className="px-0 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Trader
              </th>
              {COLUMNS.map((col) => (
                <th
                  key={col.metric}
                  className={cn(
                    "px-4 py-3 text-[11px] font-medium uppercase tracking-wider",
                    col.align === "right" ? "text-right" : "text-left",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSortMetric(col.metric)}
                    className={cn(
                      "inline-flex items-center gap-1 hover:text-foreground transition-colors",
                      sortMetric === col.metric
                        ? "text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {col.label}
                    <ArrowUpDown
                      className={cn(
                        "h-3 w-3",
                        sortMetric === col.metric ? "opacity-100" : "opacity-40",
                      )}
                    />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {traders.map((trader, idx) => (
              <KalshiRow
                key={trader.nickname}
                trader={trader}
                rank={idx + 1}
                onClick={() => onTraderClick(trader.nickname)}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

interface KalshiRowProps {
  trader: KalshiLeaderboardEntryDto
  rank: number
  onClick: () => void
}

function KalshiRow({ trader, rank, onClick }: KalshiRowProps) {
  const isPodium = rank <= 3
  const imageUrl = kalshiAvatarUrl(trader.profileImagePath as string | null | undefined)
  const fallbackColor = avatarColorForNickname(trader.nickname)
  const initial = trader.nickname.charAt(0).toUpperCase()
  const profit = formatProfit(trader)

  return (
    <tr
      onClick={onClick}
      className="cursor-pointer hover:bg-secondary/50 transition-colors"
    >
      {/* Rank */}
      <td className="px-4 py-2.5">
        <span
          className={cn(
            "text-[11px] font-mono tabular-nums",
            isPodium ? "text-foreground font-bold" : "text-muted-foreground",
          )}
        >
          {rank}
        </span>
      </td>

      {/* Trader (avatar + nickname) */}
      <td className="py-2.5">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "h-7 w-7 rounded-full overflow-hidden flex items-center justify-center text-[11px] font-bold shrink-0 ring-1 relative",
              isPodium ? "ring-primary/40" : "ring-border",
            )}
            style={imageUrl ? undefined : { backgroundColor: fallbackColor.bg, color: fallbackColor.fg }}
          >
            <span aria-hidden={!!imageUrl}>{initial}</span>
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
                onError={(e) => {
                  const el = e.currentTarget as HTMLImageElement
                  el.style.display = "none"
                  el.parentElement?.style.setProperty("background-color", fallbackColor.bg)
                  el.parentElement?.style.setProperty("color", fallbackColor.fg)
                }}
              />
            ) : null}
          </div>
          <span className="text-[13px] font-medium text-foreground truncate">
            {trader.nickname}
          </span>
        </div>
      </td>

      {/* Profit */}
      <td className={cn("px-4 py-2.5 text-right text-[13px] font-mono font-semibold tabular-nums", profit.className)}>
        {profit.text}
      </td>

      {/* Volume */}
      <td className="px-4 py-2.5 text-right text-[13px] font-mono font-semibold tabular-nums text-foreground">
        {formatVolume(trader)}
      </td>

      {/* Predictions */}
      <td className="px-4 py-2.5 text-right text-[13px] font-mono font-semibold tabular-nums text-foreground">
        {formatPredictions(trader)}
      </td>
    </tr>
  )
}

function TableSkeleton() {
  return (
    <table className="w-full">
      <thead>
        <tr className="border-b border-border bg-card/60">
          <th className="w-12 px-4 py-3" />
          <th className="px-0 py-3" />
          {COLUMNS.map((col) => (
            <th key={col.metric} className="px-4 py-3" />
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/60">
        {Array.from({ length: 12 }).map((_, i) => (
          <tr key={i} className="animate-pulse">
            <td className="px-4 py-2.5">
              <div className="h-3 w-4 bg-secondary rounded" />
            </td>
            <td className="py-2.5">
              <div className="flex items-center gap-3">
                <div className="h-7 w-7 rounded-full bg-secondary shrink-0" />
                <div className="h-3 w-24 bg-secondary rounded" />
              </div>
            </td>
            <td className="px-4 py-2.5">
              <div className="h-3 w-16 bg-secondary rounded ml-auto" />
            </td>
            <td className="px-4 py-2.5">
              <div className="h-3 w-16 bg-secondary rounded ml-auto" />
            </td>
            <td className="px-4 py-2.5">
              <div className="h-3 w-12 bg-secondary rounded ml-auto" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
