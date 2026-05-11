"use client"

import { useState, useEffect } from "react"
import { useFeatureTracking } from "@/hooks/use-feature-tracking"
import { useAuth } from "@/providers/auth-provider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChallengeCard } from "@/features/events/components/challenge-card"
import { MissionCard } from "@/features/events/components/mission-card"
import { useGetChallenges } from "@/lib/api/gen/hooks/rewardsController"
import { useGetRewards } from "@/lib/api/gen/hooks/rewardsController"
import type { Challenge, Mission } from "@/lib/types"
import { Clock, Loader2, Zap, Lock } from "lucide-react"

const now = Date.now()
const DAY = 86400000

const pastChallenges: Challenge[] = [
  {
    id: "past-ch-1",
    title: "Genesis Trading Sprint",
    description: "Highest PnL across any market in 72 hours. $25,000 prize pool split among top 20.",
    reward: 25000,
    rewardType: "usd",
    progress: 847,
    target: 847,
    endsAt: new Date(now - 3 * DAY).toISOString(),
    participants: 2847,
    difficulty: "hard",
  },
  {
    id: "past-ch-2",
    title: "Fed Rate Prediction Mastery",
    description: "Correctly predict 5 consecutive Fed rate decisions. Exclusive NFT badge + 50,000 pts.",
    reward: 50000,
    rewardType: "points",
    progress: 312,
    target: 312,
    endsAt: new Date(now - 7 * DAY).toISOString(),
    participants: 1853,
    difficulty: "medium",
  },
  {
    id: "past-ch-3",
    title: "Crypto ETF Sweep",
    description: "Trade every crypto ETF approval market. Bonus multiplier on winning positions.",
    reward: 15000,
    rewardType: "usd",
    progress: 1203,
    target: 1203,
    endsAt: new Date(now - 14 * DAY).toISOString(),
    participants: 4102,
    difficulty: "easy",
  },
  {
    id: "past-ch-4",
    title: "World Cup 2026 Bracket Challenge",
    description: "Predict the full knockout stage bracket. $100,000 prize pool. Perfect bracket wins 10x.",
    reward: 100000,
    rewardType: "usd",
    progress: 5621,
    target: 5621,
    endsAt: new Date(now - 21 * DAY).toISOString(),
    participants: 5621,
    difficulty: "hard",
  },
]

const pastMissions: Mission[] = [
  {
    id: "past-m-1",
    title: "Place your first trade of the day",
    description: "Open any position to start your daily streak.",
    reward: 150,
    progress: 5,
    target: 5,
    completed: true,
    claimed: true,
    type: "daily",
    icon: "target",
  },
  {
    id: "past-m-2",
    title: "Trade 3 different markets",
    description: "Diversify across at least 3 distinct markets.",
    reward: 300,
    progress: 3,
    target: 3,
    completed: true,
    claimed: true,
    type: "daily",
    icon: "shuffle",
  },
  {
    id: "past-m-3",
    title: "Reach $500 in daily volume",
    description: "Generate $500 in total trading volume today.",
    reward: 500,
    progress: 500,
    target: 500,
    completed: true,
    claimed: true,
    type: "daily",
    icon: "bar-chart",
  },
  {
    id: "past-m-4",
    title: "Win a trade on a political market",
    description: "Close a winning position in any politics category market.",
    reward: 200,
    progress: 1,
    target: 1,
    completed: true,
    claimed: true,
    type: "daily",
    icon: "flag",
  },
  {
    id: "past-m-5",
    title: "Share a trade to the leaderboard",
    description: "Post one of your winning trades publicly.",
    reward: 100,
    progress: 1,
    target: 1,
    completed: true,
    claimed: false,
    type: "daily",
    icon: "share",
  },
]

export default function EventsPage() {
  const { isAuthenticated } = useAuth()
  useFeatureTracking("events_view", isAuthenticated)
  const { data: rewardsData, isLoading: rewardsLoading } = useGetRewards()
  const { data: challengesData, isLoading: challengesLoading } = useGetChallenges()

  const [timeLeft, setTimeLeft] = useState("")

  useEffect(() => {
    function update() {
      const target = new Date("2026-05-15T12:00:00Z").getTime()
      const diff = target - Date.now()
      if (diff <= 0) {
        setTimeLeft("Launching now")
        return
      }
      const d = Math.floor(diff / 86400000)
      const h = Math.floor((diff % 86400000) / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setTimeLeft(`${d}d ${h}h ${m}m ${s}s`)
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6 relative">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold">Events</h1>
        <p className="text-sm text-muted-foreground">
          Multi-outcome event groups, challenges, and daily missions
        </p>
      </div>

      {/* Blurred past events + Coming Soon overlay */}
      <div className="relative">
        {/* Blurred content layer */}
        <div className="blur-[6px] select-none pointer-events-none opacity-50">
          <Tabs defaultValue="challenges">
            <TabsList variant="line">
              <TabsTrigger value="challenges">Challenges</TabsTrigger>
              <TabsTrigger value="missions">Daily Missions</TabsTrigger>
            </TabsList>

            <TabsContent value="challenges" className="pt-4">
              {challengesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {pastChallenges.map((challenge) => (
                    <ChallengeCard key={challenge.id} challenge={challenge} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="missions" className="pt-4">
              {rewardsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Yesterday &middot; Expired
                  </div>
                  <div className="space-y-2 max-w-2xl">
                    {pastMissions.map((mission) => (
                      <MissionCard key={mission.id} mission={mission} />
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Coming Soon overlay */}
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center text-center max-w-md mx-auto p-10 rounded-sm border border-primary/20 bg-card/90 backdrop-blur-sm shadow-[0_0_60px_rgba(212,255,43,0.08)]">
            {/* Icon */}
            <div className="h-14 w-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-5">
              <Lock className="h-6 w-6 text-primary" />
            </div>

            {/* Title */}
            <h2 className="text-xl font-bold mb-2">Events Coming Soon</h2>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              Challenges and daily missions are launching soon. Join the waitlist
              to secure your spot and earn early-adopter rewards.
            </p>

            {/* Countdown */}
            <div className="w-full p-4 rounded-sm bg-secondary/50 border border-border mb-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Launch Countdown
              </p>
              <p className="text-2xl font-mono font-bold text-primary tabular-nums">
                {timeLeft || "..."}
              </p>
            </div>

            {/* FOMO stats */}
            <div className="grid grid-cols-3 gap-4 w-full mb-6">
              <div className="text-center">
                <p className="text-lg font-bold text-primary font-mono tabular-nums">
                  12,847
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  On Waitlist
                </p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-primary font-mono tabular-nums">
                  500
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Early Spots Left
                </p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-success font-mono tabular-nums">
                  $142K
                </p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Earned Last Month
                </p>
              </div>
            </div>

            {/* Past earnings callout */}
            <div className="w-full p-3 rounded-sm bg-success/5 border border-success/10 mb-5">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="h-3.5 w-3.5 text-success" />
                <p className="text-xs font-semibold text-success">Past Winners</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Top traders earned <span className="text-success font-mono">$25,000</span> in the
                Genesis Sprint. The Fed Rate challenge paid out{" "}
                <span className="text-success font-mono">5M</span> points across 312 winners.
              </p>
            </div>

            {/* CTA */}
            <button
              disabled
              className="w-full py-2.5 rounded-sm bg-primary/20 text-primary/60 text-sm font-semibold cursor-not-allowed"
            >
              Waitlist Closed &middot; Launching Soon
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
