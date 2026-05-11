"use client"

import { useState, useCallback } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RewardsDashboard } from "@/features/rewards/components/rewards-dashboard"
import { RewardsMissions } from "@/features/rewards/components/rewards-missions"
import { RewardsInvite } from "@/features/rewards/components/rewards-invite"
import { RewardsLeaderboard } from "@/features/rewards/components/rewards-leaderboard"
import { TierBadge } from "@/features/rewards/components/tier-badge"
import { StreakDisplay } from "@/features/rewards/components/streak-display"
import { RewardsSkeleton } from "@/features/rewards/components/rewards-skeleton"
import { useGetRewards } from "@/lib/api/gen/hooks/rewardsController/useGetRewards"
import { useGetReferrals } from "@/lib/api/gen/hooks/rewardsController/useGetReferrals"
import { useGetReferralTree } from "@/lib/api/gen/hooks/rewardsController/useGetReferralTree"
import { usePointsLeaderboard } from "@/features/rewards/hooks/use-points-leaderboard"
import { useQueryClient } from "@tanstack/react-query"
import { getReferralsQueryKey } from "@/lib/api/gen/hooks/rewardsController/useGetReferrals"
import type { GetRewardsResponseDto } from "@/lib/api/gen/models/GetRewardsResponseDto"
import type { GetReferralsResponseDto } from "@/lib/api/gen/models/GetReferralsResponseDto"
import type { RewardsData, ReferralUser, RewardTier, ReferralTree, Mission } from "@/lib/types"

function mapApiRewards(api: GetRewardsResponseDto): RewardsData {
  return {
    points: api.points,
    tier: api.tier as RewardTier,
    tierProgress: api.tierProgress,
    nextTierPoints: (api.nextTierPoints as unknown as number) ?? 0,
    referralCode: api.referralCode,
    referralCount: api.referralCount,
    referralEarnings: api.referralEarnings,
    dailyStreak: api.dailyStreak,
    currentStreak: api.currentStreak,
    longestStreak: api.longestStreak,
    streakMilestones: api.streakMilestones,
    feeTier: {
      name: api.feeTier?.name ?? "Bronze",
      discount: api.feeTier?.discount ?? 0,
      feeRate: api.feeTier?.feeRate ?? 0.0095,
      nextTier: (api.feeTier?.nextTier as unknown as string) ?? "",
      volumeNeeded: (api.feeTier?.volumeNeeded as unknown as number) ?? 0,
    },
    missions: (api.missions ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      reward: m.reward,
      progress: m.progress,
      target: m.target,
      completed: m.completed,
      claimed: m.claimed ?? false,
      type: m.type as Mission["type"],
      icon: m.icon,
      category: (m.category as Mission["category"]) ?? null,
      startsAt: m.startsAt ? String(m.startsAt) : null,
      endsAt: m.endsAt ? String(m.endsAt) : null,
    })),
    accessKeyCount: api.accessKeyCount,
    userType: api.userType,
    referralRates: api.referralRates,
    referralVolumeTier: {
      tier: api.referralVolumeTier?.tier ?? 1,
      volume: api.referralVolumeTier?.volume ?? 0,
      nextTierAt: (api.referralVolumeTier?.nextTierAt as unknown as number) ?? null,
    },
    accessKeyEarnProgress: api.accessKeyEarnProgress,
    accessKeyWeeklyCap: api.accessKeyWeeklyCap,
  }
}

function mapApiReferrals(api: GetReferralsResponseDto): { users: ReferralUser[]; customCode: string | null; referralRates: RewardsData["referralRates"] } {
  return {
    users: api.referrals.map((r) => ({
      address: r.address,
      displayName: (r.displayName as unknown as string) ?? "",
      joinedAt: r.joinedAt,
      volume: parseFloat(r.tradingVolume),
      feesGenerated: parseFloat(r.feesEarned),
      layer: r.layer,
      status: r.status,
    })),
    customCode: (api.customCode as unknown as string) ?? null,
    referralRates: api.referralRates,
  }
}

