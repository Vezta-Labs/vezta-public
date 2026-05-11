"use client"

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { generateProbabilityTimeSeries } from "@/lib/mock"
import { shortenLabels } from "@/lib/utils"
import type { EventOutcome } from "@/lib/types"

export function EventChart({ outcomes }: { outcomes: EventOutcome[] }) {
  // Build short labels by stripping common prefix/suffix
  const shortLabels = shortenLabels(
    outcomes.map(o => o.outcomeName ?? o.title)
  )

  // Generate chart data for each outcome
  const points = 60
  const chartData = Array.from({ length: points }, (_, i) => {
    const entry: Record<string, number> = { index: i }
    outcomes.forEach((outcome, oi) => {
      const series = generateProbabilityTimeSeries(
        outcome.probability,
        0.02,
        points,
        parseInt(outcome.id.replace(/\D/g, ""), 10) || oi + 100
      )
      entry[shortLabels[oi]] = series[i]
    })
    return entry
  })

  return (
    <div className="bg-card border border-border rounded-sm p-4">
      <h3 className="text-sm font-semibold mb-4">Probability Over Time</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
          <XAxis
            dataKey="index"
            tick={false}
            stroke="#262626"
          />
          <YAxis
            domain={[0, 1]}
            tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
            tick={{ fill: "#8C8C8C", fontSize: 11 }}
            stroke="#262626"
            width={45}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111111",
              border: "1px solid #262626",
              borderRadius: "4px",
              fontSize: "12px",
            }}
            formatter={(value) => [
              `${(Number(value) * 100).toFixed(1)}%`,
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", color: "#8C8C8C" }}
          />
          {outcomes.map((outcome, oi) => (
            <Line
              key={outcome.id}
              type="monotone"
              dataKey={shortLabels[oi]}
              stroke={outcome.color}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
