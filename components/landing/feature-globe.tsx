"use client"

import { useState, useMemo } from "react"
import { MonitorGlobe } from "@/features/monitor/components/monitor-globe"
import { MOCK_SIGNALS } from "@/features/monitor/lib/mock-signals"
import { useGetMonitorSignals } from "@/lib/api/gen/hooks/monitorController/useGetMonitorSignals"
import type { MonitorSignal } from "@/features/monitor/types"
import type { SignalItemDto } from "@/lib/api/gen/models/SignalItemDto"

function asString(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : undefined
}

function mapApiSignal(api: SignalItemDto): MonitorSignal {
  return {
    id: api.id,
    lat: api.lat,
    lng: api.lng,
    severity: api.severity as MonitorSignal["severity"],
    headline: api.headline,
    summary: api.summary,
    source: api.source as MonitorSignal["source"],
    sourceName: api.sourceName,
    sourceHandle: api.sourceHandle,
    category: api.category as MonitorSignal["category"],
    country: api.country,
    countryCode: api.countryCode,
    countryFlag: api.countryFlag,
    timestamp: new Date(api.timestamp),
    relatedMarketIds: api.relatedMarketIds,
    relatedMarketMove:
      typeof api.relatedMarketMove === "number"
        ? `${api.relatedMarketMove > 0 ? "+" : ""}${api.relatedMarketMove}¢`
        : undefined,
    relatedMarketDetails:
      (api.relatedMarketDetails as MonitorSignal["relatedMarketDetails"]) ??
      undefined,
    imageUrl: asString(api.imageUrl),
    sourceUrl: asString(api.sourceUrl),
    sourceAvatarUrl: asString(api.sourceAvatarUrl),
    attachments: (api.attachments as MonitorSignal["attachments"]) ?? undefined,
  }
}

export function FeatureGlobe() {
  const { data } = useGetMonitorSignals(
    { limit: 100 },
    {
      query: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
      },
    }
  )

  const signals: MonitorSignal[] = useMemo(() => {
    const apiSignals = data?.signals
    if (!apiSignals || apiSignals.length === 0) return MOCK_SIGNALS
    return apiSignals.map(mapApiSignal)
  }, [data])

  const [selectedSignal, setSelectedSignal] = useState<MonitorSignal | null>(
    null
  )

  return (
    <div className="relative h-full w-full min-h-[300px] sm:min-h-[400px] lg:min-h-[600px]">
      <MonitorGlobe
        signals={signals}
        selectedSignal={selectedSignal}
        onSelectSignal={setSelectedSignal}
        activeCategory="All"
      />
    </div>
  )
}
