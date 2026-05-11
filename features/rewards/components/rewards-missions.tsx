"use client"

import { Button } from "@/components/ui/button"
import { api } from "@/lib/api/client"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { MissionCard } from "./mission-card"
import type { Mission } from "@/lib/types"

export function RewardsMissions({
  missions,
}: {
  missions: Mission[]
}) {
  const queryClient = useQueryClient()
  const [claimingAll, setClaimingAll] = useState(false)

  const claimableCount = missions.filter((m) => m.completed && !m.claimed).length

  const handleClaimAll = async () => {
    setClaimingAll(true)
    try {
      await api.post('/api/v1/rewards/missions/claim-all', {})
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/rewards' }] })
    } catch (error) {
      console.error('Failed to claim all:', error)
    } finally {
      setClaimingAll(false)
    }
  }

  // Getting Started: onboarding category, hide when all complete
  const onboardingMissions = missions.filter((m) => m.category === "onboarding")
  const allOnboardingComplete = onboardingMissions.length > 0 && onboardingMissions.every((m) => m.completed)

  const dailyMissions = missions.filter((m) => m.type === "daily")
  const weeklyMissions = missions.filter((m) => m.type === "weekly")
  const monthlyMissions = missions.filter((m) => m.type === "monthly")

  // Achievements: one_time/challenge that are NOT onboarding
  const achievementMissions = missions.filter(
    (m) => (m.type === "one_time" || m.type === "challenge") && m.category !== "onboarding"
  )

  // Seasonal: time-limited missions
  const seasonalMissions = missions.filter((m) => m.type === "seasonal")

  return (
    <div className="space-y-8">
      {claimableCount > 0 && (
        <div className="flex justify-end">
          <Button
            variant="default"
            size="sm"
            onClick={handleClaimAll}
            disabled={claimingAll}
          >
            {claimingAll ? "Claiming..." : `Claim All (${claimableCount})`}
          </Button>
        </div>
      )}
      {onboardingMissions.length > 0 && !allOnboardingComplete && (
        <MissionSection
          title="Getting Started"
          subtitle={`${onboardingMissions.filter((m) => m.completed).length}/${onboardingMissions.length} completed`}
          missions={onboardingMissions}
        />
      )}
      {dailyMissions.length > 0 && (
        <MissionSection title="Daily Missions" missions={dailyMissions} />
      )}
      {weeklyMissions.length > 0 && (
        <MissionSection title="Weekly Challenges" missions={weeklyMissions} />
      )}
      {monthlyMissions.length > 0 && (
        <MissionSection title="Monthly Challenges" missions={monthlyMissions} />
      )}
      {achievementMissions.length > 0 && (
        <MissionSection title="Achievements" missions={achievementMissions} />
      )}
      {seasonalMissions.length > 0 && (
        <MissionSection title="Seasonal Events" missions={seasonalMissions} />
      )}
    </div>
  )
}

function MissionSection({
  title,
  subtitle,
  missions,
}: {
  title: string
  subtitle?: string
  missions: Mission[]
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          {title}
        </h3>
        {subtitle && (
          <span className="text-xs text-muted-foreground">{subtitle}</span>
        )}
      </div>
      <div className="space-y-2">
        {missions.map((mission) => (
          <MissionCard key={mission.id} mission={mission} />
        ))}
      </div>
    </div>
  )
}
