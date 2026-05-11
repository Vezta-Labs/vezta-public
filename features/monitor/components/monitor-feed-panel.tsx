"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useAtomValue } from "jotai"
import { monitorSignalsAtom } from "@/lib/ws/atoms"
import { useGetMonitorSignals } from "@/lib/api/gen/hooks/monitorController/useGetMonitorSignals"
import { MonitorFeed } from "./monitor-feed"
import type { MonitorSignal } from "@/features/monitor/types"

function mapApiSignal(signal: {
  id: string
  type: string
  severity: string
  headline: string
  summary: string
  source: string
  sourceName: string
  sourceHandle: string
  category: string
  country: string
  countryCode: string
  countryFlag: string
  lat: number
  lng: number
  relatedMarketIds: string[]
  relatedMarketMove: number
  imageUrl?: object
  sourceUrl?: object | string | null
  sourceAvatarUrl?: object | string | null
  attachments?: object[] | null
  timestamp: string
  [key: string]: unknown
}): MonitorSignal {
  return {
    id: signal.id,
    lat: signal.lat,
    lng: signal.lng,
    severity: signal.severity as MonitorSignal["severity"],
    headline: signal.headline,
    summary: signal.summary,
    source: signal.source as MonitorSignal["source"],
    type: signal.type,
    sourceName: signal.sourceName,
    sourceHandle: signal.sourceHandle,
    category: signal.category as MonitorSignal["category"],
    country: signal.country,
    countryCode: signal.countryCode,
    countryFlag: signal.countryFlag,
    timestamp: new Date(signal.timestamp),
    relatedMarketIds: signal.relatedMarketIds,
    relatedMarketMove: signal.relatedMarketMove
      ? `${signal.relatedMarketMove > 0 ? "+" : ""}${signal.relatedMarketMove}¢`
      : undefined,
    relatedMarketDetails:
      (signal.relatedMarketDetails as MonitorSignal["relatedMarketDetails"]) ??
      undefined,
    imageUrl: signal.imageUrl ? String(signal.imageUrl) : undefined,
    sourceUrl: signal.sourceUrl ? String(signal.sourceUrl) : undefined,
    sourceAvatarUrl: signal.sourceAvatarUrl
      ? String(signal.sourceAvatarUrl)
      : undefined,
    attachments: (signal.attachments as MonitorSignal["attachments"]) ?? undefined,
  }
}

export function MonitorFeedPanel() {
  const liveSignals = useAtomValue(monitorSignalsAtom)

  const { data: restData, isLoading } = useGetMonitorSignals(
    { limit: 60 },
    {
      query: {
        staleTime: 20_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
      },
    },
  )

  const signals = useMemo(() => {
    const restSignals: MonitorSignal[] = (restData?.signals ?? []).map(mapApiSignal)

    const wsSignals: MonitorSignal[] = liveSignals.map((ws) => ({
      id: ws.id,
      lat: ws.lat,
      lng: ws.lng,
      severity: ws.severity as MonitorSignal["severity"],
      headline: ws.headline,
      summary: ws.summary,
      source: ws.source as MonitorSignal["source"],
      type: ws.type,
      sourceName: ws.sourceName,
      sourceHandle: ws.sourceHandle,
      category: ws.category as MonitorSignal["category"],
      country: ws.country,
      countryCode: ws.countryCode,
      countryFlag: ws.countryFlag,
      timestamp: new Date(ws.timestamp),
      imageUrl: ws.imageUrl,
      sourceUrl: ws.sourceUrl,
    }))

    const restMap = new Map<string, MonitorSignal>()
    for (const s of restSignals) restMap.set(s.id, s)

    const seen = new Set<string>()
    const merged: MonitorSignal[] = []
    for (const s of [...wsSignals, ...restSignals]) {
      if (!seen.has(s.id)) {
        seen.add(s.id)
        if (!s.relatedMarketDetails && restMap.has(s.id)) {
          const rest = restMap.get(s.id)!
          merged.push({
            ...s,
            relatedMarketDetails: rest.relatedMarketDetails,
            relatedMarketIds: s.relatedMarketIds ?? rest.relatedMarketIds,
            relatedMarketMove: s.relatedMarketMove ?? rest.relatedMarketMove,
          })
        } else {
          merged.push(s)
        }
      }
    }

    return merged.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }, [restData, liveSignals])

  const seenIdsRef = useRef<Set<string>>(new Set())
  const [newSignalIds, setNewSignalIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (signals.length === 0) return

    if (seenIdsRef.current.size === 0) {
      seenIdsRef.current = new Set(signals.map((s) => s.id))
      return
    }

    const newIds: string[] = []
    for (const s of signals) {
      if (!seenIdsRef.current.has(s.id)) {
        seenIdsRef.current.add(s.id)
        newIds.push(s.id)
      }
    }

    if (newIds.length > 0) {
      setNewSignalIds((prev) => {
        const next = new Set(prev)
        for (const id of newIds) next.add(id)
        return next
      })
      const timeout = setTimeout(() => {
        setNewSignalIds((prev) => {
          const next = new Set(prev)
          for (const id of newIds) next.delete(id)
          return next
        })
      }, 2500)
      return () => clearTimeout(timeout)
    }
  }, [signals])

  return (
    <MonitorFeed
      signals={signals}
      activeCategory="All"
      newSignalIds={newSignalIds}
      isLoading={isLoading && signals.length === 0}
    />
  )
}
