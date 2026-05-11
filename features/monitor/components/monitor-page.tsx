"use client"

import { useState, useMemo, useEffect, useRef, useCallback } from "react"
import { useAtomValue } from "jotai"
import { monitorSignalsAtom } from "@/lib/ws/atoms"
import { useGetMonitorSignals } from "@/lib/api/gen/hooks/monitorController/useGetMonitorSignals"
import { MonitorGlobe } from "./monitor-globe"
import { SignalPopup } from "./signal-popup"
import { GlobeControls } from "./globe-controls"
import { MonitorFeed } from "./monitor-feed"
import { ConflictEventsPanel } from "./conflict-events-panel"
import { MonitorTicker } from "./monitor-ticker"
import { SignalCounter } from "./signal-counter"
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable"
import { useIsDesktop } from "@/hooks/use-media-query"
import type { MonitorSignal } from "@/features/monitor/types"

// Per-country max jitter (degrees) — prevents points from flying outside small countries
const COUNTRY_SPREAD: Record<string, number> = {
  // City-states / tiny territories
  SG: 0.1, HK: 0.1, BH: 0.1, QA: 0.2,
  // Very small countries
  LB: 0.3, PS: 0.3, KW: 0.3, XK: 0.3,
  // Small countries
  IL: 0.4, AM: 0.5, MD: 0.5, BA: 0.5, NL: 0.5, BE: 0.5, CH: 0.5, EE: 0.5,
  AE: 0.5, TW: 0.5,
  // Small-medium countries
  GE: 0.8, AZ: 0.8, HR: 0.8, RS: 0.8, CZ: 0.8, DK: 0.8, AT: 0.8, LV: 0.8,
  LT: 0.8, JO: 0.8, KP: 0.8, HU: 1.0, CU: 1.0, BD: 1.0, PT: 1.0, IE: 1.0,
  KR: 1.0, IS: 1.0, TN: 1.0,
  // Medium countries
  GB: 1.5, DE: 1.5, PL: 1.5, GR: 1.5, RO: 1.5, BY: 1.5, IQ: 1.5, SY: 1.5,
  // Medium-large countries
  FR: 2.0, IT: 2.0, ES: 2.0, JP: 2.0, VN: 2.0, TH: 2.0, MM: 2.0, PH: 2.0,
  MY: 2.0, YE: 2.0, CO: 2.0, VE: 2.0, KE: 2.0, NG: 2.0, MA: 2.0, NZ: 2.0,
  OM: 2.0, AF: 2.0,
  // Large countries
  UA: 2.5, FI: 2.5, PK: 2.5, TR: 2.5, PE: 2.5, EG: 2.5, ET: 2.5, SO: 2.5,
  MX: 3.0, SA: 3.0, IR: 3.0, CL: 3.0, NO: 3.0, SE: 3.0, SD: 3.0, LY: 3.0,
  AO: 3.0, CD: 3.0, ZA: 3.0,
  // Very large countries
  US: 5.0, CA: 5.0, RU: 5.0, CN: 5.0, BR: 5.0, AU: 5.0, AR: 4.0, IN: 4.0,
  DZ: 4.0, ID: 4.0,
}

// Deterministic jitter based on signal id — spreads same-country dots without randomness on re-render
function jitter(id: string, base: number, range: number): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0
  }
  return base + ((hash % 1000) / 1000 - 0.5) * range
}

function getSpread(countryCode: string): number {
  return COUNTRY_SPREAD[countryCode] ?? 2
}

