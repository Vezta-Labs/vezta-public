"use client"

import { cn } from "@/lib/utils"
import type { ReferralRates } from "@/lib/types"

interface ReferralRateCardProps {
  rates: ReferralRates
  volumeTier: { tier: number; volume: number; nextTierAt: number | null }
}

const tierLabels: Record<number, string> = {
  1: "Tier 1",
  2: "Tier 2",
  3: "Tier 3",
}

const tierThresholds: Record<number, string> = {
  1: "$0 - $10k",
  2: "$10k - $100k",
  3: "$100k+",
}

export function ReferralRateCard({ rates, volumeTier }: ReferralRateCardProps) {
  const tierProgressPct = volumeTier.nextTierAt
    ? Math.min((volumeTier.volume / volumeTier.nextTierAt) * 100, 100)
    : 100

  return (
    <div className="p-6 bg-card border border-border rounded-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-widest">Referral Rates</h3>
        <span className="text-xs font-mono px-2 py-0.5 rounded-sm bg-primary/10 border border-primary/20 text-primary font-semibold">
          {tierLabels[volumeTier.tier] ?? `Tier ${volumeTier.tier}`}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Layer 1", rate: rates.layer1, description: "Direct" },
          { label: "Layer 2", rate: rates.layer2, description: "Indirect" },
          { label: "Layer 3", rate: rates.layer3, description: "3rd Degree" },
        ].map((item) => (
          <div key={item.label} className="text-center p-3 bg-secondary rounded-sm">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="text-lg font-bold font-mono text-primary">
              {(item.rate * 100).toFixed(0)}%
            </p>
            <p className="text-[10px] text-muted-foreground">{item.description}</p>
          </div>
        ))}
      </div>

      {/* Volume tier progress */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((t) => (
            <div
              key={t}
              className={cn(
                "flex-1 text-center py-1 rounded-sm text-[10px] font-semibold border",
                t === volumeTier.tier
                  ? "border-primary bg-primary/10 text-primary"
                  : t < volumeTier.tier
                    ? "border-border bg-secondary text-foreground"
                    : "border-border text-muted-foreground"
              )}
            >
              {tierThresholds[t]}
            </div>
          ))}
        </div>
        {volumeTier.nextTierAt && (
          <div className="space-y-1">
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground text-right font-mono">
              ${volumeTier.volume.toLocaleString()} / ${volumeTier.nextTierAt.toLocaleString()}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
