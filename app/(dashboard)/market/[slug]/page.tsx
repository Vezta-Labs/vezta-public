import { Suspense } from "react"
import type { GetCombinedDetailQueryResponse } from "@/lib/api/gen/models/GetCombinedDetail"
import MarketClientPage from "./market-client-page"
import { MarketHeaderSkeleton } from "@/components/states/market-header-skeleton"
import { ChartSkeleton } from "@/components/states/chart-skeleton"
import { TradingPanelSkeleton } from "@/components/states/trading-panel-skeleton"
import { BelowChartSkeleton } from "@/components/states/below-chart-skeleton"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"

async function fetchMarketDetail(
  slug: string,
): Promise<GetCombinedDetailQueryResponse | null> {
  try {
    const normalizedSlug = encodeURIComponent(decodeURIComponent(slug));
    const res = await fetch(`${API_URL}/markets/${normalizedSlug}/detail`, {
      credentials: "include",
      next: { revalidate: 30 },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const initialData = await fetchMarketDetail(slug)

  return (
    <Suspense
      fallback={
        <div className="h-full w-full min-w-0 flex flex-col overflow-hidden">
          <MarketHeaderSkeleton />
          <div className="flex-1 flex gap-0 overflow-hidden">
            <div className="flex-1 flex flex-col min-w-0">
              <div className="flex-1 min-h-0">
                <ChartSkeleton />
              </div>
              <div className="border-t border-border flex-1 min-h-0">
                <BelowChartSkeleton />
              </div>
            </div>
            <div className="w-[22%] min-w-[280px] shrink-0 border-l border-border">
              <TradingPanelSkeleton />
            </div>
          </div>
        </div>
      }
    >
      <MarketClientPage
        slug={slug}
        initialData={initialData ?? undefined}
      />
    </Suspense>
  )
}
