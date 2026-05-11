export type SignalSeverity = "critical" | "high" | "low"
export type SignalSource = "x" | "telegram" | "news" | "platform"
export type SignalType = "social_trade" | string
export type SignalCategory =
  | "politics"
  | "military"
  | "financials"
  | "crypto"
  | "tech"
  | "energy"
  | "macro"

export interface MonitorSignal {
  id: string
  lat: number
  lng: number
  severity: SignalSeverity
  headline: string
  summary: string
  source: SignalSource
  type?: SignalType
  sourceName: string
  sourceHandle?: string
  category: SignalCategory
  country: string
  countryCode: string
  countryFlag: string
  timestamp: Date
  relatedMarketIds?: string[]
  relatedMarketMove?: string
  relatedMarketDetails?: {
    id: string
    slug: string
    title: string
    yesPrice: number
    noPrice: number
    category: string
    source: string
    imageUrl?: string
    aiPrediction?: number
    aiSignal?: string
  }[]
  imageUrl?: string
  sourceUrl?: string
  sourceAvatarUrl?: string
  attachments?: { kind: string; src: string; thumb?: string }[]
}

export interface TensionLevel {
  score: number
  label: "LOW" | "MODERATE" | "HIGH" | "SEVERE" | "CRITICAL"
  color: string
}