function mapApiSignalToMonitorSignal(signal: {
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
  const spread = getSpread(signal.countryCode)
  return {
    id: signal.id,
    lat: jitter(signal.id, signal.lat, spread),
    lng: jitter(signal.id + "lng", signal.lng, spread),
    severity: signal.severity as MonitorSignal["severity"],
    headline: signal.headline,
    summary: signal.summary,
    source: signal.source as MonitorSignal["source"],
    sourceName: signal.sourceName,
    sourceHandle: signal.sourceHandle,
    category: signal.category as MonitorSignal["category"],
    country: signal.country,
    countryCode: signal.countryCode,
    countryFlag: signal.countryFlag,
    timestamp: new Date(signal.timestamp),
    relatedMarketIds: signal.relatedMarketIds,
    relatedMarketMove: signal.relatedMarketMove ? `${signal.relatedMarketMove > 0 ? "+" : ""}${signal.relatedMarketMove}¢` : undefined,
    relatedMarketDetails: (signal.relatedMarketDetails as MonitorSignal["relatedMarketDetails"]) ?? undefined,
    imageUrl: signal.imageUrl ? String(signal.imageUrl) : undefined,
    sourceUrl: signal.sourceUrl ? String(signal.sourceUrl) : undefined,
    sourceAvatarUrl: signal.sourceAvatarUrl ? String(signal.sourceAvatarUrl) : undefined,
    attachments: (signal.attachments as MonitorSignal["attachments"]) ?? undefined,
  }
}

export function MonitorPage() {
  const [selectedSignal, setSelectedSignal] = useState<MonitorSignal | null>(null)
  const [activeCategory, setActiveCategory] = useState("All")
  const [focusedConflictSignal, setFocusedConflictSignal] = useState<MonitorSignal | null>(null)
  const isDesktop = useIsDesktop()
  const liveSignals = useAtomValue(monitorSignalsAtom)

  // REST: initial load + historical signals (300 balanced across sources)
  const { data: restData } = useGetMonitorSignals(
    { limit: 150 },
    {
      query: {
        staleTime: 20_000,
        gcTime: 5 * 60_000,
        refetchOnMount: false,
      },
    },
  )

  // Merge REST and WebSocket signals, dedup by id, newest first
  const signals = useMemo(() => {
    const restSignals: MonitorSignal[] = (restData?.signals ?? []).map(mapApiSignalToMonitorSignal)

    const wsSignals: MonitorSignal[] = liveSignals.map((ws) => ({
      id: ws.id,
      lat: jitter(ws.id, ws.lat, getSpread(ws.countryCode)),
      lng: jitter(ws.id + "lng", ws.lng, getSpread(ws.countryCode)),
      severity: ws.severity as MonitorSignal["severity"],
      headline: ws.headline,
      summary: ws.summary,
      source: ws.source as MonitorSignal["source"],
      sourceName: ws.sourceName,
      sourceHandle: ws.sourceHandle,
      category: ws.category as MonitorSignal["category"],
      country: ws.country,
      countryCode: ws.countryCode,
      countryFlag: ws.countryFlag,
      timestamp: new Date(ws.timestamp),
      imageUrl: ws.imageUrl,
      sourceUrl: ws.sourceUrl,
      sourceAvatarUrl: ws.sourceAvatarUrl,
      attachments: ws.attachments,
    }))

    // Merge: WS signals take priority (newer), dedup by id
    // Build a lookup of REST signals so we can enrich WS signals with relatedMarketDetails
    const restMap = new Map<string, MonitorSignal>()
    for (const s of restSignals) restMap.set(s.id, s)

    const seen = new Set<string>()
    const merged: MonitorSignal[] = []
    for (const s of [...wsSignals, ...restSignals]) {
      if (!seen.has(s.id)) {
        seen.add(s.id)
        // WS signals lack relatedMarketDetails — merge from REST if available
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

  // Conflict events: military-category signals for the conflict panel
  const conflictSignals = useMemo(
    () => signals.filter((s) => s.category === "military"),
    [signals],
  )

  // Clear conflict focus when clicking a globe point
  const handleSelectSignal = useCallback((signal: MonitorSignal | null) => {
    setSelectedSignal(signal)
    if (signal) setFocusedConflictSignal(null)
  }, [])

  // Track new WebSocket signal IDs for glow animation
  const seenIdsRef = useRef<Set<string>>(new Set())
  const [newSignalIds, setNewSignalIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (signals.length === 0) return

    // On first load, mark all as seen (no glow for initial batch)
    if (seenIdsRef.current.size === 0) {
      seenIdsRef.current = new Set(signals.map((s) => s.id))
      return
    }

    // Find genuinely new signals (from WebSocket)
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
      // Remove glow after 2.5s
      setTimeout(() => {
        setNewSignalIds((prev) => {
          const next = new Set(prev)
          for (const id of newIds) next.delete(id)
          return next
        })
      }, 2500)
    }
  }, [signals])

  const globeSection = (
    <div className="h-full relative flex flex-col min-w-0">
      {/* Ticker row */}
      <div className="flex items-center border-b border-border shrink-0">
        <div className="flex-1 min-w-0">
          <MonitorTicker signals={signals} />
        </div>
        <div className="shrink-0 px-4 border-l border-border h-12 flex items-center">
          <SignalCounter count={signals.length} />
        </div>
      </div>

      {/* Globe area */}
      <div className="flex-1 relative min-h-0">
        <MonitorGlobe
          signals={signals}
          selectedSignal={selectedSignal}
          onSelectSignal={handleSelectSignal}
          activeCategory={activeCategory}
          focusSignal={focusedConflictSignal}
        />

        {selectedSignal && (
          <SignalPopup
            signal={selectedSignal}
            onClose={() => setSelectedSignal(null)}
          />
        )}

        <GlobeControls
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      </div>

      {/* Conflict Events Panel */}
      <ConflictEventsPanel
        signals={conflictSignals}
        focusedSignalId={focusedConflictSignal?.id ?? null}
        onFocusSignal={setFocusedConflictSignal}
      />
    </div>
  )

  if (!isDesktop) {
    return (
      <div className="h-full flex flex-col overflow-hidden">
        <div className="h-[50vh] shrink-0 border-b border-border">
          {globeSection}
        </div>
        <div className="flex-1 overflow-hidden">
          <MonitorFeed signals={signals} activeCategory={activeCategory} newSignalIds={newSignalIds} />
        </div>
      </div>
    )
  }

  return (
    <ResizablePanelGroup orientation="horizontal" className="h-full overflow-hidden">
      <ResizablePanel defaultSize="70%" minSize="30%">
        {globeSection}
      </ResizablePanel>

      <ResizableHandle />

      <ResizablePanel defaultSize="30%" minSize="20%" maxSize="60%">
        <MonitorFeed signals={signals} activeCategory={activeCategory} newSignalIds={newSignalIds} />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
