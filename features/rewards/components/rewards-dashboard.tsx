"use client"

import { TierBadge } from "./tier-badge"
import { StreakDisplay } from "./streak-display"
import { AccessKeyPanel } from "./access-key-panel"
import { ReferralRateCard } from "./referral-rate-card"
import { PointsChart } from "./points-chart"
import { formatUsd } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { RewardsData } from "@/lib/types"

const userTypeConfig: Record<string, { label: string; color: string }> = {
  general: { label: "General", color: "bg-secondary text-muted-foreground" },
  kol: { label: "KOL", color: "bg-primary/10 text-primary border-primary/20" },
  partner: { label: "Partner", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
}

export function RewardsDashboard({ data }: { data: RewardsData }) {
  const userType = userTypeConfig[data.userType ?? "general"] ?? userTypeConfig.general

  return (
    <div className="space-y-6">
      {/* Points overview */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-6 bg-card border border-border rounded-sm space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Current Points</p>
            {data.userType && data.userType !== "general" && (
              <Badge variant="outline" className={`text-[10px] font-semibold border ${userType.color}`}>
                {userType.label}
              </Badge>
            )}
          </div>
          <p className="text-4xl font-bold font-mono text-primary">
            {data.points.toLocaleString()}
          </p>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary/10 border border-primary/20 text-[11px] font-mono font-semibold text-primary">
              Beta Access <span className="text-primary/70">+50%</span> (x1.5)
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-success/10 border border-success/20 text-[11px] font-mono font-semibold text-success">
              Early Access <span className="text-success/70">+25%</span> (x1.25)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <TierBadge tier={data.tier} />
            <span className="text-xs text-muted-foreground">
              {data.nextTierPoints - data.points} pts to next tier
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${Math.min(100, data.tierProgress * 100)}%` }}
            />
          </div>
        </div>

        {data.referralRates && data.referralVolumeTier && (
          <ReferralRateCard
            rates={data.referralRates}
            volumeTier={data.referralVolumeTier}
          />
        )}
      </div>

      {/* Points History Chart */}
      <PointsChart />

      {/* Streak + Stats */}
      <div className="grid grid-cols-2 gap-4">
        <StreakDisplay streak={data.dailyStreak} />
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Volume", value: formatUsd(data.referralVolumeTier?.volume ?? 0) },
            { label: "Fees Saved", value: formatUsd(1_425) },
            { label: "Referral Earnings", value: formatUsd(data.referralEarnings) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3 bg-secondary border border-border rounded-sm text-center"
            >
              <p className="text-xs text-muted-foreground">{stat.label}</p>
              <p className="text-sm font-bold font-mono mt-1">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Access Key + Fee Tier */}
      <div className="grid grid-cols-2 gap-4">
        {data.accessKeyEarnProgress && data.accessKeyWeeklyCap && (
          <AccessKeyPanel
            keyCount={data.accessKeyCount ?? 0}
            earnProgress={data.accessKeyEarnProgress}
            weeklyCap={data.accessKeyWeeklyCap}
          />
        )}
        <div className="p-6 bg-card border border-border rounded-sm space-y-3">
          <p className="text-sm text-muted-foreground">Fee Tier</p>
          <p className="text-2xl font-bold font-mono">
            {(data.feeTier.discount * 100).toFixed(0)}%{" "}
            <span className="text-base text-muted-foreground font-normal font-sans">
              discount
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {data.feeTier.name} tier
            {data.feeTier.nextTier && data.feeTier.volumeNeeded ? (
              <> — trade {formatUsd(data.feeTier.volumeNeeded)} more for {data.feeTier.nextTier}</>
            ) : null}
          </p>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            {["Bronze", "Silver", "Gold", "Diamond"].map((t) => (
              <div
                key={t}
                className={`p-1.5 rounded-sm border ${
                  t === data.feeTier.name
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
