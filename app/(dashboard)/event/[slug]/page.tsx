"use client"

import { use, useMemo } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Loader2 } from "lucide-react"
import { useGetEventBySlug } from "@/lib/api/gen/hooks/eventsController"
import { useGetActivity } from "@/lib/api/gen/hooks/activityController"
import { EventDetailHeader } from "@/features/events/components/event-detail-header"
import { EventOutcomes } from "@/features/events/components/event-outcomes"
import { EventChart } from "@/features/events/components/event-chart"
import { formatUsd, timeAgo, shortenAddress } from "@/lib/utils"
import type { EventGroup, EventOutcome } from "@/lib/types"

const OUTCOME_COLORS = [
  "#D4FF2B", "#22C55E", "#3B82F6", "#F59E0B", "#EF4444",
  "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1",
]

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = use(params)
  const { data: eventData, isLoading: eventLoading } = useGetEventBySlug(slug)
  const { data: activityData } = useGetActivity({ limit: 8 })

  const event = useMemo((): EventGroup | null => {
    if (!eventData) return null
    const markets = eventData.markets ?? []
    return {
      id: eventData.id,
      slug: eventData.slug,
      title: eventData.title,
      description: eventData.description ?? "",
      imageUrl: eventData.imageUrl ?? "",
      category: eventData.category,
      source: "polymarket",
      totalVolume: eventData.totalVolume ?? 0,
      totalLiquidity: 0,
      closesAt: eventData.endDate ?? eventData.startDate,
      status: eventData.status === "live" ? "active" : eventData.status as "active" | "resolved" | "upcoming",
        outcomes: markets.map((m, i): EventOutcome => ({
          id: m.id ?? "",
          title: m.title ?? "",
          outcomeName: m.outcomeName,
          probability: m.yesPrice ?? 0,
          color: OUTCOME_COLORS[i % OUTCOME_COLORS.length],
          imageUrl: "",
          marketId: m.id ?? "",
          marketSlug: m.slug ?? "",
          volume: m.volume24h ?? 0,
          liquidity: 0,
          change24h: 0,
          sparklineData: [m.yesPrice ?? 0],
        })),
    }
  }, [eventData])

  const activityItems = activityData?.activity ?? []

  if (eventLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <Link href="/events">
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Button>
        </Link>
        <p className="text-muted-foreground mt-8 text-center">Event not found</p>
      </div>
    )
  }

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      <Link href="/events">
        <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Button>
      </Link>

      <EventDetailHeader event={event} />
      <EventOutcomes outcomes={event.outcomes} />
      <EventChart outcomes={event.outcomes} />

      {/* Activity table */}
      <div className="bg-card border border-border rounded-sm overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-semibold">Recent Activity</h3>
        </div>
        <div className="divide-y divide-border">
          {activityItems.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No recent activity</p>
          ) : (
            activityItems.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold uppercase ${
                      item.side === "yes" ? "text-success" : "text-destructive"
                    }`}
                  >
                    {item.side === "yes" ? "BUY" : "SELL"}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {shortenAddress(item.trader)}
                  </span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="font-mono text-xs">
                    {formatUsd(item.amount)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(item.timestamp)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
