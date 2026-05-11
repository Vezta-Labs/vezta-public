"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Trophy, Medal, Crown, ChevronLeft, ChevronRight, Flame } from "lucide-react"
import { TierBadge } from "./tier-badge"
import { cn, shortenAddress } from "@/lib/utils"
import type { RewardTier } from "@/lib/types"

export interface LeaderboardEntry {
  rank: number
  address: string
  displayName: string | null
  avatarUrl: string | null
  totalPoints: number
  tier: RewardTier
  currentStreak: number
}

interface RewardsLeaderboardProps {
  entries: LeaderboardEntry[]
  totalCount: number
  myRank: number | null
  myPoints: number | null
  isLoading?: boolean
  onSearch?: (query: string) => void
  onPageChange?: (offset: number) => void
  currentOffset?: number
  pageSize?: number
}

function RankIcon({ rank }: { rank: number }) {
  if (rank === 1) return <Crown className="h-5 w-5 text-yellow-400" />
  if (rank === 2) return <Medal className="h-5 w-5 text-gray-300" />
  if (rank === 3) return <Medal className="h-5 w-5 text-orange-400" />
  return <span className="text-sm font-mono text-muted-foreground w-5 text-center">{rank}</span>
}

export function RewardsLeaderboard({
  entries,
  totalCount,
  myRank,
  myPoints,
  isLoading,
  onSearch,
  onPageChange,
  currentOffset = 0,
  pageSize = 50,
}: RewardsLeaderboardProps) {
  const [searchValue, setSearchValue] = useState("")
  const currentPage = Math.floor(currentOffset / pageSize) + 1
  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="space-y-6">
      {/* My Rank Banner */}
      {myRank !== null && myPoints !== null && (
        <div className="bg-primary/5 border border-primary/20 rounded-sm p-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-sm bg-primary/10 flex items-center justify-center">
              <Trophy className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Your Rank</p>
              <p className="text-2xl font-bold font-mono text-primary">#{myRank}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Your Points</p>
            <p className="text-2xl font-bold font-mono">{myPoints.toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or address..."
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value)
            onSearch?.(e.target.value)
          }}
          className="pl-9 bg-secondary border-border h-10"
        />
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-sm overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[60px_1fr_120px_100px_80px] gap-4 px-5 py-3 border-b border-border bg-secondary/50">
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Rank</span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">User</span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground text-right">Points</span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground text-center">Tier</span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground text-right">Streak</span>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">Loading leaderboard...</p>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-16 text-center">
            <Trophy className="h-8 w-8 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No entries found</p>
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.address}
              className={cn(
                "grid grid-cols-[60px_1fr_120px_100px_80px] gap-4 px-5 py-3.5 border-b border-border/50 items-center transition-colors hover:bg-secondary/30",
                myRank === entry.rank && "bg-primary/5 border-primary/20"
              )}
            >
              {/* Rank */}
              <div className="flex items-center justify-center">
                <RankIcon rank={entry.rank} />
              </div>

              {/* User */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-8 w-8 shrink-0 rounded-full bg-secondary border border-border flex items-center justify-center overflow-hidden">
                  {entry.avatarUrl ? (
                    <img src={entry.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold text-muted-foreground">
                      {(entry.displayName?.[0] ?? entry.address[2])?.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {entry.displayName || shortenAddress(entry.address)}
                  </p>
                  {entry.displayName && (
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {shortenAddress(entry.address)}
                    </p>
                  )}
                </div>
              </div>

              {/* Points */}
              <div className="text-right">
                <span className="text-sm font-bold font-mono">{entry.totalPoints.toLocaleString()}</span>
              </div>

              {/* Tier */}
              <div className="flex justify-center">
                <TierBadge tier={entry.tier} />
              </div>

              {/* Streak */}
              <div className="flex items-center justify-end gap-1">
                {entry.currentStreak > 0 && (
                  <>
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                    <span className="text-sm font-mono font-medium">{entry.currentStreak}d</span>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {totalCount.toLocaleString()} users ranked
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="h-8 border border-border"
              disabled={currentPage === 1}
              onClick={() => onPageChange?.(Math.max(0, currentOffset - pageSize))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-xs font-medium text-muted-foreground px-2">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 border border-border"
              disabled={currentPage === totalPages}
              onClick={() => onPageChange?.(currentOffset + pageSize)}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
