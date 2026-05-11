"use client"

import type { MonitorSignal, SignalSeverity, SignalCategory } from "@/features/monitor/types"

interface MonitorFeedProps {
  signals: MonitorSignal[]
  activeCategory: string
  newSignalIds?: Set<string>
  isLoading?: boolean
}

export function MonitorFeed(_props: MonitorFeedProps) {
  // [proprietary]
  return null
}

export type { MonitorFeedProps, SignalSeverity, SignalCategory }
