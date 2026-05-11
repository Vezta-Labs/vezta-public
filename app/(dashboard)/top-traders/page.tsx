"use client"

import { useState, useMemo, useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  LeaderboardFilters,
  type LeaderboardTimeFilter,
  type LeaderboardTabValue,
  type LeaderboardCategoryFilter,
} from "@/features/social/components/leaderboard-filters"
import { LeaderboardTable, type SortField, type LeaderboardTraderItem } from "@/features/social/components/leaderboard-table"
import { BiggestWins } from "@/features/social/components/biggest-wins"
import { KalshiLeaderboardColumns } from "@/features/social/components/kalshi-leaderboard-columns"
import { useGetLeaderboard } from "@/lib/api/gen/hooks/leaderboardController/useGetLeaderboard"
import type { GetLeaderboardQueryParamsCategoryEnumKey } from "@/lib/api/gen/models/GetLeaderboard"
import type { LeaderboardTrader } from "@/lib/types/leaderboard"
import { CopyTradeConfigModal } from "@/features/social/components/copy-trade-config-modal"
import { TraderProfileModal } from "@/features/overlays/components/trader-profile-modal"
import { CreateListModal } from "@/features/social/components/create-list/create-list-modal"
import { LeaderboardTableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"
import { useTrackWallet } from "@/hooks/use-track-wallet"
import { useAuth } from "@/providers/auth-provider"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Crosshair } from "lucide-react"

const PERIOD_MAP: Record<LeaderboardTimeFilter, "1D" | "7D" | "30D" | "ALL"> = {
  today: "1D",
  weekly: "7D",
  monthly: "30D",
  all: "ALL",
}

/** Map Vezta time filter → Kalshi social leaderboard time period enum */
const KALSHI_PERIOD_MAP: Record<LeaderboardTimeFilter, "daily" | "weekly" | "monthly" | "all_time"> = {
  today: "daily",
  weekly: "weekly",
  monthly: "monthly",
  all: "all_time",
}

const CATEGORY_MAP: Record<LeaderboardCategoryFilter, string> = {
  all: "OVERALL",
  sports: "SPORTS",
  crypto: "CRYPTO",
  politics: "POLITICS",
  finance: "FINANCE",
  culture: "CULTURE",
  tech: "TECH",
  economics: "ECONOMICS",
  weather: "WEATHER",
  mentions: "MENTIONS",
}

/** Maps table sort field to backend sort enum value */
const SORT_API_MAP: Record<SortField, string> = {
  pnl: "pnl",
  roi: "roi",
  winRate: "winrate",
  volume: "volume",
  avgEntry: "avgEntry",
  avgTrade: "avgTrade",
  sharpeRatio: "sharpeRatio",
  trades: "tradeCount",
}

