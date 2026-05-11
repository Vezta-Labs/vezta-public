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
import { cn } from "@/lib/utils"
import { useGetPointsHistory } from "@/lib/api/gen/hooks/rewardsController/useGetPointsHistory"

const TIMEFRAMES = ["7d", "30d", "90d", "all"] as const
type Timeframe = (typeof TIMEFRAMES)[number]

const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  "7d": "7D",
  "30d": "30D",
  "90d": "90D",
  all: "ALL",
}

export function PointsChart() {
  const [timeframe, setTimeframe] = useState<Timeframe>("30d")
  const { data: historyData, isLoading } = useGetPointsHistory(
    { range: timeframe },
  )

  const data = useMemo(() => {
    if (!historyData?.points?.length) return []
    return historyData.points.map((p) => ({
      date: p.date,
      points: p.cumulative,
      earned: p.earned,
    }))
  }, [historyData])

  return (
    <div className="bg-card border border-border rounded-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-bold uppercase tracking-widest">
          Points History
        </p>
        <div className="flex gap-1">
          {TIMEFRAMES.map((tf) => (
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
              {TIMEFRAME_LABELS[tf]}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[200px] w-full">
        {isLoading ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            Loading...
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No points data yet — start trading to earn points!
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="pointsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D4FF2B" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#D4FF2B" stopOpacity={0.0} />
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
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#8C8C8C" }}
                tickLine={false}
                axisLine={false}
                domain={["auto", "auto"]}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)
                }
                width={44}
              />
              <Tooltip
                contentStyle={{
                  background: "#111111",
                  border: "1px solid #262626",
                  borderRadius: "4px",
                  fontSize: 12,
                }}
                labelFormatter={(l) => String(l)}
                formatter={(value) => [Number(value).toLocaleString(), "Total Points"]}
              />
              <Area
                type="monotone"
                dataKey="points"
                stroke="#D4FF2B"
                strokeWidth={1.5}
                fill="url(#pointsGrad)"
                dot={false}
                activeDot={{ r: 3, fill: "#D4FF2B" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
