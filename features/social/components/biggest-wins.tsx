"use client"

import { useGetBiggestWins } from "@/lib/api/gen/hooks/leaderboardController/useGetBiggestWins"
import type { GetBiggestWinsQueryParamsPeriodEnumKey } from "@/lib/api/gen/models/GetBiggestWins"
import type { LeaderboardTimeFilter } from "./leaderboard-filters"
import { Badge } from "@/components/ui/badge"

const PERIOD_MAP: Record<LeaderboardTimeFilter, string> = {
  today: "1D",
  weekly: "7D",
  monthly: "30D",
  all: "ALL",
}

const PERIOD_LABELS: Record<LeaderboardTimeFilter, string> = {
  today: "today",
  weekly: "this week",
  monthly: "this month",
  all: "all time",
}

function formatValue(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`
  return `$${n.toLocaleString()}`
}

function shortenName(name: string): string {
  if (!name) return "—"
  if (name.startsWith("0x") && name.length > 16) {
    return name.slice(0, 8) + "..." + name.slice(-4)
  }
  return name.length > 18 ? name.slice(0, 16) + "…" : name
}

function truncateTitle(title: string, max = 32): string {
  return title.length > max ? title.slice(0, max) + "…" : title
}

interface BiggestWinsProps {
  period: LeaderboardTimeFilter
  onTraderClick?: (address: string) => void
}

export function BiggestWins({ period, onTraderClick }: BiggestWinsProps) {
  const { data: wins = [], isLoading } = useGetBiggestWins(
    { period: PERIOD_MAP[period] as GetBiggestWinsQueryParamsPeriodEnumKey },
    { query: { staleTime: 5 * 60 * 1000 } },
  )

  return (
    <div className="flex flex-col bg-card border border-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <h3 className="text-sm font-semibold leading-snug text-foreground">Biggest wins</h3>
        <Badge variant="default" className="shrink-0 text-[10px] capitalize leading-none sm:text-xs">
          {PERIOD_LABELS[period]}
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex flex-col divide-y divide-border">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-center gap-2.5 px-3 py-2.5">
              <div className="h-3.5 w-3.5 shrink-0 rounded-sm bg-secondary" />
              <div className="h-8 w-8 shrink-0 rounded-full bg-secondary" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-20 rounded bg-secondary" />
                <div className="h-2.5 w-32 rounded bg-secondary" />
              </div>
              <div className="h-7 w-14 rounded bg-secondary" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {wins.map((win) => (
            <div
              key={`${win.rank}-${win.eventSlug}`}
              className="flex cursor-pointer items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-secondary/30"
              onClick={() => onTraderClick?.(win.proxyWallet)}
            >
              {/* Rank */}
              <span className="w-4 shrink-0 text-center font-mono text-[11px] tabular-nums text-muted-foreground">
                {win.rank}
              </span>

              {/* Avatar */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary/40 to-primary/10 text-[11px] font-bold text-primary">
                {win.profileImage ? (
                  <img src={win.profileImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  (win.userName?.[0] ?? "?").toUpperCase()
                )}
              </div>

              {/* Name + market */}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold leading-snug text-foreground">
                  {shortenName(win.userName)}
                </div>
                <div className="mt-0.5 truncate text-xs leading-snug text-muted-foreground">
                  {truncateTitle(win.eventTitle)}
                </div>
              </div>

              {/* initial → final */}
              <div className="shrink-0 text-right">
                <div className="text-[11px] leading-tight text-muted-foreground line-through">
                  {formatValue(win.initialValue)}
                </div>
                <div className="text-sm font-bold leading-tight text-success">
                  {formatValue(win.finalValue)}
                </div>
              </div>
            </div>
          ))}

          {!wins.length && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No data available
            </div>
          )}
        </div>
      )}
    </div>
  )
}
