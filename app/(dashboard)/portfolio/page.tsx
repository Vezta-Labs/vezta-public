"use client"

import { useState, useCallback } from "react"
import { useFeatureTracking } from "@/hooks/use-feature-tracking"
import type { ResolvedPosition } from "@/lib/types/portfolio"
import { PortfolioOverview } from "@/features/portfolio/components/portfolio-overview"
import { PortfolioChart } from "@/features/portfolio/components/portfolio-chart"
import { PortfolioTabs, type PortfolioTab } from "@/features/portfolio/components/portfolio-tabs"
import { PositionsTable } from "@/features/portfolio/components/positions-table"
import { OrderHistoryTable } from "@/features/portfolio/components/order-history-table"
import { ResolvedTable } from "@/features/portfolio/components/resolved-table"
import { PnlCalendar } from "@/features/portfolio/components/pnl-calendar"
import { WatchlistCard } from "@/features/portfolio/components/watchlist-card"
import { ConnectionsTable } from "@/features/portfolio/components/connections-table"
import { SharePerformance } from "@/features/portfolio/components/share-performance"
import { PnlCardModalV2 } from "@/components/pnl-card/pnl-card-modal.v2"
import { EmptyWatchlist } from "@/components/states/empty-watchlist"
import { useGetWatchlist, useGetPositions } from "@/lib/api/gen/hooks/portfolioController"
import { useAuth } from "@/providers/auth-provider"
import { ClaimWinningsModal } from "@/features/overlays/components/claim-winnings-modal"
import dynamic from "next/dynamic"

const DepositModal = dynamic(
  () => import("@/features/overlays/components/deposit-modal").then((m) => m.DepositModal),
  { ssr: false },
)
import { WithdrawModal } from "@/features/overlays/components/withdraw-modal"
import { ExportPrivateKeyModal } from "@/features/overlays/components/export-private-key-modal"


export default function PortfolioPage() {
  const { isAuthenticated, user } = useAuth()
  useFeatureTracking("portfolio_view", isAuthenticated)
  const [activeTab, setActiveTab] = useState<PortfolioTab>("Active")
  const [shareOpen, setShareOpen] = useState(false)
  const [depositOpen, setDepositOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [claimPosition, setClaimPosition] = useState<ResolvedPosition | null>(null)
  const { data: watchlistData } = useGetWatchlist()
  const { data: positionsData } = useGetPositions()

  const handleClaimClick = useCallback((position: ResolvedPosition) => {
    setClaimPosition(position)
  }, [])

  return (
    <div className="w-full min-w-0 px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 flex flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_320px] gap-4 lg:gap-6 xl:items-start">
      {/* Left Column: Main Content */}
      <div className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
        <PortfolioOverview onShareClick={() => setShareOpen(true)} onDepositClick={() => setDepositOpen(true)} onWithdrawClick={() => setWithdrawOpen(true)} onExportClick={() => setExportOpen(true)} />
        <PortfolioChart />

        <div>
          <div className="-mx-3 md:mx-0 overflow-x-auto no-scrollbar">
            <PortfolioTabs activeTab={activeTab} onTabChange={setActiveTab} activePositionsCount={positionsData?.positions?.length} />
          </div>

          <div className="mt-4 overflow-hidden">
            {activeTab === "Active" && (
              <PositionsTable />
            )}
            {activeTab === "Connections" && (
              <ConnectionsTable onDepositClick={() => setDepositOpen(true)} />
            )}
            {activeTab === "Order History" && (
              <div className="overflow-x-auto no-scrollbar -mx-3 md:mx-0 px-3 md:px-0">
                <div className="min-w-[800px] md:min-w-0">
                  <OrderHistoryTable />
                </div>
              </div>
            )}
            {activeTab === "Resolved" && (
              <ResolvedTable onClaimClick={handleClaimClick} />
            )}
            {activeTab === "Watchlist" && (
              (watchlistData?.markets ?? []).length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(watchlistData?.markets ?? []).map((item: any) => (
                    <WatchlistCard key={item.id} item={{
                      id: item.id,
                      marketId: item.id,
                      market: {
                        id: item.id,
                        slug: item.slug,
                        title: item.title,
                        description: '',
                        category: 'politics' as const,
                        imageUrl: item.imageUrl,
                        source: item.source as 'polymarket' | 'kalshi',
                        yesPrice: item.currentPrice,
                        noPrice: 1 - item.currentPrice,
                        change24h: item.change24h,
                        volume24h: item.volume24h,
                        volumeTotal: 0,
                        liquidity: 0,
                        openInterest: 0,
                        createdAt: '',
                        closesAt: '',
                        resolvedAt: null,
                        resolution: null,
                        tags: [],
                        eventGroupId: null,
                        sparklineData: [],
                      },
                      addedAt: item.addedAt,
                    }} />
                  ))}
                </div>
              ) : (
                <EmptyWatchlist />
              )
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Sidebar (320px) */}
      <div className="w-full xl:w-[320px] xl:shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-1 gap-4">
        <PnlCalendar />
        <SharePerformance />
      </div>

      {shareOpen && (
        <PnlCardModalV2
          open={shareOpen}
          onOpenChange={setShareOpen}
          initial={{
            type: "TRADER",
            timeframe: "7D",
            subjectAddress: user?.walletAddress,
            defaultNickname: user?.displayName?.trim() || undefined,
          }}
        />
      )}
      <DepositModal open={depositOpen} onOpenChange={setDepositOpen} />
      <WithdrawModal open={withdrawOpen} onOpenChange={setWithdrawOpen} />
      <ExportPrivateKeyModal open={exportOpen} onOpenChange={setExportOpen} />
      <ClaimWinningsModal open={!!claimPosition} onOpenChange={(open) => { if (!open) setClaimPosition(null) }} position={claimPosition} />
    </div>
  )
}
