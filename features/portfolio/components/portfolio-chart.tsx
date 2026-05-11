"use client"

import { useState, useMemo } from "react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { cn, formatUsd } from "@/lib/utils"
import {
  PORTFOLIO_TIMEFRAMES,
  type PortfolioTimeframe,
} from "../data/mock-data"
import { useGetPortfolioChart } from "@/lib/api/gen/hooks/portfolioController"
import { useGetPortfolioSummary } from "@/lib/api/gen/hooks/portfolioController"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
import { useMediaQuery } from "@/hooks/use-media-query"

export function PortfolioChart() {
  const [timeframe, setTimeframe] = useState<PortfolioTimeframe>("1M")
  const { data: chartData } = useGetPortfolioChart({ period: timeframe })
  const { data: summary } = useGetPortfolioSummary()
  const { visible: balanceVisible } = useBalanceVisibility()
  const isSmallScreen = useMediaQuery("(max-width: 639px)")

  const data = useMemo(() => {
    if ((chartData?.points?.length ?? 0) >= 2) {
      return chartData!.points.map((p: any) => ({
        date: (p.date ?? p.timestamp ?? '').slice(0, 10),
        value: p.value ?? p.price ?? 0,
      }))
    }
    return []
  }, [chartData])

  return (
    <div className="bg-card border border-border rounded-md p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-foreground">Portfolio Value</span>
        <div className="flex gap-1">
          {PORTFOLIO_TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={cn(
                "px-2.5 py-1 text-xs font-mono rounded-sm transition-colors",
                timeframe === tf
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[200px] md:h-[280px] w-full focus:outline-none focus-within:outline-none [&_*]:!outline-none [&_*]:!ring-0 [&_*:focus]:!outline-none [&_*:focus-visible]:!outline-none [&_.recharts-active-bar]:!fill-transparent">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No portfolio data yet
          </div>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D4FF2B" stopOpacity={0.45} />
                <stop offset="60%" stopColor="#D4FF2B" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#D4FF2B" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "#8C8C8C" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(d: string) => {
                const dt = new Date(d)
                return `${dt.getMonth() + 1}/${dt.getDate()}`
              }}
              interval="equidistantPreserveStart"
              minTickGap={40}
              hide={isSmallScreen}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#8C8C8C" }}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
              tickFormatter={(v: number) => formatUsd(v)}
              width={40}
            />
            <Tooltip
              contentStyle={{
                background: "#111111",
                border: "1px solid #262626",
                borderRadius: "4px",
                fontSize: 12,
              }}
              cursor={{ stroke: "#404040", strokeWidth: 1, strokeDasharray: "3 3" }}
              labelFormatter={(l) => String(l)}
              formatter={(value) => [`$${Number(value).toLocaleString()}`, "Value"]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#D4FF2B"
              strokeWidth={1.5}
              fill="url(#portfolioGrad)"
              dot={false}
              activeDot={{ r: 3, fill: "#D4FF2B" }}
            />
          </AreaChart>
        </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 pt-3 border-t border-border">
        <MiniStat label="Win Rate" value={balanceVisible ? `${(summary?.winRate ?? 0).toFixed(1)}%` : HIDDEN_VALUE} />
        <MiniStat label="Total Trades" value={balanceVisible ? (summary?.totalTrades ?? 0).toLocaleString() : HIDDEN_VALUE} />
        <MiniStat label="Active Positions" value={balanceVisible ? String(summary?.activePositions ?? 0) : HIDDEN_VALUE} />
        <MiniStat label="Best Trade" value={balanceVisible ? `${Number(summary?.bestTrade ?? 0) >= 0 ? '+' : '-'}$${Math.abs(Number(summary?.bestTrade ?? 0)).toLocaleString()}` : HIDDEN_VALUE} positive={balanceVisible && Number(summary?.bestTrade ?? 0) >= 0} />
      </div>
    </div>
  )
}

function MiniStat({
  label,
  value,
  positive,
}: {
  label: string
  value: string
  positive?: boolean
}) {
  return (
    <div className="text-center">
      <div className="text-xs text-muted-foreground mb-0.5">{label}</div>
      <div
        className={cn(
          "text-sm font-mono font-semibold",
          positive && "text-success"
        )}
      >
        {value}
      </div>
    </div>
  )
}