export default function RewardsPage() {
  const { data: rawRewards, isLoading: rewardsLoading } = useGetRewards()
  const { data: rawReferrals, isLoading: referralsLoading } = useGetReferrals()
  const { data: rawTree } = useGetReferralTree()
  const queryClient = useQueryClient()

  // Leaderboard state
  const [lbOffset, setLbOffset] = useState(0)
  const [lbSearch, setLbSearch] = useState("")
  const [lbSearchDebounced, setLbSearchDebounced] = useState("")
  const { data: leaderboardData, isLoading: lbLoading } = usePointsLeaderboard({
    limit: 50,
    offset: lbOffset,
    search: lbSearchDebounced || undefined,
  })

  const handleLbSearch = useCallback((value: string) => {
    setLbSearch(value)
    setLbOffset(0)
    // Simple debounce via setTimeout
    const timer = setTimeout(() => setLbSearchDebounced(value), 300)
    return () => clearTimeout(timer)
  }, [])

  const rewards: RewardsData = rawRewards ? mapApiRewards(rawRewards) : {
    points: 0,
    tier: 'bronze' as RewardTier,
    tierProgress: 0,
    nextTierPoints: 5000,
    referralCode: '',
    referralCount: 0,
    referralEarnings: 0,
    dailyStreak: 0,
    currentStreak: 0,
    longestStreak: 0,
    streakMilestones: [3, 7, 14, 30],
    feeTier: { name: 'Bronze', discount: 0, feeRate: 0.0095, nextTier: 'Silver', volumeNeeded: 10000 },
    missions: [],
    accessKeyCount: 0,
    userType: 'general',
    referralRates: { layer1: 0.20, layer2: 0.03, layer3: 0.02 },
    referralVolumeTier: { tier: 1, volume: 0, nextTierAt: 10000 },
    accessKeyEarnProgress: { currentVolume: 0, nextKeyAt: 50 },
    accessKeyWeeklyCap: { earned: 0, max: 1 },
  }
  const mappedReferrals = rawReferrals ? mapApiReferrals(rawReferrals) : null
  const referralUsers = mappedReferrals?.users ?? []
  const customCode = mappedReferrals?.customCode ?? null
  const referralRates = mappedReferrals?.referralRates ?? rewards.referralRates
  const referralTree = rawTree ? (rawTree as unknown as ReferralTree) : undefined

  const isLoading = rewardsLoading && referralsLoading

  if (isLoading) {
    return <RewardsSkeleton />
  }

  return (
    <div className="w-full min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
      {/* Title section */}
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight uppercase italic">Rewards & Referrals</h1>
          <p className="text-sm text-muted-foreground font-medium mt-1">
            Earn points, complete missions, and climb the tiers.
          </p>
        </div>

        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList variant="line" className="w-full justify-start border-b border-border h-12 bg-transparent p-0 gap-8">
            <TabsTrigger value="dashboard" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-sm font-bold uppercase tracking-widest">Dashboard</TabsTrigger>
            <TabsTrigger value="missions" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-sm font-bold uppercase tracking-widest">Missions</TabsTrigger>
            <TabsTrigger value="invite" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-sm font-bold uppercase tracking-widest">Invite</TabsTrigger>
            <TabsTrigger value="leaderboard" className="px-0 h-full data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none text-sm font-bold uppercase tracking-widest">Leaderboard</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              {/* Main content (8 cols) */}
              <div className="col-span-1 lg:col-span-8 space-y-6 lg:space-y-8">
                <RewardsDashboard data={rewards} />
                <div className="bg-card border border-border rounded-sm p-6">
                  <h3 className="text-lg font-bold uppercase tracking-wider mb-6">Active Missions</h3>
                  <RewardsMissions missions={rewards.missions.slice(0, 3)} />
                </div>
              </div>

              {/* Sidebar (4 cols) */}
              <div className="col-span-1 lg:col-span-4 space-y-6">
                <div className="bg-card border border-border rounded-sm p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-widest">Your Tier</h3>
                    <TierBadge tier={rewards.tier} />
                  </div>
                  <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${Math.min(100, rewards.tierProgress * 100)}%` }} />
                  </div>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {(rewards.nextTierPoints - rewards.points).toLocaleString()} pts to next tier
                  </p>
                </div>

                <div className="bg-card border border-border rounded-sm p-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Daily Streak</h3>
                  <StreakDisplay streak={rewards.dailyStreak} />
                </div>

                <div className="bg-primary/5 border border-primary/20 rounded-sm p-6 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Invite Friends</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Earn up to {rewards.referralRates ? `${(rewards.referralRates.layer1 * 100).toFixed(0)}%` : "20%"} of their trading fees across 3 layers.
                  </p>
                  <RewardsInvite
                    data={rewards}
                    referralUsers={referralUsers.slice(0, 3)}
                    referralRates={referralRates}
                    customCode={customCode}
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="missions" className="pt-8">
            <div className="max-w-4xl mx-auto">
              <RewardsMissions missions={rewards.missions} />
            </div>
          </TabsContent>

          <TabsContent value="invite" className="pt-8">
            <div className="max-w-4xl mx-auto">
              <RewardsInvite
                data={rewards}
                referralUsers={referralUsers}
                referralRates={referralRates}
                customCode={customCode}
                referralTree={referralTree}
                onCustomCodeUpdated={() => {
                  queryClient.invalidateQueries({ queryKey: getReferralsQueryKey() })
                }}
              />
            </div>
          </TabsContent>

          <TabsContent value="leaderboard" className="pt-8">
            <div className="max-w-4xl mx-auto">
              <RewardsLeaderboard
                entries={leaderboardData?.entries ?? []}
                totalCount={leaderboardData?.totalCount ?? 0}
                myRank={leaderboardData?.myRank ?? null}
                myPoints={leaderboardData?.myPoints ?? null}
                isLoading={lbLoading}
                onSearch={handleLbSearch}
                onPageChange={setLbOffset}
                currentOffset={lbOffset}
                pageSize={50}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>

    </div>
  )
}