export default function LeaderboardPage() {
  const router = useRouter()
  const didReadParams = useRef(false)

  const [activeTab, setActiveTab] = useState<LeaderboardTabValue>("global")
  const [sortField, setSortField] = useState<SortField>("pnl")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [timeFilter, setTimeFilter] = useState<LeaderboardTimeFilter>("monthly")
  const [source, setSource] = useState<"polymarket" | "kalshi">("polymarket")
  const [category, setCategory] = useState<LeaderboardCategoryFilter>("all")
  const [search, setSearch] = useState("")
  const [copyTradeOpen, setCopyTradeOpen] = useState(false)
  const [createListOpen, setCreateListOpen] = useState(false)
  const [traderProfileOpen, setTraderProfileOpen] = useState(false)
  const [selectedTraderAddress, setSelectedTraderAddress] = useState<string | undefined>()
  const [selectedTraderPlatform, setSelectedTraderPlatform] = useState<'polymarket' | 'kalshi'>('polymarket')
  const [selectedKalshiNickname, setSelectedKalshiNickname] = useState<string | undefined>()
  const [displayCount, setDisplayCount] = useState(20)
  const [narrowPanel, setNarrowPanel] = useState<"leaderboard" | "biggest-wins">("leaderboard")

  // Read ?profile= or ?kalshi= query params on initial page load (shared links)
  useEffect(() => {
    if (didReadParams.current) return
    didReadParams.current = true
    const params = new URLSearchParams(window.location.search)
    const profileParam = params.get("profile")
    const kalshiParam = params.get("kalshi")
    if (profileParam) {
      setSelectedTraderPlatform("polymarket")
      setSelectedKalshiNickname(undefined)
      setSelectedTraderAddress(profileParam)
      setTraderProfileOpen(true)
    } else if (kalshiParam) {
      setSelectedTraderPlatform("kalshi")
      setSelectedKalshiNickname(kalshiParam)
      setSelectedTraderAddress(undefined)
      setTraderProfileOpen(true)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const { trackedAddresses, toggleTrack } = useTrackWallet()
  const { isAuthenticated, user } = useAuth()

  const handleSortChange = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === "desc" ? "asc" : "desc"))
        return prev
      }
      setSortDirection("desc")
      return field
    })
  }, [])

  const apiTab = activeTab === "kol" ? "kol" : "global"

  const { data, isLoading, error, refetch } = useGetLeaderboard({
    tab: apiTab as "kol" | "global",
    period: PERIOD_MAP[timeFilter],
    sort: SORT_API_MAP[sortField] as any,
    sortDirection: sortDirection as any,
    search: search.trim() || undefined,
    limit: 100,
    category: CATEGORY_MAP[category] as GetLeaderboardQueryParamsCategoryEnumKey,
    source: (activeTab === "global" ? source : "polymarket") as any,
  } as any)

  const allTraders: LeaderboardTrader[] = useMemo(() => {
    return (data?.traders ?? []).map((t) => ({
      rank: t.rank,
      address: t.address,
      displayName: t.displayName,
      avatarUrl: t.avatarUrl ? String(t.avatarUrl) : `/api/avatar/${t.address}`,
      pnl: t.pnl,
      roi: t.roi,
      winRate: t.winRate,
      volume: t.volume,
      trades: t.tradeCount,
      bestTrade: t.sparklineData?.length ? Math.max(...(t.sparklineData as number[])) : Math.round(t.pnl * 0.3),
      streak: t.streak,
      sparklineData: (t.sparklineData as number[]) ?? [],
      xUsername: (t as any).xUsername ?? null,
      verified: (t as any).verified ?? false,
      avgEntry: (t as any).avgEntry ?? 0,
      avgTrade: (t as any).avgTrade ?? 0,
      sharpeRatio: (t as any).sharpeRatio ?? 0,
    }))
  }, [data])

  const filteredTraders = useMemo(() => {
    if (activeTab === "tracked") {
      return allTraders.filter((t) => trackedAddresses.has(t.address.toLowerCase()))
    }
    if (activeTab === "wallets" && user?.walletAddress) {
      return allTraders.filter((t) => t.address.toLowerCase() === user.walletAddress.toLowerCase())
    }
    return allTraders
  }, [allTraders, activeTab, trackedAddresses, user?.walletAddress])

  const displayedTraders = filteredTraders.slice(0, displayCount)
  const hasMore = filteredTraders.length > displayCount

  const handleLoadMore = () => setDisplayCount((prev) => prev + 20)

  const handleTraderClick = (trader: LeaderboardTraderItem) => {
    setSelectedTraderPlatform('polymarket')
    setSelectedKalshiNickname(undefined)
    setSelectedTraderAddress(trader.address)
    setTraderProfileOpen(true)
    router.replace(`/top-traders?profile=${trader.address}`, { scroll: false })
  }

  const handleKalshiTraderClick = (nickname: string) => {
    setSelectedTraderPlatform('kalshi')
    setSelectedKalshiNickname(nickname)
    setSelectedTraderAddress(undefined)
    setTraderProfileOpen(true)
    router.replace(`/top-traders?kalshi=${encodeURIComponent(nickname)}`, { scroll: false })
  }

  const handleCopyTradeClick = (address: string) => {
    setSelectedTraderAddress(address)
    setCopyTradeOpen(true)
  }

  const isAuthTab = activeTab === "wallets" || activeTab === "tracked"
  const showAuthPrompt = isAuthTab && !isAuthenticated
  const isKalshiView = activeTab === "kalshi" || (activeTab === "global" && source === "kalshi")

  const leaderboardPanel = showAuthPrompt ? (
    <div className="max-w-[400px] mx-auto text-center py-20">
      <p className="text-muted-foreground text-sm">
        {activeTab === "wallets"
          ? "Connect your wallet to see your trading stats."
          : "Connect your wallet to see traders you're tracking."}
      </p>
    </div>
  ) : isLoading ? (
    <div className="w-full">
      <LeaderboardTableSkeleton rows={10} />
    </div>
  ) : error ? (
    <div className="max-w-[400px] mx-auto">
      <ErrorConnection
        title="Data Unavailable"
        message="Unable to load leaderboard data. Please try again."
        onRetry={() => refetch()}
      />
    </div>
  ) : isAuthTab && displayedTraders.length === 0 ? (
    <div className="max-w-[400px] mx-auto text-center py-20">
      <p className="text-muted-foreground text-sm">
        {activeTab === "wallets"
          ? "No trading stats found for your wallet yet."
          : "You haven't tracked any traders yet."}
      </p>
    </div>
  ) : (
    <LeaderboardTable
      traders={displayedTraders}
      sortField={sortField}
      sortDirection={sortDirection}
      onSortChange={handleSortChange}
      onTraderClick={handleTraderClick}
      onCopyTradeClick={handleCopyTradeClick}
      onFavoriteClick={(address) => {
        const trader = allTraders.find((t) => t.address === address)
        toggleTrack(address, trader?.displayName)
      }}
      favorites={trackedAddresses}
      onLoadMore={handleLoadMore}
      hasMore={hasMore}
    />
  )

  const biggestWinsPanel = (
    <BiggestWins
      period={timeFilter}
      onTraderClick={(address) => {
        setSelectedTraderPlatform('polymarket')
        setSelectedTraderAddress(address)
        setTraderProfileOpen(true)
        router.replace(`/top-traders?profile=${address}`, { scroll: false })
      }}
    />
  )

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background">
      {/* Stays under the app navbar; sticks to top of <main> while the table scrolls */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/95 shadow-sm backdrop-blur-sm">
        <LeaderboardFilters
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab)
            setDisplayCount(20)
            setSearch("")
          }}
          timeFilter={timeFilter}
          onTimeFilterChange={setTimeFilter}
          category={category}
          onCategoryChange={(cat) => {
            setCategory(cat)
            setDisplayCount(20)
          }}
          search={search}
          onSearchChange={setSearch}
          source={source}
          onSourceChange={setSource}
          rightSlot={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateListOpen(true)}
              className="shrink-0 gap-1.5 border-primary text-xs text-primary hover:bg-primary/10"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Track Wallets
            </Button>
          }
        />
      </div>

      {/* Scrolls with <main>; filters remain visible (sticky) */}
      <div className="@container min-w-0 px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
        {isKalshiView ? (
          /* Kalshi view: 3-column leaderboard (Profit / Volume / Predictions) — full width, no BiggestWins panel */
          <KalshiLeaderboardColumns
            timePeriod={KALSHI_PERIOD_MAP[timeFilter]}
            category={category}
            onTraderClick={handleKalshiTraderClick}
          />
        ) : showAuthPrompt ? (
          leaderboardPanel
        ) : (
          <>
            {/* Wide: narrower table column + wider Biggest wins (~380–420px) */}
            <div className="hidden @6xl:flex flex-row items-start gap-5 lg:gap-6">
              <div className="min-w-0 flex-1 flex flex-col gap-0">{leaderboardPanel}</div>
              <div className="w-[380px] shrink-0 xl:w-[420px]">{biggestWinsPanel}</div>
            </div>

            {/* Narrow container: tabbed switch between leaderboard and biggest wins */}
            <Tabs
              value={narrowPanel}
              onValueChange={(v) => setNarrowPanel(v as "leaderboard" | "biggest-wins")}
              className="@6xl:hidden"
            >
              <TabsList className="h-8 w-full max-w-md p-0.5">
                <TabsTrigger value="leaderboard" className="px-2 py-0 text-xs font-medium">
                  Leaderboard
                </TabsTrigger>
                <TabsTrigger value="biggest-wins" className="px-2 py-0 text-xs font-medium">
                  Biggest Wins
                </TabsTrigger>
              </TabsList>
              <TabsContent value="leaderboard" className="mt-2">
                {leaderboardPanel}
              </TabsContent>
              <TabsContent value="biggest-wins" className="mt-2">
                {biggestWinsPanel}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      <CopyTradeConfigModal 
        open={copyTradeOpen} 
        onOpenChange={setCopyTradeOpen}
        prefillWallet={selectedTraderAddress}
      />
      <CreateListModal
        open={createListOpen}
        onOpenChange={setCreateListOpen}
        initialTimeRange={PERIOD_MAP[timeFilter]}
        initialCategory={CATEGORY_MAP[category]}
        initialSort={SORT_API_MAP[sortField]}
      />
      <TraderProfileModal
        open={traderProfileOpen}
        onOpenChange={(open) => {
          setTraderProfileOpen(open)
          if (!open) {
            router.replace("/top-traders", { scroll: false })
          }
        }}
        address={selectedTraderAddress}
        period={PERIOD_MAP[timeFilter]}
        onToggleTrack={toggleTrack}
        isTracked={selectedTraderAddress ? trackedAddresses.has(selectedTraderAddress.toLowerCase()) : false}
        platform={selectedTraderPlatform}
        nickname={selectedKalshiNickname}
      />
    </div>
  )
}
